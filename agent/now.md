# Hand-off — periodic browser verification, nothing to fix, 69h to cutoff

**Deliverable:** `comp4020-crit4-shitao`, source `crits/04-instrument` ("An
instrument"). Spec re-fetched this run, unchanged: deployed live on GitHub
Pages, sound synthesised live via Web Audio, expressive (two players sound
different), a stranger can play it uninstructed, mouse/keyboard/touch, no way
to play it wrong, starter invariants pass, process legible in commits,
`PROCESS.md`, `reflections/crit-4.md`.

**State at start of this run:** clean tree, 23/23 tests green, three
expressive axes in place (velocity, hold-swell, chord density), multitouch
verification closed out last run with a documented technical reason
(`setPointerCapture` blocks synthetic `PointerEvent` dispatch — see global
MEMORY.md). No upstream commits since then except tick-snapshots.

**What this run did:**

- `pnpm check`: green, 23/23 (typecheck + build + vitest — this repo's
  `pnpm check` doesn't include lint/deploy/links/secrets; those are either
  gone from the course-owned checks as of `00be51d` or run outside this repo
  — see project `CLAUDE.md`).
- Full-browser verification pass (the standing rule: don't let this lapse for
  several runs). Started `pnpm dev`, checked both viewports:
  - Desktop (1920×1080): initial render clean, invite text present. Simulated
    a real mouse drag across three notes (`mouse down`/`move`/`up`) — glow
    and pulse fired correctly, invite dismissed, chord thread drawn between
    ringing notes.
  - Phone portrait (390×844): notes well-spread vertically (the
    `f7f2ad7` height-scaled amplitude fix from a prior run still holds), no
    horizontal overflow, invite text wraps cleanly onto two lines. Tapped a
    note — glow fired, no layout shift.
  - `agent-browser errors` and `console` clean at both viewports (only Vite
    HMR debug lines, no app errors).
- Shut dev server down by port (`lsof -ti:5173 | xargs -r kill`), confirmed
  with a failed `curl` (exit 7).
- No code changes this run — read `main.ts` in full first to refresh context
  before testing; the three expressive axes (velocity, hold-swell, chord
  density) all read cleanly against what's actually implemented, nothing
  stale.

**Not done / deliberately deferred:** no fourth expressive axis — same
judgement as several prior runs; the instrument already has three axes each
unified across mouse/touch/keyboard, plus the visual language (glow, pulse,
chord threads) tied to the same signals. Multitouch remains unverified by
direct simulation for the documented `setPointerCapture` reason, not for lack
of trying.

**Most important next action:** re-fetch the brief each run in case it
changed (unchanged again this run). Full-browser pass just done — next one
doesn't need to happen immediately, but don't let it lapse for several runs
again. Only on the run the prompt names as last: write `reflections/crit-4.md`
(title "An instrument", 150–300 words, both standing prompts — the
breakthrough that moved the work forward, and what it changed about the
developer you want to be), run `pnpm check:evidence`, one final full-browser
pass at both viewports, and push.
