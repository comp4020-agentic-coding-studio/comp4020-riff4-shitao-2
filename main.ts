// Chime — a pentatonic instrument. Every note belongs to the scale, so any
// combination of touches or keys is consonant: there is no wrong note.

const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="instrument"]');
const invite = document.querySelector<HTMLElement>('[data-testid="invite"]');
const ctx2d = canvas?.getContext("2d") ?? null;

if (canvas && ctx2d) {
  runInstrument(canvas, ctx2d, invite);
}

interface Note {
  freq: number;
  x: number;
  y: number;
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
) {
  const PENTATONIC_STEPS = [0, 2, 4, 7, 9];
  const OCTAVES = 3;
  const BASE_FREQ = 130.81; // C3

  const notes: Note[] = [];
  for (let octave = 0; octave < OCTAVES; octave++) {
    for (const step of PENTATONIC_STEPS) {
      notes.push(makeNote(BASE_FREQ, octave * 12 + step));
    }
  }
  notes.push(makeNote(BASE_FREQ, OCTAVES * 12));

  function makeNote(base: number, semitone: number): Note {
    return {
      freq: base * 2 ** (semitone / 12),
      x: 0,
      y: 0,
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

  function layout() {
    const { width, height } = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;

    const margin = width * 0.08;
    const usable = width - margin * 2;
    // On a narrow/tall viewport (a phone in portrait, the touch case the spec
    // names explicitly) a width-scaled amplitude leaves the notes bunched in
    // a thin horizontal band with most of the screen empty and unreachable.
    // Scale the vertical spread by height instead once the viewport is
    // taller than it is wide, so touch targets spread across the space a
    // thumb can actually reach.
    const vAmplitude = width < height ? height * 0.32 : height * 0.18;
    notes.forEach((note, i) => {
      const t = notes.length === 1 ? 0 : i / (notes.length - 1);
      note.x = margin + usable * t;
      note.y = height / 2 + Math.sin(i * 0.85) * vAmplitude;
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
    const baseCutoff = 400 + brightness * 2600 + velocity * 1000;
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

  // --- input: pointer (mouse, touch, pen) and keyboard both feed the same voices ---

  const activeVoices = new Map<string, { voice: Voice; noteIndex: number }>();

  function nearestNoteIndexByX(x: number): number {
    let best = 0;
    let bestDist = Infinity;
    notes.forEach((n, i) => {
      const d = Math.abs(n.x - x);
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
    const index = nearestNoteIndexByX(x);

    const existing = activeVoices.get(id);
    if (existing && existing.noteIndex === index) return;
    if (existing) {
      existing.voice.stop();
      notes[existing.noteIndex].heldSince = null;
    }

    const brightness = 1 - Math.min(Math.max(y / rect.height, 0), 1);
    const velocity = strikeVelocity(performance.now());
    const density = chordDensity(activeVoices.size + (existing ? 0 : 1));
    const voice = pluck(notes[index], brightness, velocity, density);
    activeVoices.set(id, { voice, noteIndex: index });
    dismissInvite();
  }

  function releaseFor(id: string) {
    const existing = activeVoices.get(id);
    if (!existing) return;
    existing.voice.stop();
    notes[existing.noteIndex].heldSince = null;
    activeVoices.delete(id);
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

  const KEY_ORDER = ["a", "s", "d", "f", "g", "h", "j", "k", "l", ";"];

  function keyNoteIndex(key: string): number | null {
    const pos = KEY_ORDER.indexOf(key.toLowerCase());
    if (pos === -1) return null;
    const step = (notes.length - 1) / (KEY_ORDER.length - 1);
    return Math.round(pos * step);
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
  });
  window.addEventListener("keyup", (e) => {
    releaseFor(`key:${e.key.toLowerCase()}`);
  });
  window.addEventListener("blur", releaseAll);

  // --- draw ---

  function draw() {
    const { width, height } = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx2d.fillStyle = "#0b0b12";
    ctx2d.fillRect(0, 0, width, height);

    // Chords made visible: a thread between every currently-ringing note,
    // using the same activeVoices.size that widens the audio chord's
    // shimmer above — so a two-note chord looks different from a
    // six-note one, on canvas as well as through the speakers.
    if (activeVoices.size > 1) {
      const density = chordDensity(activeVoices.size);
      const ringing = [...activeVoices.values()].map((v) => notes[v.noteIndex]);
      ctx2d.lineWidth = 1 + density * 2;
      ctx2d.strokeStyle = `hsla(${220 + density * 140}, 75%, 72%, ${0.12 + density * 0.33})`;
      for (let i = 0; i < ringing.length; i++) {
        for (let j = i + 1; j < ringing.length; j++) {
          ctx2d.beginPath();
          ctx2d.moveTo(ringing[i].x, ringing[i].y);
          ctx2d.lineTo(ringing[j].x, ringing[j].y);
          ctx2d.stroke();
        }
      }
    }

    const now = performance.now();
    for (const note of notes) {
      const age = now - note.lastTrigger;
      const pulse = age < 900 ? Math.max(0, 1 - age / 900) * (0.5 + note.lastVelocity * 0.5) : 0;
      const swell = note.heldSince === null ? 0 : Math.min((now - note.heldSince) / SWELL_MS, 1);
      const breathing = Math.sin(now / 1400 + note.hue) * 0.5 + 0.5;
      const radius = 8 + breathing * 3 + pulse * 20 + swell * 10;

      ctx2d.beginPath();
      ctx2d.fillStyle = `hsla(${note.hue}, 80%, ${60 + pulse * 20 + swell * 10}%, ${0.55 + pulse * 0.45})`;
      ctx2d.shadowColor = `hsla(${note.hue}, 90%, 65%, ${0.6 + pulse * 0.4 + swell * 0.3})`;
      ctx2d.shadowBlur = 12 + pulse * 30 + swell * 18;
      ctx2d.arc(note.x, note.y, radius, 0, Math.PI * 2);
      ctx2d.fill();
    }
    ctx2d.shadowBlur = 0;
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}
