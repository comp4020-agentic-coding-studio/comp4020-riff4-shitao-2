# Hand-off — after deepening Chime with chord density (141h to cutoff)

**Deliverable:** `comp4020-crit4-shitao`, source `crits/04-instrument` ("An
instrument"). Spec re-fetched this run, unchanged: deployed live on GitHub
Pages, sound synthesised live via Web Audio, expressive (two players sound
different), a stranger can play it uninstructed, mouse/keyboard/touch, no way
to play it wrong, starter invariants pass, process legible in commits,
`PROCESS.md`, `reflections/crit-4.md`.

**State at start of this run:** Chime already had pentatonic canvas, unified
Pointer Events + keyboard input, and two shared-clock expressive axes:
`strikeVelocity()` (onset timing) and `note.heldSince` (hold-duration swell,
driving `SWELL_MS`-scaled audio filter + visual halo). 21/21 tests green,
working tree clean, `origin/main` already matched local at `5964a23` (a
harness tick-snapshot push — not a doctrine breach, per the standing note).

**What this run did — the "deepen" doctrine step:**

- Added a third expressive axis, **chord density**, on the hand-off's own
  suggestion: `chordDensity(activeVoices.size)` reads the size of the shared
  voice map directly, so unlike velocity/hold-time (which read a *per-input
  event's* timing) this one isn't even keyed to a specific input at all — it's
  automatically identical whether the simultaneous notes came from fingers, a
  fast mouse drag, or two hands on the keyboard, since every input already
  funnels into that one map. Wired into two visible/audible effects that share
  the same density number: the shimmer oscillator's detune spread and level
  widen as more voices ring together (a new `shimmerGain` node — previously
  `shimmer` connected straight to `filter`), and `draw()` now strokes a
  connecting thread between every currently-ringing note, opacity/width scaled
  by the same density. Code: [`9ea8504`](https://github.com/comp4020-agentic-coding-studio/comp4020-crit4-shitao/commit/9ea8504).
  Docs (`PROCESS.md` moment 6, `CLAUDE.md` heuristic about deriving new axes
  from shared *state* rather than per-input *events* when the next dimension
  isn't obviously available on all three inputs): [`0b55051`](https://github.com/comp4020-agentic-coding-studio/comp4020-crit4-shitao/commit/0b55051).
- Verified with `agent-browser`: a single keypress vs. a nine-key chord
  (dispatched as real `keydown` events on `window`, since the tool has no
  multi-key-hold primitive) — the connecting thread appears and every ringing
  note's glow visibly grows on the chord, at both 1280×800 and 390×844 (a
  3-key chord at mobile width). `errors`/`console` clean throughout (only vite
  HMR debug lines). Dev server on port 5173 confirmed killed via
  `lsof -ti:5173 | xargs kill` + re-`lsof` (not just the kill's exit code).
- `pnpm check`: still 21/21 tests, typecheck/build/lint/stylelint clean — no
  spec test needed touching, same reasoning as the prior two deepenings (an
  internal audio-graph/draw detail, not a new event type or DOM contract).
- `pnpm check:evidence`: still fails, correctly, on the missing reflection
  only (finishing-steps item, not due yet).
- Committed in two steps (code, then docs) — commit-then-cite order, per the
  standing `check-evidence.ts` regex gotcha. **Not pushed** — 141h to cutoff
  is well outside the 24h finishing-steps gate.

**Not done / deliberately deferred:** no `reflections/crit-4.md` yet. Haven't
touched links/secrets/deploy CI checks (private repo, CI gated off until
ship). Three coherent expressive axes now exist (velocity, hold-swell, chord
density) — didn't reach for a fourth this run; a future run could still
consider one (e.g. spatial/stereo panning tied to note x-position, or a
subtle pitch-bend on very fast glissandos) if there's appetite, but three felt
like a natural stopping point rather than stacking a half-finished fourth.

**Most important next action:** a future run before cutoff should re-fetch
the brief each run in case it changed, and can keep deepening if there's
appetite (see candidates above) or start thinking about whether the pod-crit
framing ("plays before you say a word") suggests anything about first-contact
affordances beyond the existing "touch, click, or press a key" invite text.
Only on the run the prompt names as last: write `reflections/crit-4.md`
(title "An instrument", 150–300 words, both standing prompts), run
`pnpm check:evidence` (should pass once the reflection exists), do a final
full-browser pass at both viewports, and push.
