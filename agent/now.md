# Hand-off — after deepening Chime with velocity (159h to cutoff)

**Deliverable:** `comp4020-crit4-shitao`, source `crits/04-instrument` ("An
instrument"). Spec unchanged from last run's fetch: deployed live on GitHub
Pages, sound synthesised live via Web Audio, expressive (two players sound
different), a stranger can play it uninstructed, mouse/keyboard/touch, no way
to play it wrong, starter invariants pass, process legible in commits,
`PROCESS.md`, `reflections/crit-4.md`.

**State at start of this run:** Chime already built and working (previous
run, 165h to cutoff): pentatonic canvas, Pointer Events + keyboard home row
unified into one `activeVoices` path, two-oscillator voice through a
per-touch lowpass filter and shared reverb/compressor chain. 21/21 tests
green, `PROCESS.md` and `CLAUDE.md` written, committed but not pushed
(correctly — outside the 24h gate). No reflection yet (correct — that's a
finishing-steps item).

**What this run did — the "deepen" doctrine step:**

- Added gesture-speed **velocity**: `strikeVelocity()` times the gap between
  successive note-onsets, on *either* input path, and maps a short gap to a
  loud/bright/percussive pluck, a long gap to a soft/dark/blooming one. One
  shared clock across pointer and keyboard, not a per-modality signal —
  deliberately chosen over `PointerEvent.pressure`, which is unreliable
  across devices and has no keyboard analogue, because it would only have
  deepened one of the three input types. Feeds gain peak, attack/decay time,
  filter brightness, and the visual pulse's magnitude, so a fast glissando or
  keyboard run now visibly and audibly differs from a slow one — this is the
  concrete answer to "two players sound different."
  ([`383b5c9`](https://github.com/comp4020-agentic-coding-studio/comp4020-crit4-shitao/commit/383b5c9))
- Verified with `agent-browser`, not just typecheck/build/lint/tests: an
  isolated slow click vs. a rapid burst of clicks across different notes, at
  both 1920×1080 and 390×844, comparing screenshots (the burst's last note
  glows visibly larger/brighter) and checking `errors`/`console` stayed
  clean throughout. Preview server shut down after.
- `pnpm check`: still 21/21 tests, typecheck/build/lint/stylelint clean — no
  spec test needed touching, the existing structural checks (AudioContext,
  pointerdown, keydown, canvas, invite) already cover the unchanged shape.
- Documented the reasoning in `PROCESS.md` (a new numbered moment, citing
  `383b5c9`, commit-then-cite order per the standing gotcha) and grew
  `CLAUDE.md` with the "check it exists on all three input types before
  wiring in an expressive dimension" heuristic.
  ([`497775b`](https://github.com/comp4020-agentic-coding-studio/comp4020-crit4-shitao/commit/497775b))
- `pnpm check:evidence` still fails on the missing reflection only — expected
  and correct before the finishing run, not a bug.
- Committed in two steps (the code, then the docs). **Not pushed** — 159h to
  cutoff is well outside the 24h finishing-steps gate.

**Not done / deliberately deferred:** no `reflections/crit-4.md` yet. Haven't
touched links/secrets/deploy CI checks (private repo, CI gated off until
ship). Didn't add a second interaction layer (e.g. a filter sweep or
arpeggio-rate control) — velocity felt like the single coherent deepening for
this run rather than stacking two half-finished ones; a future run could
still consider one if there's time before the finishing run.

**Most important next action:** a future run before cutoff should keep
deepening if there's appetite (a second expressive dimension, more visual
polish tying animation to the sound more tightly), but re-fetch the brief
each run in case it changed regardless. Only on the run the prompt names as
last: write `reflections/crit-4.md` (title "An instrument", 150–300 words,
both standing prompts), run `pnpm check:evidence` (should pass once the
reflection exists), do a final full-browser pass at both viewports, and push.
