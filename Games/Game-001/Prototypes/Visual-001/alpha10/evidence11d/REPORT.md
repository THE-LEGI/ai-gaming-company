# ALPHA 11D: resident integration and world clock

1. **Task / status:** ALPHA 11D. Implemented; delivered for review.
2. **Repository / branch:** THE-LEGI/ai-gaming-company, `integration/alpha11d-residents`.
3. **Baseline:** `2810227`; merged resident identity `537b13c` (no conflicts, `tools/identity/` and its task files only).
4. **Final commit:** the branch head that adds `regression.md` and the screenshots.
5. **Implemented:**
   - Persistent residents, households, relationships, names and memories (`tools/identity`, unchanged), fed by the village's households.
   - Village panel: date and next birthday, household list, members, one person (birthday, character, interests, craft, wish, family,
     friends, memories); a tapped house opens its household. German.
   - Save: `g10.identity` and `g10.clock` inside the existing save. A 10G save gets both on first load; its economy stays byte-identical
     (`residents.check`). A damaged or newer resident part is kept as it is and reported in the panel.
   - World clock `alpha10/clock.js` (GD-016: 185 real minutes a day, 7.5 days a season, 30 a year, spring first). Calendar, birthdays
     and automatic daylight follow it; light chosen by hand stays. Aging and death are off.
   - K-131: a new country is worked out in a background worker; without a worker the page works as before.
   - K-132: the comparison stops the simulation; limit 45 unchanged.
6. **Modified:** `alpha10/` (clock.js new; game, ui, village, bridge, world10, build.py, screen.html, style.css, tests),
   `tools/identity/` (merge only), `alpha09/progress.ui.browser.cjs`, `docs/KNOWN_ISSUES.md`, `dev/`. Nothing under the generator,
   trade or economy modules (K-127, K-129 untouched). Published game 8.1, signing, production saves, workflows, `main` unchanged.
7. **Screenshots:** `a.jpg` to `c.jpg` here (desktop Chromium, not a phone).
8. **Tests and measurements:**
   - New: `alpha10:clock.check`, `residents.check`, `people.browser` (360x640, 412x915), `daylight.browser`, `start.browser`;
     registered in `dev/test-map.json` with `identity:check` and `identity:preview`. Framework test 28/28.
   - Full regression: 108 run, 107 passed, 1 failed (`save.browser`, fixed; then all 13 page suites passed). See `regression.md`.
   - Time away: 3 days away = 23 game days of calendar; the economy counts its own limit of 2 h. Save 27 kB (limit 200 kB).
   - Start (`tests/perf.cjs`, desktop, medians of 5, 10G.1 → 11D): new game ready 7.3 → 8.8 s, longest standstill 4.8 → 0.8 s,
     processor 9.8 → 5.3 s; saved game ready 4.3 → 4.9 s, longest 1.0 → 0.7 s, processor 8.2 → 7.9 s.
   - K-132: largest difference 5 to 8 in five runs (before: 46 to 49); a deliberately changed look gives 236 and fails.
9. **Defects found and fixed:** loading text went before the village was ready; the ground was drawn several times at a new game;
   a saved game asked for places before the picture existed; the picture started in March and at dusk after the clock change;
   the locked steelworks did not stay stopped (also in 10G.1, nothing visible); household titles with three names read badly.
10. **Limitations:** K-133 to K-139 (`docs/KNOWN_ISSUES.md`); no phone test. A new game is ready later than before (K-131).
11. **Independent decisions:**
    - A migrated game's world is as old as the time played (economy time), not older.
    - Calendar and daylight run on real time (GD-016); `docs/INTEGRATION_11.md` had proposed economy time for ages, which stops at the
      offline limit. The phone clock set back holds the calendar; set forward moves it for good.
    - The picture's year begins on 1 April, a new world at 10 o'clock (the view accepted in 10G.1).
    - Nothing is drawn behind the loading text.
12. **Deviations:** none from the assignment. Expeditions and fog not integrated.
13. **Integration:** merge this branch; `python3 alpha10/build.py` builds `alpha10/EF-Alpha10G.html` (name kept).
14. **Questions:** is the longer wait at a new game acceptable for no freezing, or should the worker start before the first picture?
    Job assignment for residents in a later step?
15. **Next step:** review; phone test by the owner; then the expedition and fog integration as its own assignment.
