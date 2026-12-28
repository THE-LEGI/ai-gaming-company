# Known issues (as of Visual Prototype 003)

## A. Not verified on a real phone
1. No test on a Galaxy A52 5G / A54 5G has been done for any prototype version: picture rate, heat, battery, layout and look
   are unconfirmed.
2. The black frames reported at about 13.0, 19.1, 23.4 and 29.7 s: one cause was found, reproduced and removed (see
   `REPORT_003.md`). Whether it was the cause of those four frames is **likely but not proven**; the recording was not
   available here. If black frames still appear in this version, the cause is a different one (for example the
   browser's graphics layer being discarded) and needs the phone to investigate.

## B. Current pictures (package S3 v2) – temporary, not approved
3. Painted before the templates existed. They do not match the new footprints, connection places or layers
   (`diagnostics/template-vs-current/`).
4. Validator, generic checks (`diagnostics/validation-S3-v2/report.md`): 8 of 42 checks fail.
   * furnace: only 61 % of long near-axis edges are within 1.5° (worst: 239 px at 157.9°, 4.5° off; the roof eave)
   * warehouse back: 76 % (192 px at 20.4°, 6.1° off); warehouse front: 58 % (269 px at 20.0°, 6.6° off: the beam over the opening)
   * stone ground: visible join left-right (step 2.7 times normal)
   * grass: flat (variation 0.7 of 255) and too saturated (189 of 255)
   * wheel: hub 2.0 px off centre; rim radius varies by 6.1 px
5. Mine without shaft, rope passage, winding engine and ore path into the hopper; furnace arch opens into an empty room;
   warehouse interior only 1.85 tiles deep; no masks. (From the audit of Prototype 002, unchanged.)
6. In the prototype the pictures of mine and furnace are still placed by their connection places, 1.09 / 0.71 tiles in x and
   1.05 tiles in y away from the planned plots. The offsets are now computed from the ports instead of hand-set, but they
   remain until template-based pictures arrive (then they are zero by construction).

## C. Prototype scene
7. The mechanically complete chain runs only in the wireframe preview. The painted scene still shows the Prototype 002
   animations: a tub in the portal instead of a cage in a shaft, no tippler, no elevator, no mould chain, a simple crane,
   ingots that are counted into stock at the end of the cooling bed without a visible transfer.
8. Code-drawn belt, rollers, crane, truck, workers, trees, rocks and smoke are visibly simpler than the painted buildings.
9. No snow on painted roofs; night windows are glow dots (masks missing).
10. The projection's height scale changed from 22 to 24.495 design pixels per tile so that it matches a true camera. The
    code-drawn buildings are therefore 11 % taller than in Prototype 002. Not reviewed by the owner.
11. Owner's rating of the look: 50 of 100. Nothing in this prototype was meant to raise it; it prepares the next assets.

## D. Templates and tools
12. The templates are a mechanical proposal by Claude and have not been reviewed by ChatGPT or the owner. Stages differ only
    in heights; richer per-stage volumes are left to the art.
13. The validator checks connection places against the delivered `*_ports.json`, which is a declaration by the painter. It
    cannot find a port in a picture by itself. The overlay picture is the visual check.
14. The edge check needs OpenCV; without it it reports SKIPPED. It judges straight edges of 60 px and longer only.
15. Checks for "compatibility with neighbouring stages" and "animation clearance while moving" are covered only through the
    fixed ports, the envelope and the keep-open zones; a frame-by-frame clearance test needs real pictures.
16. Props (trees, rocks, lamps, fences), sky, water and worker paths have no templates yet.

## E. Performance
17. All numbers are from a desktop browser without a graphics card. See `PERFORMANCE_BUDGET.md`.
18. HIGH profile with pictures: 42.9 pictures per second against 54.4 code-drawn on that desktop setup; not understood in detail
    (fill rate of the software rasteriser is the suspect, unverified).
19. Cropping of layers and lazy loading of masks are planned, not implemented.
