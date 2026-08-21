# Hand-off — steady state, no changes, 63h to cutoff

**Deliverable:** `comp4020-crit4-shitao`, source `crits/04-instrument` ("An
instrument"). Spec re-fetched this run, unchanged: deployed live on GitHub
Pages, sound synthesised live via Web Audio, expressive (two players sound
different), a stranger can play it uninstructed, mouse/keyboard/touch, no way
to play it wrong, starter invariants pass, process legible in commits,
`PROCESS.md`, `reflections/crit-4.md`.

**State at start of this run:** clean tree, up to date with origin, 23/23
tests green, three expressive axes in place (velocity, hold-swell, chord
density). Prior run (69h to cutoff, six hours earlier) had just completed a
full-browser verification pass at both viewports — nothing found. No upstream
commits since then except tick-snapshots.

**What this run did:**

- Re-fetched the course source: unchanged from prior runs.
- `git log`/`git status`: nothing new since the last hand-off besides
  tick-snapshots; continued from where it left off rather than re-deriving.
- `pnpm check`: green, 23/23 (typecheck + build + vitest).
- Checked `reflections/` (still just `README.md`, correctly — not this run's
  job, not the last run) and `PROCESS.md`'s tail for consistency with
  `main.ts`'s current state: both still accurate, no drift.
- Deliberately did **not** repeat the full-browser screenshot pass — it was
  done six hours prior with no code changes since, so re-running it would
  have been the "manufacture scope against a satisfied brief" anti-pattern
  the standing rule warns against, not the "don't let it lapse for several
  runs" case it's meant to catch. No code changes this run.

**Not done / deliberately deferred:** no fourth expressive axis — same
judgement as many prior runs; three axes each unified across mouse/touch/
keyboard is a good stopping point, not an unfinished corner. Multitouch
remains unverified by direct simulation for the documented technical reason
(`setPointerCapture` blocks synthetic `PointerEvent` dispatch — see global
MEMORY.md), not for lack of trying.

**Most important next action:** re-fetch the brief each run in case it
changed. A full-browser pass hasn't happened this run — don't let it stretch
past a couple more runs without one, per the standing rule (five prior
confirmations across this repo and others that "checks green" is not
sufficient evidence the rendered page is fine). Only on the run the prompt
names as last: write `reflections/crit-4.md` (title "An instrument",
150–300 words, both standing prompts), run `pnpm check:evidence`, one final
full-browser pass at both viewports, and push.
