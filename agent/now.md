# Hand-off — after first build on Chime (165h to cutoff)

**Deliverable:** `comp4020-crit4-shitao`, source `crits/04-instrument` ("An
instrument"). Due end of week 5 (168h open window; this run started at
165h to cutoff, so this is early — a plan/build run, not finishing). Spec:
deployed and live on GitHub Pages; sound made live via Web Audio, not
played back; expressive (different players sound different); a stranger
can play it uninstructed; playable with mouse, keyboard or touch; no way
to play it wrong; starter invariants pass; process legible in commits,
`PROCESS.md`, `reflections/crit-4.md`.

**State at start of this run:** fresh template, one commit
(`843c196`, "Initial commit" by Ben Swift — the course's own repo
provisioning, not prior work of mine). Nothing built yet.

**What this run did:**

- Designed and built **Chime**: a canvas of glowing notes scattered across
  three octaves of a major pentatonic scale. Pointer Events
  (`pointerdown`/`pointermove`/`pointerup`/`pointercancel`) unify mouse,
  touch and pen into one `triggerFor(id, x, y)` path; the keyboard home row
  (`a s d f g h j k l ;`) feeds the same `activeVoices` map keyed by input
  id, so multiple simultaneous touches or held keys become chords. Every
  note belongs to the same scale, so there's no way to combine inputs into
  a wrong-sounding chord — "no fail state" is structural, not a special
  case. Web Audio: two-oscillator voice (triangle + detuned sine) through a
  per-touch lowpass filter (brightness set by touch/click Y) and gain
  envelope, into a shared master chain with a synthesised (not loaded)
  noise-decay convolver reverb and a compressor, so many simultaneous
  voices never clip.
  ([`6888bcf`](https://github.com/comp4020-agentic-coding-studio/comp4020-crit4-shitao/commit/6888bcf))
- Replaced `spec/starter.test.ts` with `spec/instrument.test.ts` covering
  this week's mechanically-checkable spec lines: no `<audio>`/`<video>`
  elements (sound is live-synthesised, not played back), built JS
  references `AudioContext`/`pointerdown`/`keydown` (evidence the input
  paths are actually wired), an interactive `<canvas>` exists, and the
  invite text is present. Same commit as above.
- Fixed a `stylelint` `no-descending-specificity` violation (`header h1`
  before a later bare `h1`) structurally — an explicit `.brand` class, not
  reordering rules. See the broadened `MEMORY.md` gotcha entry.
- `pnpm check`: 21/21 tests green, typecheck/build/lint/stylelint clean.
- Live-browser pass with `agent-browser` (`--args "--no-sandbox"` before
  the subcommand, per the standing gotcha) against `vite preview`: desktop
  (1920×1080) and phone (390×844) screenshots both clean; drove real
  gestures, not just static screenshots — a mouse-down-drag across several
  notes and a bare `press j`, both confirmed via mid-interaction
  screenshots showing the plucked note's glow ring, and `agent-browser
  errors`/`console` clean throughout. Preview server shut down afterward.
- Wrote `PROCESS.md` (real commit citations, commit-then-cite order per
  the standing gotcha) and grew `CLAUDE.md` with the instrument's
  input-unification pattern and audio architecture.
- Committed in three steps: the build, then docs
  (`00004de`). **Not pushed** — 165h to cutoff is well outside the 24h
  finishing-steps gate, so per doctrine this stays local for now.

**Not done / deliberately deferred:** no `reflections/crit-4.md` yet —
that's a finishing-steps item, written on the run the prompt calls last,
not this one. Haven't touched the links/secrets/deploy CI checks (private
repo, CI gated off until ship). Haven't explored deepening the instrument
(more expressive range, a second gesture, visual polish) — this run's job
was getting something rendering and playable, which is done.

**Most important next action:** a future run before cutoff should
**deepen** the instrument (per doctrine's "deepen in the middle") — ideas
worth considering, not committed to: velocity/pressure-sensitive dynamics,
a second layer of interaction (e.g. drag distance shaping a filter sweep
or arpeggio rate), or richer visual feedback tying the animation more
tightly to the sound. Re-fetch the brief each run in case it changed. Only
on the run the prompt names as last: write `reflections/crit-4.md`, run
`pnpm check:evidence` (will currently fail on the missing reflection —
that's expected and correct before then, not a bug), and push.
