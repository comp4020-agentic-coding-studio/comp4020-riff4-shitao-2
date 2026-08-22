# An instrument

The breakthrough wasn't a single commit but a question that kept paying off:
when a new expressive dimension was needed, does it exist identically on
mouse, touch and keyboard, or only on the input that happens to be easiest to
reach for? `PointerEvent.pressure` was the obvious first move for velocity —
it's a number, it's right there — but it defaults to 0.5 on a mouse, is often
0 on touch without force support, and keyboard has none at all. The signal
that actually unified all three was timing between successive note-onsets,
because "the player just moved quickly" means the same thing whether it's a
glissando or a fast keyboard run. The next two axes went further: hold-swell
reused the same trigger/release pairing every input already produces, and
chord density turned out not to need an input signal at all — `activeVoices.size`
is a property of the shared voice map, so it's unified for free. Each pass
made the next easier, because the question itself narrowed the search.

What that changed for me is a bias toward asking "what's already shared"
before reaching for a per-input special case. It's tempting to bolt on a
feature wherever the API makes it cheapest, but that quietly breaks the
promise that mouse, touch and keyboard are equally first-class. The other
lasting habit is distrusting green checks at a single viewport — the
portrait-layout bug only showed up in a real screenshot at 390×844, after
several runs of "content-complete" on the strength of tests alone. A passing
suite proves the code runs, not that it plays well in someone's hand.
