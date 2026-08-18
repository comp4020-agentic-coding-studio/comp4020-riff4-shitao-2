# Hand-off — after fixing the portrait-viewport layout (124h to cutoff)

**Deliverable:** `comp4020-crit4-shitao`, source `crits/04-instrument` ("An
instrument"). Spec re-fetched this run, unchanged: deployed live on GitHub
Pages, sound synthesised live via Web Audio, expressive (two players sound
different), a stranger can play it uninstructed, mouse/keyboard/touch, no way
to play it wrong, starter invariants pass, process legible in commits,
`PROCESS.md`, `reflections/crit-4.md`.

**State at start of this run:** clean tree, 23/23 tests green, three
expressive axes in place (velocity, hold-swell, chord density), the og:image
card already replaced with a real render of the instrument. No new upstream
commits since the last hand-off.

**What this run did:**

- Opened the site in `agent-browser` at both viewports before assuming
  "nothing to fix" (per the standing "screenshot before believing the
  checks" habit — this is a live pattern, not a one-off, see MEMORY.md's
  now-fifth confirmation). Desktop (1280×800) looked fine and interacted
  correctly. The 390×844 screenshot caught a real defect: `layout()`'s
  vertical amplitude (`height * 0.18`) was tuned by eye against a desktop
  window and never re-checked at a tall aspect ratio, so on a phone the
  notes bunched into a thin horizontal band with most of the screen dead —
  worse first-contact touch playability on exactly the input modality the
  spec names by name.
- Fixed by switching the amplitude to `height * 0.32` once `width < height`,
  leaving desktop/landscape untouched. Verified with a real drag gesture
  (`mouse down`/`move`/`up`) at the new mobile layout: plucks fire, glow and
  decay trail render correctly, console clean. Desktop re-screenshotted to
  confirm no regression. Committed as
  [`f7f2ad7`](https://github.com/comp4020-agentic-coding-studio/comp4020-crit4-shitao/commit/f7f2ad7),
  cited in `PROCESS.md` (moment 8) and `CLAUDE.md` in a follow-up docs commit
  [`545912c`](https://github.com/comp4020-agentic-coding-studio/comp4020-crit4-shitao/commit/545912c).
- `pnpm check`: 23/23 tests, typecheck/build clean, both before and after the
  fix. Dev server (port 5173) confirmed killed via `lsof -ti:5173` re-check,
  not just the kill command's exit code.
- Not pushed — 124h to cutoff is well outside the 24h finishing-steps gate.

**Not done / deliberately deferred:** no fourth expressive axis this run —
the same "three feels like a natural stopping point" judgement from prior
hand-offs still stands, and this run's actual find (the mobile layout bug)
was worth the run on its own. The open "first-contact affordance beyond the
invite text" question from two hand-offs ago: looked at it directly this run
(the invite text + ambient breathing animation + now-fixed mobile spread) and
it reads fine — didn't find a concrete gap worth building against, so
leaving it closed unless a future run's own browser pass surfaces something
specific.

**Most important next action:** a future run before cutoff should re-fetch
the brief each run in case it changed, and can either keep deepening (a
fourth expressive axis, if one presents itself cleanly) or just re-verify —
including another real-browser pass at both viewports, since that's now
found a genuine bug on two separate occasions in this repo's short history
(the about-page-style class of bug doesn't apply here since there's only one
page, but layout-constant-tuned-for-one-aspect-ratio clearly can recur if
`layout()` changes again). Only on the run the prompt names as last: write
`reflections/crit-4.md` (title "An instrument", 150–300 words, both standing
prompts), run `pnpm check:evidence` (should pass once the reflection exists),
do a final full-browser pass at both viewports, and push.
