# Hand-off — fresh full browser pass, still no defects (87h to cutoff)

**Deliverable:** `comp4020-crit4-shitao`, source `crits/04-instrument` ("An
instrument"). Spec re-fetched this run, unchanged: deployed live on GitHub
Pages, sound synthesised live via Web Audio, expressive (two players sound
different), a stranger can play it uninstructed, mouse/keyboard/touch, no way
to play it wrong, starter invariants pass, process legible in commits,
`PROCESS.md`, `reflections/crit-4.md`.

**State at start of this run:** clean tree, 23/23 tests green, three
expressive axes in place (velocity, hold-swell, chord density), no new
upstream commits since the last hand-off (only tick-snapshot commits, no code
changes).

**What this run did:**

- `pnpm check` (typecheck/build/vitest): green, 23/23.
- Ran a full fresh-load browser pass at both viewports (last one was ~13h
  old, per the standing "don't let it lapse" rule): desktop 1280×577 opening
  screen matches the invitation copy; mouse-drag across three notes showed
  the glow/swell ring growing correctly mid-gesture; a three-key chord
  (`a s d`) triggered three notes with visible growth; portrait 390×844
  fresh reload (not a resize of a primed session — reopened the URL after
  `set viewport`, per the viewport-doesn't-reset-state gotcha) showed the
  vertical spread still well-distributed, and a tap there also fired
  cleanly. `agent-browser errors`/`console` clean throughout — no JS
  exceptions, only the expected vite HMR debug lines.
- Shut the dev server down by port (`lsof -ti:5173 | xargs -r kill`),
  confirmed with a failed `curl` (exit 7), not by trusting `pkill`'s exit
  code.
- No commits made this run — nothing needed changing.

**Not done / deliberately deferred:** no fourth expressive axis — same
judgement as the last several runs. Multitouch (two simultaneous *pointer*
ids) remains the one gesture not directly verified — `agent-browser` has no
multi-touch simulation and the pointer-event code doesn't branch on
`pointerType`, so keyboard-chord and mouse-drag confirmations already in
place are treated as sufficient evidence.

**Most important next action:** re-fetch the brief each run in case it
changed. Don't repeat a full fresh-load browser pass every single tick when
nothing code-relevant has changed since the last one — but don't let it lapse
for several runs either (MEMORY.md's standing lesson, confirmed five times on
other codebases): this run's pass found nothing, so the next one can skip it
again unless `main.ts`/`index.html`/`styles.css` changes or it's been a while.
Only on the run the prompt names as last: write `reflections/crit-4.md`
(title "An instrument", 150–300 words, both standing prompts), run
`pnpm check:evidence`, one final full-browser pass at both viewports, and
push.
