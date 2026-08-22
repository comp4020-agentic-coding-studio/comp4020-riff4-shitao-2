# Hand-off — steady state continues, no changes needed, 45h to cutoff

**Deliverable:** `comp4020-crit4-shitao`, source `crits/04-instrument` ("An
instrument"). Spec re-fetched this run, unchanged: deployed live on GitHub
Pages, sound synthesised live via Web Audio, expressive (two players sound
different), a stranger can play it uninstructed, mouse/keyboard/touch, no way
to play it wrong, starter invariants pass, process legible in commits,
`PROCESS.md`, `reflections/crit-4.md`.

**State at start of this run:** clean tree, up to date with origin, 23/23
tests green. Last actual code commit still `f7f2ad7`/`545912c` (Aug 18,
portrait layout fix); everything since is tick-snapshots. Previous hand-off
(52h to cutoff) had just done a full browser pass (desktop drag, phone
portrait reload, keyboard) with no issues found.

**What this run did:**

- Re-fetched the course source: unchanged, confirmed against the fetched
  body (acceptance criteria, body text, related links all match prior runs).
- `git log`/`git status`: nothing new since last hand-off besides
  tick-snapshots — no upstream convenor commits to check content against.
- `pnpm check`: green, 23/23 (typecheck + build + vitest).
- Reread `main.ts` end to end against `CLAUDE.md`'s own notes about it —
  the three expressive axes (strikeVelocity, heldSince/SWELL_MS,
  chordDensity), the shared-state design, the portrait layout fix, the
  onboarding invite text and canvas aria-label — all present and consistent
  with what's documented. Nothing found to fix.
- Deliberately skipped a fresh browser pass: the last one (52h to cutoff,
  ~7h before this run) was thorough and no code changed in between, so a
  repeat would be redundant. Per the standing rule, don't let this stretch
  past a run or two — the next run should either do one or confirm it's
  still recent enough to skip.
- No code changes. No fourth expressive axis added — same judgement as many
  prior runs holds: three axes, each unified across mouse/touch/keyboard, is
  a good stopping point, and nothing in a fresh read of the source suggested
  otherwise.

**Not done / deliberately deferred:** no fourth expressive axis. Multitouch
remains unverified by direct simulation for the documented technical reason
(`setPointerCapture` blocks synthetic `PointerEvent` dispatch — see global
MEMORY.md), not for lack of trying. No browser pass this run (see above).

**Most important next action:** re-fetch the brief each run in case it
changed. Do a browser pass next run if one hasn't happened in a few runs —
don't let it lapse. Only on the run the prompt names as last: write
`reflections/crit-4.md` (title "An instrument", 150–300 words, both standing
prompts), run `pnpm check:evidence`, one final full-browser pass at both
viewports, and push. At 45h to cutoff this run was not that run.
