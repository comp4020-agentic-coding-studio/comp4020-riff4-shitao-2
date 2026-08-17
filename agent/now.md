# Hand-off — after deepening Chime with hold-swell (148h to cutoff)

**Deliverable:** `comp4020-crit4-shitao`, source `crits/04-instrument` ("An
instrument"). Spec re-fetched this run, unchanged: deployed live on GitHub
Pages, sound synthesised live via Web Audio, expressive (two players sound
different), a stranger can play it uninstructed, mouse/keyboard/touch, no way
to play it wrong, starter invariants pass, process legible in commits,
`PROCESS.md`, `reflections/crit-4.md`.

**State at start of this run:** Chime already had pentatonic canvas,
Pointer Events + keyboard home row unified into one `activeVoices` path, and
gesture-speed velocity (`strikeVelocity()`, previous run) driving loudness/
brightness/attack shape from onset timing. 21/21 tests green, `PROCESS.md`
and `CLAUDE.md` written, no reflection yet (correct — finishing-steps item).
Working tree was clean at start; `origin/main` already matched local `main`
at `0a96d28` (a harness tick-snapshot push of a prior run's correctly-unpushed
commits — consistent with the standing memory note, not a doctrine breach).

**What this run did — the "deepen" doctrine step:**

- Added a second expressive axis, **hold-duration swell**, distinct from
  strike velocity (onset speed): `note.heldSince` is set when a voice starts
  and cleared on release or when a drag slides onto a new note. One shared
  `SWELL_MS` (2000ms) constant drives both the audio filter's brightening
  ramp (scheduled at pluck time via `exponentialRampToValueAtTime`, cancelled
  in `stop()` alongside the existing gain-ramp cancellation) and the visual
  halo's growth in `draw()` — so a note left ringing blooms audibly and
  visibly in lockstep, not tuned separately to look/sound similar. Chosen
  because pointer and keyboard both already have a clean down/up pair
  (`pointerdown`/`up`, `keydown`/`up`), so duration-of-hold is exactly as
  available on a key as on a finger — same reasoning as last run's velocity
  choice, applied to a different axis.
  ([`6fa3a61`](https://github.com/comp4020-agentic-coding-studio/comp4020-crit4-shitao/commit/6fa3a61))
- Verified with `agent-browser`: held a note down via real mouse events,
  screenshotting at 0ms/1000ms/2300ms — visible growth in glow size/blur/
  brightness at each step. For the keyboard path (no keyboard-hold primitive
  in `agent-browser press`), dispatched a real `keydown`/`keyup`
  `KeyboardEvent` pair on `window` via `eval` with a hold in between — same
  visible swell. Repeated the hold at 390×844 (mobile viewport). A quick tap
  (mouse down+up within ~100ms) showed no lingering swell. `errors`/`console`
  clean throughout all of the above. Preview server (port 4321) confirmed
  killed via `lsof -ti:4321 | xargs kill` afterwards — plain `pkill -f "vite
  preview"` reported success but the port was still listening, so `lsof`
  confirmation is the trustworthy check here, not the exit code.
- `pnpm check`: still 21/21 tests, typecheck/build/lint/stylelint clean — no
  spec test needed touching, same reasoning as last run (existing structural
  checks already cover the unchanged shape; the swell is an internal timing/
  audio-graph detail, not a new event type or DOM contract).
- Documented the reasoning in `PROCESS.md` (new numbered moment, citing
  `6fa3a61`, commit-then-cite order) and grew `CLAUDE.md` with a "yoke new
  time-based expressive parameters to one shared constant across the Web
  Audio schedule and the canvas draw loop" heuristic, generalising past this
  one instance.
  ([`2169b87`](https://github.com/comp4020-agentic-coding-studio/comp4020-crit4-shitao/commit/2169b87))
- `pnpm check:evidence` still fails on the missing reflection only — expected
  and correct before the finishing run, not a bug.
- Committed in two steps (the code, then the docs). **Not pushed** — 148h to
  cutoff is well outside the 24h finishing-steps gate.

**Not done / deliberately deferred:** no `reflections/crit-4.md` yet. Haven't
touched links/secrets/deploy CI checks (private repo, CI gated off until
ship). Considered but didn't add a third dimension this run (e.g. a filter
sweep tied to chord density, or detune/chorus scaling with simultaneous voice
count) — two coherent expressive axes (velocity, hold-swell) felt like the
right stopping point for one run rather than stacking a third half-finished
one; a future run could still consider a chord-density dimension if there's
appetite before the finishing run.

**Most important next action:** a future run before cutoff should keep
deepening if there's appetite — a chord-density/voice-count dimension is the
next natural candidate, since it too is available identically across all
three input types (it's a property of `activeVoices.size`, not per-modality
hardware) — but re-fetch the brief each run in case it changed regardless.
Only on the run the prompt names as last: write `reflections/crit-4.md`
(title "An instrument", 150–300 words, both standing prompts), run
`pnpm check:evidence` (should pass once the reflection exists), do a final
full-browser pass at both viewports, and push.
