# Alpha 10G: final report (for joint review)

1. **Task / status:** ALPHA 10G, first complete playable integration. Delivered for review.
2. **Repository / branch:** THE-LEGI/ai-gaming-company, `integration/alpha10g-playable` (corrected in 10G.1).
3. **Baseline:** `837b3ef49357267ea1bff102d799999849a36f2d`; merged `469441d` (10E.4) and `e237fe3` (10F.2). No 11A.
4. **Final commit:** the branch head that adds this file.
5. **Implemented:** `alpha10/EF-Alpha10G.html`, one offline page: expanded world with real parcels, deposits, ownership and placement;
   complete economy with one clock, one treasury, one inventory, one versioned save; safe move of Alpha 09A saves; early industry and
   environment assets driven by the economy; new start up to first steel; Normal and Cozy; camera 70 % (85 % on narrow phones), 40 to 300 %;
   night, mature nature, taller doors, April start.
6. **Modified:** `alpha10/` (new), `docs/KNOWN_ISSUES.md`, `dev/` (test map, tasks, checkpoint, project state), plus the two merges.
7. **Evidence:** `alpha10/evidence10g/` a-l `.jpg`, `play.webm`, `regression.md`; private owner preview updated.
8. **Tests:** full regression 99 run, 0 failed, 0 not run (`regression.md`). The joined page itself is covered by `alpha10:game.check`,
   `save.browser`, `play.browser` (forest and quarry start) and `world.browser`. Older furnace, hall, inside, panning and LOD suites
   run against the Alpha 09 page, not the joined page. Measurements: `../README.md`.
9. **Defects found and fixed while integrating:** a building set onto the timber house; a well drawn under the farm; doors lower than
   people; short phones without room for the village panel.
10. **Limitations:** stand-in drawings (`../README.md`), K-120 to K-126 (`../../docs/KNOWN_ISSUES.md`). UNVERIFIED on screen in the joined
    page: finished wells, deep well, irrigated forest, levelling and excavation pictures, tower, people's depth order away from the works,
    that no vehicle crosses water, walls or ramps. No real phone test. No full fog, expeditions or seasons (not assigned).
11. **Independent decisions:** April start; own save keys `ef-alpha10-*`; older saves start with the works open; camera, night, nature and
    doors as checked patches in `build.py` (shared sources unchanged); a covered well is drawn beside its ground; test step shared in `page.cjs`.
12. **Deviations:** none from the scope limits (no main merge, PR, release, production change, new dependency or cost).
13. **Integration:** build and test commands in `../README.md`; merging into main needs the owner's approval.
14. **Questions:** are the stand-ins acceptable for this stage? Should the locked works be dark at night (K-120)?
15. **Next step:** owner plays the preview on the phone; ChatGPT reviews the branch.
