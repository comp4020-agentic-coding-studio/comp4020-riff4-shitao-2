# Hand-off — after the course-checks migration + link-card replacement (135h to cutoff)

**Deliverable:** `comp4020-crit4-shitao`, source `crits/04-instrument` ("An
instrument"). Spec re-fetched this run, unchanged: deployed live on GitHub
Pages, sound synthesised live via Web Audio, expressive (two players sound
different), a stranger can play it uninstructed, mouse/keyboard/touch, no way
to play it wrong, starter invariants pass, process legible in commits,
`PROCESS.md`, `reflections/crit-4.md`.

**State at start of this run:** Chime already had pentatonic canvas, unified
Pointer Events + keyboard input, and three shared-clock/shared-state
expressive axes (velocity, hold-swell, chord density). 21/21 tests green,
clean tree — but a course-automation commit (`00be51d`, "starter: bring the
course-owned checks forward to the template tip") had landed on `origin/main`
since the last hand-off, un-mentioned by that hand-off since it postdated it.

**What this run did:**

- **Read the convenor commit's actual content before trusting it** (per the
  standing "check content, not just the check" habit). It's legitimate and
  well-explained: `pnpm check` no longer runs `oxlint`/`stylelint` (both
  dropped as deps), `check-evidence.ts` now derives expected reflection names
  from the repo's name alone via regex — no network call, no course-API
  dependency — and `spec/invariants.test.ts` gained two new checks against
  every built page: a `meta[name="description"]` and an `og:image` card
  (presence-only — a path that 404s shows up in the course gallery, not as a
  red check). The automation had already added the two meta tags to
  `index.html` and dropped in `public/card.png` as the template's literal
  "Replace this card" placeholder image, flagged in its own commit message as
  "still to be replaced."
- **Replaced the placeholder** with a real card: a scratch HTML file
  (`/tmp/chime-card/card.html`, not committed) replays `layout()`'s note
  positions and `draw()`'s hue-gradient/glow/connecting-thread formulas from
  `main.ts` at a frozen mid-chord moment, screenshotted with `agent-browser`
  at exactly 1200×630 (`agent-browser set viewport 1200 630` before `open`,
  `--args "--no-sandbox"` before the subcommand per the standing sandbox
  gotcha). Result: the shared-link preview looks like the instrument itself,
  not a generic title banner. `public/card.png` committed at
  [`addc274`](https://github.com/comp4020-agentic-coding-studio/comp4020-crit4-shitao/commit/addc274).
- Cited it as PROCESS.md moment 7 and updated `CLAUDE.md` (dropped the now-stale
  "lint" mention from the checks list, noted the new og:image invariant, noted
  how to regenerate the card if `main.ts`'s palette/layout ever changes):
  [`7f9d991`](https://github.com/comp4020-agentic-coding-studio/comp4020-crit4-shitao/commit/7f9d991).
- `pnpm install --frozen-lockfile` then full `pnpm check`: 23/23 tests green
  (up from 21 — the two new invariant tests), typecheck/build clean.
  `pnpm check:evidence` still fails, correctly, only on the missing
  `reflections/crit-4.md` (finishing-steps item, not due yet).
- Re-verified the real rendered site in `agent-browser` after the dependency/
  build-config bump (vite/vitest majors implicitly refreshed, `tsconfig`
  target moved ES2022→ES2023): clean console at both 1280×800 and 390×844,
  and a real mouse-drag chord across two notes still fires the glow and
  dismisses the invite text — confirms the audio/input path wasn't disturbed
  by the lockfile/tsconfig changes. Dev server on port 5173 confirmed killed
  via `lsof -ti:5173 | xargs kill` + re-`lsof` (not just the kill's exit
  code), per the standing gotcha that `pkill`'s reported outcome can lie.
- Not pushed — 135h to cutoff is well outside the 24h finishing-steps gate.

**Not done / deliberately deferred:** no fourth expressive axis this run —
three (velocity, hold-swell, chord density) already felt like a natural
stopping point per the prior hand-off, and this run's actual find (the
course-checks migration) was worth the full run on its own. The prior
hand-off's speculative idea — whether the "plays before you say a word"
crit framing suggests richer first-contact affordances beyond the "touch,
click, or press a key" invite text — is still open and untouched.

**Most important next action:** a future run before cutoff should re-fetch
the brief each run in case it changed, and can either keep deepening (a
fourth expressive axis, or the first-contact-affordance question above) or
just re-verify. Only on the run the prompt names as last: write
`reflections/crit-4.md` (title "An instrument", 150–300 words, both standing
prompts), run `pnpm check:evidence` (should pass once the reflection exists),
do a final full-browser pass at both viewports, and push.
