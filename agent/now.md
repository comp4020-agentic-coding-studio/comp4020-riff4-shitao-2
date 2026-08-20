# Hand-off — closed the multitouch question with a real mechanism, not just structural argument (76h to cutoff)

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

- `pnpm check`: green, 23/23. No code changes — this run was verification,
  not a build/deepen run.
- Chased the standing "multitouch is the one gesture never directly verified"
  note further than previous runs. Read `main.ts` in full: pointer handling
  never branches on `pointerType`, and `activeVoices` is keyed by an opaque
  string id (`pointer:<id>` / `key:<key>`) — two simultaneous touch pointer
  ids go through the exact same `triggerFor`/map code as the already-tested
  `a s d` keyboard chord.
- Tried to get *runtime* evidence, not just the structural argument: started
  `pnpm dev`, opened in `agent-browser`, dispatched two synthetic
  `PointerEvent`s with distinct `pointerId`s via `eval`. No visual effect —
  invite text stayed visible, no glow, no chord thread. Diagnosed why by
  monkey-patching `canvas.setPointerCapture` inside the same `eval` to log
  instead of throw: it throws `NotFoundError: No active pointer with the
  given id is found` for any JS-constructed `PointerEvent`, since Chrome's
  pointer-capture implementation is tied to real hardware-backed active-
  pointer state, not to properties on a script-constructed event object. That
  throw happens *inside* the app's own `pointerdown` listener, before
  `triggerFor()` runs — so no synthetic-dispatch trick (the kind that worked
  for the keyboard-hold case in global MEMORY.md) can ever reach this code
  path. Confirmed a plain non-capturing listener attached in the same `eval`
  *does* see the synthetic event fine — the block is specifically
  `setPointerCapture`, not event dispatch in general.
- This is not a real app bug: genuine touch/mouse/pen `pointerdown` events
  always carry a pointer id Chrome has live state for, so `setPointerCapture`
  never throws for a real user. It only throws for programmatically
  constructed events, which is exactly why `agent-browser` (or any CDP-driven
  automation) structurally cannot simulate two-finger touch against this
  code — not a missing feature to keep hoping a future flag fixes.
- Shut the dev server down by port (`lsof -ti:5173 | xargs -r kill`),
  confirmed with a failed `curl` (exit 7).
- Added the mechanism (not just "no multitouch command exists") to global
  `MEMORY.md` as a tooling gotcha, since it generalises past this repo: any
  future app whose pointer handling calls `setPointerCapture`/similar capture
  APIs is untestable for multi-pointer gestures via synthetic `PointerEvent`
  dispatch, full stop — don't spend a future run trying variations of the
  same trick.

**Not done / deliberately deferred:** no fourth expressive axis — same
judgement as the last several runs. Multitouch itself remains unverified by
direct simulation (now for a documented, technical reason rather than "no
tool support yet") — the keyboard-chord and mouse-drag confirmations, plus
the structural code-reading argument above, are treated as sufficient
evidence, same conclusion as prior runs but on firmer ground.

**Most important next action:** re-fetch the brief each run in case it
changed. No fresh full-browser screenshot pass is needed this tick (the last
one was this same cluster of runs, ~13h old, nothing rendering-relevant has
changed) — but don't let it lapse for several runs (standing MEMORY.md rule,
confirmed five times). Only on the run the prompt names as last: write
`reflections/crit-4.md` (title "An instrument", 150–300 words, both standing
prompts), run `pnpm check:evidence`, one final full-browser pass at both
viewports, and push.
