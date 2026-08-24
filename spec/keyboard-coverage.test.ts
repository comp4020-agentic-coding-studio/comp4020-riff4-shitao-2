import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { JSDOM, VirtualConsole } from "jsdom";
import { describe, expect, it } from "vitest";

// The riff's own contract: the keyboard is a first-class input path, so every
// note the instrument lays out must be reachable by a key, and every letter
// key on the board must reach a note. The static `/keydown/` match in
// instrument.test.ts only proves a listener exists — it stayed green while six
// of the then-sixteen notes were pointer-only, because ten home-row keys were
// being spread across the scale by rounding. So this runs the *built* bundle
// in jsdom against fake audio and canvas, presses every key on the board, and
// compares the frequencies that actually sounded against the full set of note
// frequencies the scale defines.

const PENTATONIC_STEPS = [0, 2, 4, 7, 9];
const OCTAVES = 6;
const BASE_FREQ = 65.41;

// The same scale main.ts builds: six pentatonic octaves, one per key of the
// three letter rows, thirty notes to thirty keys with nothing left over.
const expectedFreqs = Array.from({ length: OCTAVES }, (_, octave) =>
  PENTATONIC_STEPS.map((step) => BASE_FREQ * Math.pow(2, (octave * 12 + step) / 12)),
).flat();

function builtScripts(): string {
  const assetsDir = resolve("dist/assets");
  return readdirSync(assetsDir)
    .filter((f) => f.endsWith(".js"))
    .map((f) => readFileSync(join(assetsDir, f), "utf8"))
    .join("\n");
}

// Enough of Web Audio and canvas 2d for pluck() and draw() to run headless.
// Every oscillator's starting frequency is recorded so the test can see which
// notes a keypress actually sounded.
function stubEnvironment(win: Window & typeof globalThis, sounded: number[]) {
  const param = (value = 0) => ({
    value,
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
    cancelScheduledValues() {},
  });
  const node = () => ({ connect() {}, disconnect() {} });

  class FakeAudioContext {
    currentTime = 0;
    sampleRate = 44100;
    state = "running";
    destination = node();
    resume() {
      return Promise.resolve();
    }
    createDynamicsCompressor() {
      return { ...node(), threshold: param(), ratio: param(), release: param() };
    }
    createGain() {
      return { ...node(), gain: param(1) };
    }
    createConvolver() {
      return { ...node(), buffer: null };
    }
    createBiquadFilter() {
      return { ...node(), type: "lowpass", frequency: param(1000), Q: param(1) };
    }
    createBuffer(channels: number, length: number) {
      const data = new Float32Array(length);
      return { getChannelData: () => data, length, numberOfChannels: channels };
    }
    createOscillator() {
      const osc = {
        ...node(),
        type: "sine",
        frequency: param(0),
        detune: param(0),
        start: () => sounded.push(osc.frequency.value),
        stop() {},
      };
      return osc;
    }
  }

  // Canvas 2d: every call main.ts's draw() makes, doing nothing.
  const ctx2d = new Proxy(
    { canvas: {}, createLinearGradient: () => ({ addColorStop() {} }) },
    { get: (target, prop) => Reflect.get(target, prop) ?? (() => {}) },
  );
  (win as unknown as Record<string, unknown>).AudioContext = FakeAudioContext;
  win.HTMLCanvasElement.prototype.getContext = (() => ctx2d) as never;
  win.HTMLCanvasElement.prototype.getBoundingClientRect = (() =>
    ({ width: 1200, height: 700, top: 0, left: 0, right: 1200, bottom: 700 })) as never;
  // One frame is enough; a real rAF loop would spin forever under vitest.
  let frames = 0;
  win.requestAnimationFrame = ((cb: FrameRequestCallback) => {
    if (frames++ < 1) cb(0);
    return frames;
  }) as never;
}

function playEveryKey(): { sounded: number[]; keysThatSounded: string[] } {
  const dom = new JSDOM(readFileSync(resolve("dist/index.html"), "utf8"), {
    pretendToBeVisual: true,
    runScripts: "outside-only",
    virtualConsole: new VirtualConsole(),
  });
  const win = dom.window as unknown as Window & typeof globalThis;
  const sounded: number[] = [];
  stubEnvironment(win, sounded);

  win.eval(builtScripts());

  const keysThatSounded: string[] = [];
  // Every key a player could plausibly reach for, not just the ones the
  // mapping happens to use — an unmapped key must stay silent.
  const board = "qwertyuiopasdfghjkl;zxcvbnm,./1234567890".split("");
  for (const key of board) {
    const before = sounded.length;
    win.document.dispatchEvent(
      new win.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
    );
    win.dispatchEvent(new win.KeyboardEvent("keydown", { key, bubbles: true }));
    if (sounded.length > before) keysThatSounded.push(key);
    win.dispatchEvent(new win.KeyboardEvent("keyup", { key, bubbles: true }));
  }
  return { sounded, keysThatSounded };
}

describe("riff: every note is playable from the keyboard", () => {
  const { sounded, keysThatSounded } = playEveryKey();

  it("sounds at least one note per key pressed", () => {
    expect(keysThatSounded.length).toBeGreaterThan(0);
  });

  it("reaches every note in the scale, not a rounded sample of them", () => {
    const round = (f: number) => Math.round(f * 100) / 100;
    const heard = new Set(sounded.map(round));
    const missing = expectedFreqs.map(round).filter((f) => !heard.has(f));
    expect(missing).toEqual([]);
  });

  it("gives each note its own key rather than doubling keys onto one note", () => {
    expect(keysThatSounded.length).toBe(expectedFreqs.length);
  });
});
