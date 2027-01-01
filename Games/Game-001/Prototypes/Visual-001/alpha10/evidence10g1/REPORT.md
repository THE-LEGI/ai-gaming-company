# Alpha 10G.1: integration corrections and overnight audit

1. **Task / status:** ALPHA 10G.1 with the extended overnight assignment. Delivered for review.
2. **Repository / branch:** THE-LEGI/ai-gaming-company, `integration/alpha10g-playable`.
3. **Baseline:** `c8d4a46`.
4. **Final commit:** the branch head that adds the regression result (`regression.md`).
5. **Corrections (IMPLEMENTED):**
   - Well depth follows the generator's classes (the game compared numbers with the word "deep").
   - Wells get a checked place of their own; the picture no longer shifts them. The parcel and its water are unchanged.
   - Levelling and excavation are told apart; a pit on uneven ground shows first the one, then the other.
   - The locked steelworks is dark at night with dim lamps outside.
   - New buildings look at twelve places per plot (before: one), stay out of the quarry ground and stand on a levelled pad.
   - A new game draws the ground once instead of twice.
   - The report of 10G named the wrong repository; corrected.
6. **Modified:** `alpha10/` (game.js, world10.js, wellspot.js new, bridge.js, build.py, tests), `tools/handover/world` (scene, shell,
   mine3d: locked works; land.js, procgen/core.js: two exact shortcuts), `docs/`, `dev/`. Published game, saves, signing and
   workflows untouched. `main` unchanged.
7. **Evidence:** a-m `.jpg` and `play.webm` here (desktop Chromium, not a phone).
8. **Tests:** full regression 101 of 102, one FAILED (`progress.ui.browser` on the Alpha 09 page, K-132, also on the baseline);
   see `regression.md`. New suites: `alpha10:ground.check` (water classes and wells over 30 dry countries),
   `alpha10:logic.browser` (ten countries at three ages: buildings, water, roads, slopes, quarry ground, further placements, van
   way, screenshots on request), `alpha10:journey.check` (whole games, Normal and Cozy, four kinds of start, saving, 8 h away,
   exploits, empty till). Measurements (not suites): `tests/pace.cjs`, `tests/perf.cjs`.
   Saves made by 10G (`c8d4a46`) were loaded with the new code in five countries at three ages: same buildings, same places, same
   economy; only wells move to their checked place.
9. **Older page suites run against the 10G page** (during this assignment, before the later placement and speed changes):
   furnace, hall, depot, panning PASS; `lod` works/time/light/fail PASS; `progress` trace/pace/mechanic/still/signs PASS.
   FAILED: comparisons against 08C pictures (`inside` closed, wet; `lod` same), `lod` land (one control), `progress` halves
   and light, and the old land menu suite, which does not fit 10G. See K-128 and K-130.
10. **Performance** (medians of 5, desktop, `tests/perf.cjs`):

    | | before | after |
    |---|---|---|
    | new game ready | 5.53 s | 5.02 s |
    | new game, processor in the first 12 s | 8.5 s | 7.6 s |
    | new game, longest freeze | 3.65 s | 3.26 s |
    | game two hours old, ready | 3.23 s | 2.63 s |
    | game two hours old, processor | 6.5 s | 6.1 s |

    The generated countries are byte for byte the same (10 countries compared). Memory stays at about 26 MB over 6.5 hours of
    game time (script heap), page elements constant, save 17 KB. Frames: median 16 ms, 95th 17 ms; ground tiles 61 MB.
11. **Gameplay findings (no economy change made):**
    - All four starts reach the first steel: 24 to 29 min with 10 s looks; with an empty till and looks every 4 min 34 to 47 min.
    - Cozy is 1 to 3 min slower than Normal (it builds more homes: 26 to 30 people against 20).
    - Food is plentiful: 40 to 120 portions for 20 to 30 people at the end.
    - K-129: a trade rule is off in the joined game (about 2 min slower on median, up to 6.5 min in dry countries).
    - No duplication, negative stock or deadlock found in the cases of `journey.check`.
12. **Visual check** 320x568, 360x640, 360x740, 412x915: nothing leaves the screen, no small or overlapping controls (apart from
    lists scrolling under the bar). At 320x568 the picture is only 162 points high once the factory cards show.
13. **Remaining defects by severity:**
    1. K-131: 3.3 s freeze at the start of a new game (longer on a phone).
    2. K-127: generator places too close (38 pairs in 91 countries).
    3. K-129: trade rule off in the joined game.
    4. K-121: stand-in drawings. K-125: camera and night as text patches in `build.py`.
    5. K-132: one unstable Alpha 09 check. K-130: old comparisons not usable for 10G. K-128, K-122: cosmetic.
    UNVERIFIED: any real phone; the `lod` parts art, switch, place, ui against 10G.
14. **Recommendation:** use 10G.1 as the base for further integration. Before a phone release of it: a phone test (K-126,
    K-131). Next integration step: residents, see `../../docs/INTEGRATION_11.md`. Merging into `main` needs the owner's approval.
15. **Decisions needed:** (a) switch the trade rule on in the joined game (K-129)? (b) should birthdays and seasons follow the
    world clock of 185 minutes, or the phone's clock (needed before residents)? (c) fix K-127 in the generator before exploration.
