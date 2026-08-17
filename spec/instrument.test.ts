import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";

// Turns this week's mechanically-checkable spec lines into tests. The
// judgement calls (whether it's actually expressive, whether a stranger
// finds music in it) are for the crit, not for vitest — see spec/README.md.

const distPath = resolve("dist/index.html");
const doc = new JSDOM(readFileSync(distPath, "utf8")).window.document;

function builtScripts(): string {
  const assetsDir = resolve("dist/assets");
  const files = readdirSync(assetsDir).filter((f) => f.endsWith(".js"));
  return files.map((f) => readFileSync(join(assetsDir, f), "utf8")).join("\n");
}

describe("spec: the browser is the instrument", () => {
  it("ships no pre-recorded audio — sound is synthesised live", () => {
    expect(doc.querySelectorAll("audio, video, source").length).toBe(0);
  });

  it("uses the Web Audio API to make sound", () => {
    expect(builtScripts()).toMatch(/AudioContext/);
  });
});

describe("spec: playable with whatever is at hand", () => {
  const scripts = builtScripts();

  it("responds to pointer input (mouse and touch)", () => {
    expect(scripts).toMatch(/pointerdown/);
  });

  it("responds to keyboard input", () => {
    expect(scripts).toMatch(/keydown/);
  });

  it("has an interactive surface a player can reach", () => {
    expect(doc.querySelector("canvas")).toBeTruthy();
  });
});

describe("spec: a stranger can play it uninstructed", () => {
  it("the opening screen invites the first sound", () => {
    const invite = doc.body.textContent ?? "";
    expect(invite.trim().length).toBeGreaterThan(0);
  });
});
