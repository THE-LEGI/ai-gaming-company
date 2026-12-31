# Known issues

1. **Never seen on a real phone.** All times come from a desktop without a graphics card.
2. **Longer frames just after zooming out** (PERFORMANCE.md). If a phone shows it: `fade` in `profiles.js` down to 100 ms, or LOW.
3. **After a slow zoom in the last sharpness comes later**, after 21–25 instead of 5 frames. Until then the picture is slightly enlarged.
4. While zooming out, small plants are shown reduced from the finer picture and change softly afterwards; in the alpine forest single points still flicker a little (up to 64 pixels, before 191).
5. **At rest the picture is nearly the same as before** (at most 0.21 % of the pixels differ clearly). The regional art already had two steps of detail; new is that they come softly and by the size of each object. New, finer drawings for very near views were not made.
6. The works, machines, vehicles, people and animals draw themselves in full at every size, as before. Their profiles exist but nobody asks them yet.
7. AUTO can only follow part of its steps from outside (INTEGRATION.md) and showed no gain in time here.
8. No saving by moving distant things less often: nothing to save while everything is painted anew each frame.
9. Arid at 170 %: 6 pixels differ by a trace from Alpha 08D.1 even with detail by size switched off. Accepted, see README.md.
10. Not run together with Alpha 08C or the looks of the buildings of Alpha 08A.
11. The adapter replaces the iterator of `view.things` and `site.regional.cover` by a getter, only on the objects of this page. Made for a preview; build it in properly later.
12. The recordings count only the time a frame needs to work out and run at 30 pictures per second; they show the change of the picture, not the smoothness on a device.

For later: finer drawings for tier 4, cached pictures of animals and distant machines (then `clock` saves time), profiles for vehicles and people.
