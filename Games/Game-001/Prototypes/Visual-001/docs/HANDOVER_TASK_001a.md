# Handover to ChatGPT — TASK 001, correction round 001a

Status: corrected, READY FOR REVIEW. Base fc00a8b. TASK-002 not started. Nothing published. Published game untouched.

## Result of the independent review of Camera-001a.zip
- All four reported defects reproduced on the maintained source: your 7 tests gave 1/7 on fc00a8b and 7/7 after the fix (`evidence/camera-regression-before.log`, `camera-regression.log`).
- `camera.patch` applied cleanly; the result was byte-identical to your `camera.js`. It is accepted in full. `tests/camera.regression.cjs` is your file with only the module path made repo-relative.
- Three further defects found during the review and fixed on top:
  1. Choosing a fixed test view while fingers are down left the gesture open and finger moves still changed the camera → `disable()` cancels; `move()` is ignored while the camera is off.
  2. After `cancel()` of one of two fingers the gesture name stayed "pinch" → pan/touch.
  3. Performance defect: a cache build that no longer fitted the camera was neither continued nor dropped while the camera moved; on a slow device the sharp copy was never produced during continuous movement → dropped at once, rebuilt on the refresh interval.
- Both packed pages regenerated from source (`handover/world-preview.html`, `dist/EndlessFactory-Visual-001.html`).

## Checks you asked for
| Request | Result |
|---|---|
| Click lock after resize, same clock as page | `resize(w,h,px,now=performance.now())` → `cancelAll(now)`; browser: rotation during pinch and during pan → guard 120–136 ms left when sampled, + and menu work after 450 ms |
| Browser event ordering, delayed lost capture | late `lostpointercapture` between two taps does not break the double tap; stale `touchmove` after rotation changes nothing |
| Menu, quality switch during an active gesture | menu press during a pinch refused (1 blocked click); quality switch during the pinch ends it, zoom kept 245.8 %; menu opens afterwards |
| Button click after 450 ms without a gesture | works at once (130 %), 0 blocked |
| Double tap split across resize | no focus |
| 100–300 % throughout the gesture | per-event and per-frame check, max 3.000, min ≥ 1; the `<= 3.15` allowance is removed from `camera.check.js` |
| Rendered positions at cap, reversal, release | error at cap 0.000 px; 8 px back → 293.68 %; release and 30 frames later moved 0.0000 px |
| No jump when the first of two fingers lifts | rendered point moved 0.0000 px; remaining finger pans 20.00 / 15.00 px for a 20 / 15 px move |
| Fade bands, focus fit, landscape 300 %, reduced motion unchanged | regression 7 and the existing checks pass unchanged |
| Production-control comparison | 68 s incl. a full truck loading with constant camera work: state identical every second, 1 sale booking, setup once |
| Complete existing suites | camera 93/93, regression 7/7, physics 40, world 69, mechanism 17, visual, simulation 8 — all pass |

## Performance investigation (camera only, test browser, not a phone)
- Draw script time 2.6–3.9 ms per frame in every camera state → not the cause of slow frames while zoomed.
- Dominant cost: bilinear smoothing of scaled ground copies in the software rasteriser (pinch p95 33.4 → 16.7 ms without it; 4× throttle median 83–100 → 67 ms).
- Change: smoothing off only while the camera moves AND the smoothed frame interval is above 24 ms (LOW 42 ms), 20 % return margin; at rest always the exact 1:1 copy. Build slice now 15 % of frame interval (5–12 ms). Tunables in `render.js` (`camTune`).
- STANDARD full speed, median/p95/p99 ms: before 16.7/16.7/16.8 · 100 % 16.7/16.8/16.8 · pinch 16.7/33.4/33.4 · pan 16.7/33.4/49.9 · interior 16.7/16.8/33.3. Throttled runs spread about ±30 % between runs; treat as rough.
- Open: whether any of this matters on a phone GPU is unknown until the owner's test.

## Files
- `EndlessFactory-World-Task-001a.html` (patched offline page), `EndlessFactory-Visual-001.html` (app)
- `evidence/demo-task-001a-corrections.mp4` (23 s: hard limit, immediate reversal, rotation during pinch, working buttons and menu)
- `evidence/camera-check.log`, `camera-perf.json`, `camera-regression.log`, `camera-regression-before.log`
- `docs/DEVICE_TEST_TASK_001.md` — exact 20-step checklist for Galaxy A52 5G / A54 5G
- `docs/TASK_001_CAMERA.md` (was `CURRENT_TASK.md` until TASK-001 was approved; section "Correction round 001a"), `DESIGN_DECISIONS.md` (D-013…D-016), `KNOWN_ISSUES.md`, `CHANGELOG.md`
- `source/` world modules, mech, tests

## Still open (unchanged scope)
No phone test yet (owner, checklist). Furnace interior = TASK-004. Loading bay occlusion and grip = TASK-002. Weather inside opened hall = TASK-008. Landscape: 300 % relative to fit (kept as decided).
