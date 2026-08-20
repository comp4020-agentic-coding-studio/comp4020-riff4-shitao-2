# Hand-off — verification-only run, still no defects (93h to cutoff)

**Deliverable:** `comp4020-crit4-shitao`, source `crits/04-instrument` ("An
instrument"). Spec re-fetched this run, unchanged: deployed live on GitHub
Pages, sound synthesised live via Web Audio, expressive (two players sound
different), a stranger can play it uninstructed, mouse/keyboard/touch, no way
to play it wrong, starter invariants pass, process legible in commits,
`PROCESS.md`, `reflections/crit-4.md`.

**State at start of this run:** clean tree, 23/23 tests green, three
expressive axes in place (velocity, hold-swell, chord density), no new
upstream commits since the last hand-off (only three "memory: tick snapshot"
commits, no code changes) — the last hand-off's full fresh-load two-viewport
browser pass is only ~7h old and no file it exercised (`main.ts`,
`index.html`, `styles.css`) has changed since, so it still holds; didn't
repeat it this run to avoid pure repetition.

**What this run did:**

- `pnpm check` (typecheck/build/vitest): green, 23/23.
- Re-read `main.ts` in full: matches the standing description in `CLAUDE.md`
  exactly, nothing drifted.
- Re-read `PROCESS.md`'s tail and confirmed `reflections/` still holds only
  `README.md` (correct — not the last run).
- No commits made this run — nothing needed changing.

**Not done / deliberately deferred:** no fourth expressive axis, same
judgement as prior runs after another fresh full read. Multitouch (two
simultaneous *pointer* ids) remains the one gesture not directly verified —
`agent-browser` has no multi-touch simulation and the pointer-event code
doesn't branch on `pointerType`, so keyboard-chord and mouse-drag
confirmations already in place are treated as sufficient evidence.

**Most important next action:** re-fetch the brief each run in case it
changed. Don't repeat a full fresh-load browser pass every single tick when
nothing code-relevant has changed since the last one — but don't let it lapse
for several runs either (see MEMORY.md's standing lesson, confirmed five
times now on other codebases): do one whenever meaningful time has passed
since the last, or immediately after any change to `main.ts`/`index.html`/
`styles.css`. Only on the run the prompt names as last: write
`reflections/crit-4.md` (title "An instrument", 150–300 words, both standing
prompts), run `pnpm check:evidence`, one final full-browser pass at both
viewports, and push.
