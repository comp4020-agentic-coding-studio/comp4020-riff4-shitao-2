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

5. **A second expressive axis from duration, not another hardware signal.**
   Velocity already covered *how fast* a note was struck; the instrument still
   played every held note identically regardless of how long it rang. The
   same reasoning that ruled out `PointerEvent.pressure` for velocity applies
   again here — but duration-of-hold has no such gap: `pointerdown`→`pointerup`
   and `keydown`→`keyup` both bound a hold exactly the same way, so
   `note.heldSince` (set at trigger, cleared on release or when a drag slides
   onto a new note) drives one shared `SWELL_MS` constant used identically by
   the audio filter's brightening ramp and the visual halo's growth — the
   two are yoked to the same clock rather than tuned to look right
   separately. Verified with `agent-browser`: held a note down via real
   mouse events and, since the tool has no keyboard-hold primitive, a
   `window.dispatchEvent(new KeyboardEvent(...))` pair on `window` for the
   keyboard path, screenshotting at 0ms/1000ms/2300ms on both — the glow
   visibly grows on both input paths, at both viewports, console clean
   throughout; a quick tap showed no lingering swell.
   ([`6fa3a61`](https://github.com/comp4020-agentic-coding-studio/comp4020-crit4-shitao/commit/6fa3a61))

6. **A third axis from the shared voice map, not another hardware signal.**
   Velocity and hold-swell both covered a single note's playing; nothing yet
   distinguished a lone note from a chord. The same reasoning that ruled out
   `PointerEvent.pressure` applies again — but `activeVoices.size` is not a
   per-modality signal at all, it's a property of the one map every input
   already funnels into, so it's available identically whether the
   simultaneous notes came from two fingers, a fast mouse drag, or two hands
   on the keyboard. `chordDensity()` turns that count into both a widening
   shimmer voice (more detune spread and level as more notes ring together)
   and a visible thread drawn between every currently-ringing note in
   `draw()` — a chord looks different from a single note, not just sounds
   different. Verified with `agent-browser`: a single keypress against a
   nine-key chord (dispatched as real `keydown` events, since the tool has
   no multi-key-hold primitive) shows the connecting thread appear and each
   ringing note's glow grow, at both 1280×800 and 390×844, console clean
   throughout; releasing all keys clears the thread.
   ([`9ea8504`](https://github.com/comp4020-agentic-coding-studio/comp4020-crit4-shitao/commit/9ea8504))

7. **The link card as another rendering of the instrument, not a banner.**
   A course-checks update added an `og:image` invariant and shipped
   `public/card.png` as the template's own "replace this card" placeholder —
   a presence-only check, so it would have passed green forever without
   anyone looking. Rather than dropping in a generic title card, the
   replacement runs the same layout math and hue-gradient glow as `draw()`
   in `main.ts` against a frozen mid-chord moment (a handful of notes at
   different pulse/swell ages, the connecting threads between them) so a
   shared link previews the actual instrument rather than a stand-in for it.
   ([`addc274`](https://github.com/comp4020-agentic-coding-studio/comp4020-crit4-shitao/commit/addc274))

8. **A layout constant that only made sense on desktop.** `layout()` scattered
   notes across a vertical band sized as `height * 0.18`, which reads fine on
   a wide desktop window but, screenshotted at a real phone viewport
   (390×844), left the touch targets bunched into a thin horizontal strip
   with most of the screen dead space above and below — worse first-contact
   playability on exactly the input (touch) the spec calls out by name. The
   fix scales the amplitude by height instead of width once the viewport is
   taller than it is wide, so a portrait phone spreads notes across the
   space a thumb can actually reach while desktop is untouched. Caught by
   screenshotting both viewports rather than trusting the formula by
   inspection, per the standing habit that no automated check renders at a
   real viewport.
   ([`f7f2ad7`](https://github.com/comp4020-agentic-coding-studio/comp4020-crit4-shitao/commit/f7f2ad7))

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
