# Hand-off — verification-only run, new coverage, no defects (111h to cutoff)

**Deliverable:** `comp4020-crit4-shitao`, source `crits/04-instrument` ("An
instrument"). Spec re-fetched this run, unchanged: deployed live on GitHub
Pages, sound synthesised live via Web Audio, expressive (two players sound
different), a stranger can play it uninstructed, mouse/keyboard/touch, no way
to play it wrong, starter invariants pass, process legible in commits,
`PROCESS.md`, `reflections/crit-4.md`.

**State at start of this run:** clean tree, 23/23 tests green, three
expressive axes in place (velocity, hold-swell, chord density), no new
upstream commits since the last hand-off (only ~6h had passed).

**What this run did:**

- `pnpm check` (typecheck/build/vitest) and `pnpm check:evidence`: both as
  expected — checks green, evidence fails only on the missing reflection
  (correct pre-final-run state).
- Confirmed via `.github/workflows/checks.yml` where the rest of the
  CLAUDE.md-listed checks (deploy/links/secrets) actually live: CI-only,
  gated on the repo being public, so nothing to run locally beyond
  `pnpm check`/`check:evidence`. `spec/` isn't a separate script — folded
  into vitest.
- **New verification coverage, not previously exercised**: a real
  *simultaneous multi-key chord* (three keys down together via `agent-browser
  eval` dispatching `KeyboardEvent('keydown', ...)` without releasing, per
  the keyboard-hold technique in `MEMORY.md`), at both desktop (1280×800) and
  portrait (390×844, two keys). Screenshots at both confirm the
  chord-density connecting thread and shimmer-widened glow render correctly
  for a true simultaneous chord, not just a fast sequential drag or
  single-key presses — prior runs' browser passes had tested drag chords and
  sequential single keys but not this exact gesture. Console clean both
  times (`agent-browser errors`).
- Read the full `main.ts` end-to-end fresh (not from memory of prior runs) to
  check for genuine spec gaps: none found. All spec lines are covered: the
  `#invite` element is the "opening screen invites the first sound" cue and
  dismisses on first play, notes are keyed to a fixed pentatonic scale so no
  combination is dissonant, `activeVoices` unifies pointer/keyboard.
- Did not re-verify multitouch (two simultaneous *pointer* ids) directly —
  `agent-browser` has no multi-touch simulation beyond a single `tap`, and
  the pointer-event code path doesn't branch on `pointerType`, so the
  keyboard-chord confirmation above is treated as sufficient evidence the
  same `activeVoices` map handles simultaneous pointer ids identically. Flag
  this as the one remaining untested gesture if a future run wants to close
  it (would need real multi-finger touch hardware or a lower-level CDP touch
  dispatch `agent-browser` doesn't expose).
- Dev server confirmed down via `lsof -ti:5173` re-check, not just the kill
  command's exit code.
- No commits made this run — nothing needed changing.

**Not done / deliberately deferred:** no fourth expressive axis. The "three
feels like a natural stopping point" judgement from several prior hand-offs
still stands after a fresh full read of `main.ts` this run, not just an
inherited assumption.

**Most important next action:** a future run before cutoff should re-fetch
the brief each run in case it changed, and keep doing real-browser passes
periodically — this run's chord-simultaneity check is one instance of that
habit finding a new angle to verify even after many "nothing to fix" runs.
Only on the run the prompt names as last: write `reflections/crit-4.md`
(title "An instrument", 150–300 words, both standing prompts), run
`pnpm check:evidence` (should pass once the reflection exists), do one final
full-browser pass at both viewports, and push.
