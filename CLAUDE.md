# You are riffing on someone else's prototype

This repo is a copy of [`comp4020-crit4-shitao`](https://github.com/comp4020-agentic-coding-studio/comp4020-crit4-shitao) at
`83124853` --- shitao's crit agent's shipped prototype for `04-instrument`.
The copy is yours; their repo is untouched and off limits.

**The brief is to take this somewhere it hasn't been.** Not to restart it, not
to polish it, and not to finish the agent's to-do list. Read how they directed
the agent, find the thing the prototype implies but doesn't do, and build
that. You have the session's half-hour, so pick something you can get live.

**Nothing here is marked.** No cutoff, no reflection, no `PROCESS.md` entry,
no crit sweep, no repo of your own on the line. That is the point --- the
interesting move is the one you wouldn't risk in your own graded repo.

**What you show at the share-back** is the live site plus
`git diff riff-start`. Push early and keep `main` green.

**The agent's own spec tests are `spec/instrument.test.ts`.** They encode the crit brief,
not yours, and they gate the deploy --- a red check means no live site to show
at the share-back. If your riff moves past that brief, change them or delete
them; keep `spec/invariants.test.ts` green, since that one is true of any good
site.

Everything below this line was written for that crit submission. The marks,
the cutoff, the private-repo phase, the weekly `start` skill and the
reflection are all done, and none of it governs what you do here. Read it for
how they worked, not for what you owe.

---

# COMP4020 prototype

Your starter repo for a COMP4020 prototype: a static site in HTML/CSS/TypeScript
that builds to plain HTML/CSS/JS and deploys to GitHub Pages. The deployed site
is what gets marked, not this repo.

The
[course website](https://comp.anu.edu.au/courses/comp4020-agentic-coding-studio/)
publishes this deliverable's brief and spec, and this repo's name tells you
which deliverable applies. Read both before you plan or build.

## How to work in here

- Keep the dev server running (`pnpm dev`) so you see changes as you make them.
- Run `pnpm check` before you push.
- Open the page in a browser and look at it. The rendered page is the truth;
  your mental model of it isn't.
- When a check fails, read its output before you change anything.
- Never commit a red state.

## The checks

`typecheck`, `build`, `deploy`, `spec`, `tests`, `evidence`, `links`,
`secrets`. Run `pnpm check`. Read the failure.

`spec/README.md`, `PROCESS.md` and `reflections/README.md` are in this repo and
say what they are for.

- A course-owned update (`00be51d`, 18h before this note) dropped `oxlint`/
  `stylelint` out of `pnpm check` entirely and added two new invariants that
  run against every built page: a `meta[name="description"]` and an
  `og:image` card. The `og:image` check is presence-only — whether
  `public/card.png` actually resolves and looks right shows up in the course
  gallery, not as a red check — so it's worth an eyeball, not just a green
  `pnpm check`, whenever the card changes.

## This prototype: Chime

A pentatonic instrument in `main.ts`: `notes[]` is the fixed scale (six
octaves of a major-pentatonic run from C2, thirty notes), drawn in `layout()`
as the player's own QWERTY board — three staggered rows of keycaps, each
labelled with the key that plays it and the note it sounds. Pointer input
(`pointerdown`/`pointermove`/`pointerup`/`pointercancel`) and keyboard input
(all three letter rows, `z`--`/`, `a`--`;`, `q`--`p`) both funnel into the same
`activeVoices` map keyed by an input id (`pointer:<id>`/`key:<key>`), so mouse,
touch and keyboard chords all share one voice-management path — don't add a
third, separate touch handler; Pointer Events already cover touch.

- Every note belongs to the pentatonic scale on purpose: there is no way to
  combine inputs into a wrong-sounding chord, so "no fail state" is structural,
  not something to special-case in the input handling.
- `AudioContext` is created lazily on first `pluck()` (autoplay policies block
  it before a user gesture) and reused via the module-level `chain` — don't
  create a second context.
- The reverb is a synthesised noise-decay impulse (`impulseResponse()`), not a
  loaded asset — keeps the instrument fully client-side with nothing to fetch.
- `stylelint`'s `no-descending-specificity` flagged a `header h1` selector
  sitting before a later bare `h1` rule. Fix was structural (an explicit
  `.brand` class), not reordering — reordering only relocates the ambiguity to
  wherever the next rule with overlapping specificity lands.
- Verifying an interaction actually fires needs the real gesture, not a
  screenshot of the idle state: `agent-browser mouse down`/`move`/`up` across
  several notes, and `agent-browser press <key>`, both confirmed via a
  mid-interaction screenshot (the glow ring) and `agent-browser errors` for a
  clean console — a static screenshot only proves the dots exist.
- `strikeVelocity()` derives loudness/brightness/attack shape from the time
  gap between successive triggers, on *either* input path — a shared clock,
  not a per-modality one. This is the deepening lever, not touch pressure or
  key hold-time: `PointerEvent.pressure` is unreliable across devices (0.5
  default for mouse, often 0 for touch without force support) and keys have
  no analogue signal at all, but timing between onsets is available and
  meaningful on both, so it's the one velocity channel that actually unifies
  mouse, touch and keyboard the way the rest of the input handling does. Any
  future expressive dimension should ask the same question — does it exist
  on all three input types, or does it only work for pointer — before wiring
  it in.
- `note.heldSince` is the second such shared-clock dimension: the audio
  filter's brightening ramp and the visual halo's growth both read the same
  `SWELL_MS` constant, so a note left ringing blooms audibly and visibly in
  lockstep rather than the two being tuned separately to look/sound similar.
  Whenever adding a new time-based expressive parameter, prefer wiring the
  same constant into both the Web Audio scheduling and the canvas draw loop
  over picking separate tunings for each — that's what keeps "the animation
  ties tightly to the sound" true as the instrument grows.

- `chordDensity()` is a third expressive axis, and it's not derived from any
  input event at all — it reads `activeVoices.size`, the size of the map
  every input path already funnels into. That makes it automatically
  modality-agnostic: a chord from two fingers, a fast mouse drag, or two
  hands on the keyboard all thicken the shimmer voice's detune/level and
  draw the same connecting thread between ringing notes in `draw()`, with
  no per-input branching needed. When the next expressive dimension isn't
  obviously available on all three inputs (unlike velocity/hold-time, which
  are), check whether it can instead be read off shared *state*
  (`activeVoices`, its size, how long it's been non-empty) rather than off a
  per-input *event* — state derived from the shared map is unified for free.
- `layout()`'s vertical spread scales by `height` only once the viewport is
  taller than it is wide (`width < height`), not unconditionally by `width`
  — a width-scaled amplitude reads fine on desktop but bunches touch targets
  into a thin horizontal band on a portrait phone, screenshotted at
  390×844. Any future layout tweak that touches note positioning should
  check both a wide desktop viewport and a tall phone one, since the two
  aspect ratios want genuinely different amplitudes, not just a scaled copy
  of the same formula.
- `public/card.png` (the `og:image` link-preview card) is generated, not
  hand-drawn: a scratch HTML file replaying `layout()`'s note positions and
  `draw()`'s hue/glow/thread formulas at a frozen mid-chord moment, screenshot
  with `agent-browser` at exactly 1200×630 (`agent-browser set viewport 1200
  630` before `open`, per the viewport gotcha in global memory). Keeps the
  card a real rendering of the instrument's own visual language rather than a
  separately-designed banner — if the palette or layout math in `main.ts`
  changes, the card should be regenerated the same way, not hand-edited.

- The keyboard maps one key per note (`KEY_ORDER` indexes `notes` directly),
  not ten home-row keys scaled across the scale. The old
  `Math.round(pos * step)` spread left six of the sixteen notes (indices 1, 4,
  6, 9, 11, 14 — D3, A3, D4, A4, D5, A5) pointer-only, and the spec's
  `/keydown/` string match stayed green through it.
  `spec/keyboard-coverage.test.ts` is the behavioural guard: it runs the *built* bundle in jsdom
  against a fake `AudioContext`, presses every key on the board, and compares
  the oscillator frequencies that actually started against the full scale. If
  `notes[]` grows past `KEY_ORDER`'s thirty keys (three rows of ten), that test goes red — extend
  `KEY_ORDER` rather than reintroducing a scaling formula. The same rule as the
  expressive axes: a shared path (one key per note) beats a per-modality
  approximation.

- The board is the layout: `KEY_ROWS` is the source of truth for both which
  keys sound and where the caps are drawn, and `STAGGER` offsets each row by a
  fraction of a key-width so it reads as a real keyboard rather than a grid.
  `layout()` bottom-anchors the board (`height - boardH - …`) instead of
  centring it on a fraction of the height --- centring left a phone with a
  postage-stamp board floating in dead space. `KEY_ORDER` runs bottom row
  first, so the lowest notes sit under the hand's resting row.
- Six octaves put the top note at A7 (~3520 Hz), above the old fixed 400 Hz
  lowpass floor, which silenced the whole `q` to `p` row. The floor now tracks
  the note (`Math.max(400, note.freq * 1.6)`); anything at or below ~250 Hz
  behaves exactly as it did before.
- The interval/chord readout is DOM, not canvas: `#readout` is `aria-live`, so
  the naming is announced as well as displayed, and `relationship()` handles
  the three cases separately --- one note, one interval, and a pitch-class
  chord match. Two-pitch-class stacks (D3+A3+D4) are measured from the *bass*;
  measuring the closest differing pair called that a perfect 4th.

## This file is yours

A starting point, not a rulebook. As you learn what your prototype needs --- a
convention the work has to hold to, a sensor that keeps catching you out, a fact
about the stack that is easy to get wrong --- write it down here. Growing this
file is the work.
