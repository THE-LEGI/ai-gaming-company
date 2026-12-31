# Known issues

1. **Never seen on a real phone.** All times come from a desktop without a graphics card. This is the one thing that has to happen before EFLOD becomes the normal setting.
2. **The goal of 8 to 12 frames is reached for the point of attention (7 to 12), not for the whole picture (13 to 20)**. What is left is the painting of the tiles itself, 50 to 130 ms of work per view, the same in the original. Shorter only with fewer or simpler things per tile, or with painting outside the main thread; both are changes to the renderer.
3. **Longer frames while the last sharpness arrives:** p95 is above that of the original, because more is painted per frame.
4. In LOW more pixels jump than in 09B (530 to 614 against 34 to 138; original 5,400 to 12,200), because the change there is shortest; for that LOW is sharp in about half the time of 09B.
5. **More memory than the original:** the sizes that are blended must exist at the same time. Numbers in PERFORMANCE.md.
6. Work for sizes that are never shown (painting ahead, then turning round) is up to about 130 ms over a slow zoom out in the arid country, mostly 0 to 40 ms. It only uses time that is left.
7. At rest the picture is nearly the same as before (at most 0.21 % of the pixels differ clearly). New, finer drawings for very near views were not made.
8. The works, machines, vehicles, people and animals draw themselves in full at every size, as before. Their profiles exist but nobody asks them yet.
9. AUTO showed no gain in time here, was not touched and stays off.
10. Not caused here: the picture of the original depends on what was painted before. Reused canvases keep the settings of their last lines, so the same place differs from itself by 205 to 689 pixels (alpine) after different journeys. In snow it comes out in two versions from one start to the next (59 and 31 times of 90); 09B.1 shows the same two (83 and 7). So the check "still the same picture: schnee" of `tests/check.cjs` fails now and then with exactly 389 pixels; the limit was left as it is. Resetting them would be a change to `landview.js` and to its picture.
11. Arid at 170 %: 6 pixels differ by a trace from Alpha 08D.1 even with detail by size switched off. Accepted in 09B.
12. The adapter replaces the iterator of `view.things` and `site.regional.cover` by a getter, only on the objects of this page, and takes both back. Made for a preview; build it in properly later.
13. The recordings count only the time a frame needs to work out and run at 30 pictures per second; they show the change of the picture, not the smoothness on a device.
