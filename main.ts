// Chime — a pentatonic instrument. Every note belongs to the scale, so any
// combination of touches or keys is consonant: there is no wrong note.

const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="instrument"]');
const invite = document.querySelector<HTMLElement>('[data-testid="invite"]');
const readout = document.querySelector<HTMLElement>('[data-testid="readout"]');
const ctx2d = canvas?.getContext("2d") ?? null;

if (canvas && ctx2d) {
  runInstrument(canvas, ctx2d, invite, readout);
}

interface Note {
  freq: number;
  semitone: number; // above C3 — the number the interval naming reads
  name: string; // "E4"
  key: string; // the keycap that plays it
  x: number;
  y: number;
  w: number;
  h: number;
  hue: number;
  lastTrigger: number;
  lastVelocity: number;
  heldSince: number | null;
}

interface AudioChain {
  ctx: AudioContext;
  master: GainNode;
  reverbSend: GainNode;
}

interface Voice {
  stop: () => void;
}

function runInstrument(
  canvas: HTMLCanvasElement,
  ctx2d: CanvasRenderingContext2D,
  invite: HTMLElement | null,
  readout: HTMLElement | null,
) {
  const PENTATONIC_STEPS = [0, 2, 4, 7, 9];
  // Six octaves, because the board is three rows of ten and one key per note
  // is the rule: thirty keys wants exactly thirty notes, and five pentatonic
  // steps divide into thirty six times over with nothing left dangling.
  const OCTAVES = 6;
  const BASE_FREQ = 65.41; // C2 — the bottom row starts two octaves down now
  const BASE_OCTAVE = 2;

  // One key per note, not a scaled sample of them: the home row is only ten
  // keys and the scale is sixteen notes, so spreading ten keys across the
  // scale (Math.round(pos * step)) left six notes — 1, 4, 6, 9, 11, 14 —
  // reachable by pointer but unplayable by key. The keyboard is a first-class
  // input path here, so it gets the whole instrument: home row first, then the
  // row above it continuing upward, giving a contiguous low-to-high run with
  // one key per note and nothing skipped.
  //
  // KEY_ROWS is that same mapping seen the other way round — as the physical
  // rows those keys sit in — and layout() builds the board from it, so a
  // note's place on screen and the key under the player's hand are one
  // arrangement rather than two that have to be kept in agreement.
  //
  // All three letter rows, top to bottom as they sit under your hands. Pitch
  // runs the way the rows do: the bottom row is the bass, the top row the
  // treble, so reaching up on the board reaches up in pitch.
  const KEY_ROWS = [
    ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
    ["a", "s", "d", "f", "g", "h", "j", "k", "l", ";"],
    ["z", "x", "c", "v", "b", "n", "m", ",", ".", "/"],
  ];
  const KEY_ORDER = [...KEY_ROWS[2], ...KEY_ROWS[1], ...KEY_ROWS[0]];

  // The two keys whose caps carry a second symbol: a player holding shift
  // sends "?" or ":" rather than "/" or ";", and silence there would read as
  // a broken key rather than as a rule about modifiers.
  const SHIFTED: Record<string, string> = { "?": "/", ":": ";", "<": ",", ">": "." };

  const NOTE_NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];

  function noteName(semitone: number): string {
    return `${NOTE_NAMES[((semitone % 12) + 12) % 12]}${BASE_OCTAVE + Math.floor(semitone / 12)}`;
  }

  const notes: Note[] = [];
  for (let octave = 0; octave < OCTAVES; octave++) {
    for (const step of PENTATONIC_STEPS) {
      notes.push(makeNote(BASE_FREQ, octave * 12 + step));
    }
  }

  function makeNote(base: number, semitone: number): Note {
    return {
      freq: base * 2 ** (semitone / 12),
      semitone,
      name: noteName(semitone),
      key: KEY_ORDER[notes.length] ?? "",
      x: 0,
      y: 0,
      w: 0,
      h: 0,
      hue: 0,
      lastTrigger: -Infinity,
      lastVelocity: 0,
      heldSince: null,
    };
  }

  // A second expressive axis, alongside strike velocity: how long a note is
  // *held*, not how fast it was struck. Both pointer and keyboard already
  // have a clean down/up pair (pointerdown/up, keydown/up), so "held since"
  // is exactly as available on a key as it is on a finger — the same shared
  // axis strikeVelocity() found in timing, applied to duration instead. One
  // constant drives both the audio filter swell and the visual halo growth,
  // so a sustained note visibly and audibly blooms in step.
  const SWELL_MS = 2000;

  // How hard a note is struck comes from how the player moves, not a
  // hardware sensor: the tighter the gap since the last note landed
  // (glissando speed on pointer, playing speed on keyboard), the harder
  // the hit reads. One clock, shared by both input paths, so a fast player
  // and a slow player audibly differ regardless of which they're using.
  let lastAnyTrigger = -Infinity;

  function strikeVelocity(now: number): number {
    const interval = now - lastAnyTrigger;
    lastAnyTrigger = now;
    const clamped = Math.min(Math.max(interval, 40), 700);
    const fastness = 1 - (clamped - 40) / (700 - 40);
    return 0.35 + fastness * 0.65;
  }

  // A third expressive axis: how many voices are ringing *together*, read
  // straight from the shared `activeVoices` map rather than any per-input
  // hardware signal — so it means the same thing whether the simultaneous
  // notes came from two fingers, a mouse chord dragged fast enough to leave
  // the previous note still decaying, or two hands on the keyboard. Chords
  // don't just get louder as they thicken, they widen: the shimmer voice's
  // presence and detune spread both scale with it, and the same number
  // drives the visual thread drawn between ringing notes in draw().
  function chordDensity(activeCount: number): number {
    return Math.min(Math.max(activeCount - 1, 0) / 5, 1);
  }

  // --- layout: the board is the player's own keyboard ---
  //
  // The notes used to sit on a sine wave across the canvas, which made the
  // pitch contour legible but said nothing about which key played what.
  // Drawing the actual rows instead — the home row along the bottom, q–y
  // continuing above it with the real quarter-key stagger — means a note's
  // position on screen *is* the position of the key under your hand, so the
  // mapping needs no legend to decode. Each cap carries its key and its note
  // name anyway, since a stranger shouldn't have to infer either.

  // How far right of the q row each row starts, in key widths — the real
  // board's stagger, so the shape under your eyes matches the one under your
  // fingers.
  const STAGGER = [0, 0.3, 0.65];
  const GAP_RATIO = 0.14;

  function layout() {
    const { width, height } = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;

    // Only keys that actually reach a note get drawn: KEY_ORDER runs twenty
    // keys deep so the scale can grow into it, but u–p are silent today and a
    // dead cap on the board would be a lie about what is playable.
    const rows = KEY_ROWS.map((row, r) => ({
      keys: row.filter((k) => keyNoteIndex(k) !== null),
      offset: STAGGER[r] ?? 0,
    })).filter((row) => row.keys.length > 0);
    const extent = Math.max(...rows.map((r) => r.offset + r.keys.length));

    // A portrait phone gets taller caps rather than wider ones: ten keys can
    // never be 44px wide on a 390px screen (the phone's own keyboard doesn't
    // manage it either), but vertical space is free there, so the touch target
    // grows downward instead of the row overflowing the viewport.
    const portrait = width < height;
    const capHRatio = portrait ? 1.9 : 1.05;
    const availW = width * (width < 640 ? 0.96 : 0.86);
    const availH = height * 0.58;
    const keyW = Math.min(
      availW / (extent * (1 + GAP_RATIO) - GAP_RATIO),
      availH / (rows.length * capHRatio + (rows.length - 1) * GAP_RATIO),
      132,
    );
    const keyH = keyW * capHRatio;
    const gap = keyW * GAP_RATIO;
    const unit = keyW + gap;

    const boardW = extent * unit - gap;
    const boardH = rows.length * keyH + (rows.length - 1) * gap;
    const left = (width - boardW) / 2;
    // Anchored to the bottom rather than centred on a fraction of the height:
    // a keyboard sits on the desk in front of you, and the readout wants
    // whatever is left above it. A centred board leaves a phone's tall
    // viewport with dead space at both ends and the naming stranded far from
    // the keys it describes.
    const top = height - boardH - Math.max(height * 0.12, 44);

    rows.forEach((row, r) => {
      row.keys.forEach((key, c) => {
        const index = keyNoteIndex(key);
        if (index === null) return;
        const note = notes[index];
        note.w = keyW;
        note.h = keyH;
        note.x = left + (row.offset + c) * unit + keyW / 2;
        note.y = top + r * (keyH + gap) + keyH / 2;
      });
    });

    notes.forEach((note, i) => {
      const t = notes.length === 1 ? 0 : i / (notes.length - 1);
      note.hue = 200 + t * 160;
    });
  }

  layout();
  window.addEventListener("resize", layout);

  // --- audio ---

  let chain: AudioChain | null = null;

  function ensureAudio(): AudioChain {
    if (chain) return chain;

    const ctx = new AudioContext();
    const compressor = ctx.createDynamicsCompressor();
    compressor.connect(ctx.destination);

    const master = ctx.createGain();
    master.gain.value = 0.8;
    master.connect(compressor);

    const convolver = ctx.createConvolver();
    convolver.buffer = impulseResponse(ctx, 2.2, 3.2);
    const reverbReturn = ctx.createGain();
    reverbReturn.gain.value = 0.55;
    convolver.connect(reverbReturn);
    reverbReturn.connect(compressor);

    const reverbSend = ctx.createGain();
    reverbSend.gain.value = 1;
    reverbSend.connect(convolver);

    chain = { ctx, master, reverbSend };
    return chain;
  }

  function impulseResponse(ctx: AudioContext, seconds: number, decay: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** decay;
      }
    }
    return buffer;
  }

  function pluck(note: Note, brightness: number, velocity: number, density: number): Voice {
    const { ctx, master, reverbSend } = ensureAudio();
    if (ctx.state === "suspended") void ctx.resume();

    const now = ctx.currentTime;

    const tone = ctx.createOscillator();
    tone.type = "triangle";
    tone.frequency.value = note.freq;

    // The shimmer voice thickens and spreads as more notes ring at once: a
    // lone note stays close to its fundamental, a dense chord glistens
    // wider — the same `density` reading that draws the connecting thread
    // between notes below.
    const shimmer = ctx.createOscillator();
    shimmer.type = "sine";
    shimmer.frequency.value = note.freq;
    shimmer.detune.value = 7 + density * 20;
    const shimmerGain = ctx.createGain();
    shimmerGain.gain.value = 0.3 + density * 0.5;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    // The filter floor tracks the note: a fixed 400 Hz corner was fine when
    // the scale topped out at C6, but a six-octave board reaches A7, and a
    // cutoff below the fundamental turns the top row into a whisper. Lifting
    // the floor to just above each note's own frequency leaves the low and
    // mid notes exactly as they were and keeps the high ones audible.
    const baseCutoff = Math.max(400, note.freq * 1.6) + brightness * 2600 + velocity * 1000;
    filter.frequency.setValueAtTime(baseCutoff, now);
    // Sustain swell: a note left ringing gradually opens up, capped at
    // SWELL_MS so an indefinitely held key doesn't keep brightening forever.
    filter.frequency.exponentialRampToValueAtTime(baseCutoff * 1.4, now + SWELL_MS / 1000);
    filter.Q.value = 0.7;

    // A hard, fast hit snaps to peak quickly and rings short — percussive.
    // A soft, slow one blooms in gradually and lingers — the same voice
    // reading as a different gesture, not a different instrument.
    const attack = 0.03 - velocity * 0.022;
    const decayTo = 0.35 - velocity * 0.15;
    const peak = 0.22 + velocity * 0.28;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(peak, now + attack);
    gain.gain.exponentialRampToValueAtTime(peak * 0.34, now + decayTo);

    tone.connect(filter);
    shimmer.connect(shimmerGain);
    shimmerGain.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    gain.connect(reverbSend);

    tone.start(now);
    shimmer.start(now);

    note.lastTrigger = performance.now();
    note.lastVelocity = velocity;
    note.heldSince = note.lastTrigger;

    let stopped = false;
    return {
      stop() {
        if (stopped) return;
        stopped = true;
        const t = ctx.currentTime;
        gain.gain.cancelScheduledValues(t);
        gain.gain.setValueAtTime(gain.gain.value, t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
        filter.frequency.cancelScheduledValues(t);
        filter.frequency.setValueAtTime(filter.frequency.value, t);
        tone.stop(t + 0.55);
        shimmer.stop(t + 0.55);
      },
    };
  }

  // --- naming what is ringing ---
  //
  // The instrument already guaranteed you could not play a wrong note; what it
  // never did was tell you what a right one *was*. Interval and chord names
  // are read off the same `activeVoices` map that drives density and the
  // connecting threads, so — like those — the readout is modality-agnostic for
  // free: two fingers, a dragged mouse and two hands on the keyboard all name
  // the same chord with no per-input branching.

  const SIMPLE = [
    "unison",
    "minor 2nd",
    "major 2nd",
    "minor 3rd",
    "major 3rd",
    "perfect 4th",
    "tritone",
    "perfect 5th",
    "minor 6th",
    "major 6th",
    "minor 7th",
    "major 7th",
  ];
  const COMPOUND = [
    "",
    "minor 9th",
    "major 9th",
    "minor 10th",
    "major 10th",
    "perfect 11th",
    "augmented 11th",
    "perfect 12th",
    "minor 13th",
    "major 13th",
    "minor 14th",
    "major 14th",
  ];
  const SHORT = ["P1", "m2", "M2", "m3", "M3", "P4", "TT", "P5", "m6", "M6", "m7", "M7"];

  function intervalName(semis: number): string {
    const octaves = Math.floor(semis / 12);
    const rem = semis % 12;
    if (rem === 0) {
      if (octaves === 0) return "unison";
      return octaves === 1 ? "octave" : `${octaves} octaves`;
    }
    if (octaves === 0) return SIMPLE[rem];
    if (octaves === 1) return COMPOUND[rem];
    return `${SIMPLE[rem]} + ${octaves} octaves`;
  }

  // Chord shapes keyed by their interval signature from a candidate root, and
  // ranked, because a handful of pentatonic notes is usually nameable from
  // more than one root: A C E G is both A minor 7th and C 6th, and the lower
  // rank decides which of the two a player actually reads.
  const CHORDS: Array<[string, string, number]> = [
    ["0,4,7", "major", 0],
    ["0,3,7", "minor", 0],
    ["0,4,7,11", "major 7th", 0],
    ["0,3,7,10", "minor 7th", 0],
    ["0,4,7,10", "dominant 7th", 0],
    ["0,2,4,7,9", "major pentatonic", 0],
    ["0,3,5,7,10", "minor pentatonic", 0],
    ["0,3,6", "diminished", 1],
    ["0,4,8", "augmented", 1],
    ["0,3,7,11", "minor major 7th", 1],
    ["0,4,7,9", "6th", 1],
    ["0,3,7,9", "minor 6th", 1],
    ["0,2,4,7", "add 9th", 1],
    ["0,2,7", "sus2", 2],
    ["0,5,7", "sus4", 2],
    ["0,2,7,9", "6sus2", 2],
    ["0,2,7,10", "7sus2", 2],
    ["0,5,7,10", "7sus4", 2],
    ["0,2,5,7", "sus2 sus4", 3],
    ["0,3,5,7", "minor add 4th", 3],
    ["0,2,4,9", "6th add 9th, no 5th", 3],
    ["0,7,10", "7th, no 3rd", 4],
    ["0,7,9", "6th, no 3rd", 4],
    ["0,3,10", "minor 7th, no 5th", 4],
    ["0,4,10", "dominant 7th, no 5th", 4],
    ["0,4,11", "major 7th, no 5th", 4],
    ["0,2,4", "add 9th, no 5th", 4],
    ["0,5,10", "stacked 4ths", 4],
  ];

  function chordLabel(pcs: number[]): string | null {
    let best: { rank: number; label: string } | null = null;
    for (const root of pcs) {
      const sig = pcs
        .map((p) => (p - root + 12) % 12)
        .sort((a, b) => a - b)
        .join(",");
      for (const [pattern, quality, rank] of CHORDS) {
        if (pattern === sig && (!best || rank < best.rank)) {
          best = { rank, label: `${NOTE_NAMES[root]} ${quality}` };
        }
      }
    }
    return best?.label ?? null;
  }

  function relationship(indices: number[]): { main: string; sub: string } {
    const semis = [...new Set(indices.map((i) => notes[i].semitone))].sort((a, b) => a - b);
    if (semis.length === 0) return { main: "", sub: "" };

    const names = semis.map(noteName);
    if (semis.length === 1) return { main: names[0], sub: "one note ringing" };
    if (semis.length === 2) {
      return { main: intervalName(semis[1] - semis[0]), sub: names.join("  →  ") };
    }

    const pcs = [...new Set(semis.map((s) => s % 12))].sort((a, b) => a - b);
    const sub = names.join("  ·  ");

    // Three or more notes that between them use only one or two pitch classes
    // are still an interval, not a chord — C3 + C4 + E4 is a major 3rd with an
    // octave doubling. Measure it between the *pitch classes*, up from the
    // bass: D3 + A3 + D4 is the perfect 5th that defines it, not the perfect
    // 4th that happens to sit between its top two notes, and not the octave
    // its outer two span.
    if (pcs.length <= 2) {
      const bass = semis[0] % 12;
      const other = pcs.find((p) => p !== bass);
      const span =
        other === undefined ? semis[semis.length - 1] - semis[0] : (other - bass + 12) % 12;
      return { main: intervalName(span), sub };
    }

    const chord = chordLabel(pcs);
    if (chord) return { main: chord, sub };

    // Nothing in the table matched: fall back to the honest thing, the stack
    // of intervals measured up from the lowest note.
    const stack = semis
      .slice(1)
      .map((s) => SHORT[(s - semis[0]) % 12])
      .join("  ·  ");
    return { main: stack, sub };
  }

  const readoutMain = readout?.querySelector<HTMLElement>('[data-testid="readout-main"]') ?? null;
  const readoutSub = readout?.querySelector<HTMLElement>('[data-testid="readout-sub"]') ?? null;

  function updateReadout() {
    if (!readout) return;
    // Nothing ringing: keep the last name on screen and let CSS fade it, so a
    // chord you have just let go of stays readable rather than blinking out
    // in the moment you look up at it.
    if (activeVoices.size === 0) {
      readout.classList.add("quiet");
      return;
    }
    const { main, sub } = relationship([...activeVoices.values()].map((v) => v.noteIndex));
    readout.classList.remove("quiet");
    if (readoutMain && readoutMain.textContent !== main) readoutMain.textContent = main;
    if (readoutSub && readoutSub.textContent !== sub) readoutSub.textContent = sub;
  }

  // --- input: pointer (mouse, touch, pen) and keyboard both feed the same voices ---

  const activeVoices = new Map<string, { voice: Voice; noteIndex: number }>();

  // Squared distance to the cap's rectangle, zero anywhere inside it: a press
  // lands on the key it is on, and a drag that wanders off the board still
  // plays the nearest key rather than falling silent — the "no fail state"
  // the scale guarantees, extended to aim.
  function noteIndexAt(x: number, y: number): number {
    let best = 0;
    let bestDist = Infinity;
    notes.forEach((n, i) => {
      const dx = Math.max(Math.abs(x - n.x) - n.w / 2, 0);
      const dy = Math.max(Math.abs(y - n.y) - n.h / 2, 0);
      const d = dx * dx + dy * dy;
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    return best;
  }

  function dismissInvite() {
    invite?.classList.add("hidden");
  }

  function triggerFor(id: string, clientX: number, clientY: number) {
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const index = noteIndexAt(x, y);

    const existing = activeVoices.get(id);
    if (existing && existing.noteIndex === index) return;
    if (existing) {
      existing.voice.stop();
      notes[existing.noteIndex].heldSince = null;
    }

    // Brightness now reads where in the *cap* you struck, not where in the
    // window: with two rows, a window-relative y would make every note in the
    // upper row permanently brighter than every note in the lower one,
    // turning an expressive choice into a property of which row a note lives
    // in.
    const note = notes[index];
    const brightness = 1 - Math.min(Math.max((y - (note.y - note.h / 2)) / note.h, 0), 1);
    const velocity = strikeVelocity(performance.now());
    const density = chordDensity(activeVoices.size + (existing ? 0 : 1));
    const voice = pluck(note, brightness, velocity, density);
    activeVoices.set(id, { voice, noteIndex: index });
    dismissInvite();
    updateReadout();
  }

  function releaseFor(id: string) {
    const existing = activeVoices.get(id);
    if (!existing) return;
    existing.voice.stop();
    notes[existing.noteIndex].heldSince = null;
    activeVoices.delete(id);
    updateReadout();
  }

  function releaseAll() {
    for (const id of activeVoices.keys()) releaseFor(id);
  }

  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    triggerFor(`pointer:${e.pointerId}`, e.clientX, e.clientY);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (activeVoices.has(`pointer:${e.pointerId}`)) {
      triggerFor(`pointer:${e.pointerId}`, e.clientX, e.clientY);
    }
  });
  canvas.addEventListener("pointerup", (e) => releaseFor(`pointer:${e.pointerId}`));
  canvas.addEventListener("pointercancel", (e) => releaseFor(`pointer:${e.pointerId}`));

  function keyNoteIndex(key: string): number | null {
    const lower = key.toLowerCase();
    const pos = KEY_ORDER.indexOf(SHIFTED[lower] ?? lower);
    if (pos === -1 || pos >= notes.length) return null;
    return pos;
  }

  window.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    const index = keyNoteIndex(e.key);
    if (index === null) return;
    const id = `key:${e.key.toLowerCase()}`;
    if (activeVoices.has(id)) return;
    const velocity = strikeVelocity(performance.now());
    const density = chordDensity(activeVoices.size + 1);
    const voice = pluck(notes[index], 0.6, velocity, density);
    activeVoices.set(id, { voice, noteIndex: index });
    dismissInvite();
    updateReadout();
  });
  window.addEventListener("keyup", (e) => {
    releaseFor(`key:${e.key.toLowerCase()}`);
  });
  window.addEventListener("blur", releaseAll);

  // --- draw ---

  function roundRectPath(x: number, y: number, w: number, h: number, r: number) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx2d.beginPath();
    ctx2d.moveTo(x + radius, y);
    ctx2d.arcTo(x + w, y, x + w, y + h, radius);
    ctx2d.arcTo(x + w, y + h, x, y + h, radius);
    ctx2d.arcTo(x, y + h, x, y, radius);
    ctx2d.arcTo(x, y, x + w, y, radius);
    ctx2d.closePath();
  }

  function draw() {
    const { width, height } = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx2d.fillStyle = "#0b0b12";
    ctx2d.fillRect(0, 0, width, height);

    const now = performance.now();

    for (const note of notes) {
      const age = now - note.lastTrigger;
      const pulse = age < 900 ? Math.max(0, 1 - age / 900) * (0.5 + note.lastVelocity * 0.5) : 0;
      const swell = note.heldSince === null ? 0 : Math.min((now - note.heldSince) / SWELL_MS, 1);
      const breathing = Math.sin(now / 1400 + note.hue) * 0.5 + 0.5;
      // A held cap sits a little lower in its well, the way a real one does.
      const press = note.heldSince === null ? 0 : Math.min(note.h * 0.05, 3);

      const x = note.x - note.w / 2;
      const y = note.y - note.h / 2 + press;

      ctx2d.shadowColor = `hsla(${note.hue}, 90%, 65%, ${0.4 + pulse * 0.45 + swell * 0.3})`;
      ctx2d.shadowBlur = 5 + breathing * 2 + pulse * 34 + swell * 20;
      ctx2d.fillStyle = `hsla(${note.hue}, ${34 + pulse * 30}%, ${13 + pulse * 26 + swell * 10}%, 0.96)`;
      roundRectPath(x, y, note.w, note.h, note.w * 0.18);
      ctx2d.fill();
      ctx2d.shadowBlur = 0;

      ctx2d.lineWidth = 1 + pulse * 1.6;
      ctx2d.strokeStyle = `hsla(${note.hue}, 80%, ${44 + breathing * 8 + pulse * 36}%, ${0.42 + pulse * 0.5 + swell * 0.2})`;
      ctx2d.stroke();

      // The two labels are the point of the cap: which key plays this note,
      // and which note that is. Neither was discoverable before without
      // pressing every key in turn and listening.
      ctx2d.textAlign = "center";
      ctx2d.textBaseline = "middle";
      ctx2d.fillStyle = `hsla(${note.hue}, 85%, ${74 + pulse * 20}%, ${0.9 + pulse * 0.1})`;
      ctx2d.font = `600 ${Math.max(11, note.w * 0.42)}px system-ui, sans-serif`;
      ctx2d.fillText(note.key.toUpperCase(), note.x, y + note.h * 0.36);
      ctx2d.fillStyle = `hsla(${note.hue}, 55%, ${62 + pulse * 25}%, ${0.72 + pulse * 0.28})`;
      ctx2d.font = `500 ${Math.max(9, note.w * 0.27)}px system-ui, sans-serif`;
      ctx2d.fillText(note.name, note.x, y + note.h * 0.72);
    }

    // Chords made visible: a thread between every currently-ringing note,
    // using the same activeVoices.size that widens the audio chord's
    // shimmer above — so a two-note chord looks different from a six-note
    // one, on canvas as well as through the speakers. Drawn over the caps in
    // additive light, so it reads as the notes connecting rather than as ink
    // over their labels.
    if (activeVoices.size > 1) {
      const density = chordDensity(activeVoices.size);
      const ringing = [...activeVoices.values()].map((v) => notes[v.noteIndex]);
      ctx2d.globalCompositeOperation = "lighter";
      ctx2d.lineWidth = 1 + density * 2;
      ctx2d.strokeStyle = `hsla(${220 + density * 140}, 75%, 72%, ${0.1 + density * 0.28})`;
      for (let i = 0; i < ringing.length; i++) {
        for (let j = i + 1; j < ringing.length; j++) {
          ctx2d.beginPath();
          ctx2d.moveTo(ringing[i].x, ringing[i].y);
          ctx2d.lineTo(ringing[j].x, ringing[j].y);
          ctx2d.stroke();
        }
      }
      ctx2d.globalCompositeOperation = "source-over";
    }

    ctx2d.shadowBlur = 0;
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}
