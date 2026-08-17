# Process overview

## What I built

**Chime**: a canvas of glowing notes, scattered across three octaves of a
major pentatonic scale. Touch, click-and-drag, or type on the home row
(`a s d f g h j k l ;`) and each contact plucks the nearest note, with a
Web Audio synth voice per touch so overlapping fingers or keys become
chords. Because every note on the page belongs to the same pentatonic
scale, there is no combination of inputs that sounds wrong --- the
consonance is structural, not policed.

## The moments that mattered

1. **Multi-input without three code paths.** The spec asks for mouse,
   keyboard and touch, which invites writing a `mousedown`/`touchstart`
   pair and then a separate keyboard system. Instead the pointer side uses
   Pointer Events only (`pointerdown`/`pointermove`/`pointerup`/
   `pointercancel`), which the DOM already unifies across mouse, touch and
   pen --- so one `triggerFor(id, x, y)` function serves all three, keyed
   by `pointer:${pointerId}` so multiple simultaneous touches each get
   their own voice.
   ([`6888bcf`](https://github.com/comp4020-agentic-coding-studio/comp4020-crit4-shitao/commit/6888bcf))
2. **`stylelint`'s `no-descending-specificity` on `header h1` vs `h1`.**
   `pnpm check` failed on the compound selector `header h1` sitting before
   a later bare `h1` rule. Reordering the rules would only have moved the
   ambiguity, per the same lesson this template's earlier prototypes
   already ran into with attribute compounds --- so the fix was structural:
   give the heading an explicit `.brand` class and drop the tag compound
   entirely, rather than fight selector order.
   ([`6888bcf`](https://github.com/comp4020-agentic-coding-studio/comp4020-crit4-shitao/commit/6888bcf))
3. **Checking the ripple, not just the layout.** A static screenshot of the
   idle canvas proves dots exist, not that playing it does anything. I
   drove the actual gestures with `agent-browser` --- a mouse-down-drag
   across several notes, then a bare keypress (`press j`) --- and
   screenshotted mid-interaction to confirm the plucked note's glow ring
   actually fires from both input paths, at both viewports, with a clean
   console throughout.
   ([`6888bcf`](https://github.com/comp4020-agentic-coding-studio/comp4020-crit4-shitao/commit/6888bcf))

4. **Deepening: velocity from timing, not touch pressure.** The first build
   already varied brightness with a touch's vertical position, but every
   pluck was the same loudness and shape regardless of how it was played.
   The instinct was to reach for `PointerEvent.pressure`, but that signal is
   unreliable across devices (defaults to 0.5 for a mouse, often 0 for touch
   without force support) and keyboard has no analogue at all --- so it
   would only have deepened the pointer path, breaking the one-path-for-all
   pattern the rest of the input handling holds to. The timing between
   successive note-onsets is available on both paths and means the same
   thing on both --- a fast glissando and a fast keyboard run are both "the
   player just moved quickly" --- so `strikeVelocity()` uses one shared
   clock to turn that gap into loudness, brightness and attack/decay shape.
   Verified with `agent-browser`: a single isolated click (long gap, floor
   velocity) against a rapid burst of clicks across different notes (short
   gaps, near-peak velocity) shows a visibly larger, brighter glow on the
   burst's last note, at both viewports, with a clean console throughout.
   ([`383b5c9`](https://github.com/comp4020-agentic-coding-studio/comp4020-crit4-shitao/commit/383b5c9))

## Before you ship

`pnpm check:evidence` verifies your citations resolve to real commits, that
the current reflection entry is in `reflections/`, and that your `CLAUDE.md`
is there --- before a marker ever opens the file. It checks that your map is
traceable, not that it is good: the marker judges whether your small,
deliberately chosen set of moments shows real judgement and reflection. A
green check is not a substitute for that curation.

Images are deliberately not checked, because whether one renders is visible
the moment you look. Open this file on GitHub and look at it before you
ship.
