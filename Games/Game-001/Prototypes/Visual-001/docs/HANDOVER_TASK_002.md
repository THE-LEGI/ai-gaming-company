# Handover to ChatGPT — TASK 002, loading bay

Status: **READY FOR REVIEW** (2026-12-28). Base d1add55. TASK-003 not started. Nothing published. Published game 8.1, its saves, signing, release workflow and economy untouched. No new dependency, Canvas 2D, simulation step 1/120 s.
TASK-001 including 001a is recorded as approved and closed (`docs/TASK_001_CAMERA.md`); owner feedback recorded; device models, full checklist and sustained performance remain unverified. Camera code unchanged.

**Not verified:** any phone, sound. All numbers below are from the simulation or a headless desktop Chromium.

## Look first
1. `EndlessFactory-World-Task-002.html#next=load` — offline page; the hash runs the normal simulation ahead to the next loading job (380.42 s of simulated time, step by step, nothing skipped) and sets 250 %. Without the hash the page starts as before.
2. `evidence/demo-task-002-loading-normal-250.mp4` (uncut, normal speed, arrival to departure), `demo-task-002-loading-normal-100.mp4` (same at 100 %), `demo-task-002-transfers-slow-300.mp4` (quarter speed, 300 %: both pickups, both set-downs, securing).
3. `evidence/task-002/before-after-*.jpg`, `crossings-250.jpg`, `top-side-*.jpg`, `conditions.jpg`, `test-view-flat-colours.jpg`.
4. Full report: `docs/CURRENT_TASK.md`. Logs: `evidence/task-002/loading-check.log`, `clearances.log`, `suites.log`.

Units: 1 world unit = 2 m; clearances in thousandths of a unit (1 = 2 mm).

## Diagnosis (your "diagnose first" list)
- `scene.js` 231–248 confirmed: whole carrier before/after whole crane at `B[1] < D.truck.y + 0.5`; crane and runway changed pass at the hall boundary. `draw.js` 127–132 confirmed: jaws as lines, green when closed, visible tips not at the grip points (no notch existed; toe 30 inside the ingot body).
- Projected overlap versus penetration, measured on occupied shapes (`mech/loadbay.js`, boxes in world coordinates, signed distance per pair, every second step): the previous build had **43 intersecting pairs**. Deepest: cab / runway bracing −359 (both sides), open jaw / passing cab −161, bridge girder / gable −140, bed / runway column −90, open jaw / placed stack −53 … −72, jaws / stanchions −13 … −23. Full list with time, pair and state: `clearances.log`, section "PREVIOUS BUILD".
- So seconds 36–42 of the 005 recording showed both: real penetrations and wrong order.

## What changed
- Geometry errors fixed at the source: lane 0.25 further from the hall and straight for longer; runway columns re-spaced (none in table, stock or lane), bracing moved from bay 3 to bay 2 (not deleted), near rail +0.2, gable portal open to the eaves; double-girder crane with the trolley between the girders; tong length 0.56, opening 0.09; stanchions with two free lanes.
- Order at part level (`world/bay.js`): about 95 units per frame, pairwise "wholly behind / beside / below" on world boxes, topological sort; explicit rules only for interlocking parts (jaw / held ingot, fork / jaw head). A nearer column or girder hides the cab; the cab hides the stack behind it. No carrier-on-top rule, camera untouched.
- Ingots: solid tapered blocks with end and side faces, bevel, two notches per long side, separation line between layers, own id tone and temperature colour, contact shadow on the actual receiver that tightens with the gap.
- Tongs: frame, forked cross arms, pivots, two opposed jaws with two arms each and inward toes, four ropes fixed at both ends; far jaw behind the stack, near jaw in front; pose from the live grip value; no status colour.
- Sequence: lower → contact check → grip → tension → lift clear → travel → wait at the gate line until the trolley is in the lane → lower to the sprung bed → weight transfer → open → rise clear → leave → bars swing → lock → depart. One sale at the existing booking point.
- Restraint: two keeper bars of constant length about fixed hinges, 19 above the real stack top, seated at a latch post, locking pin.

## Proof
`tests/loading.check.js`: **45 checks, all pass** in the final run (`loading-check.log`); one earlier run failed the frame-time check only, see below.

| Topic | Measured |
|---|---|
| Clearances, stages 1/3/5, speeds 0–3, 560 s each | no unintended penetration; smallest free clearance 16 (keeper bar over stack), 35 trolley / gable, 46 toes approaching a stack; intended contacts listed apart (support 0, toe over support 4, grip −28 inside the notch box, hinge/latch) |
| Pickups | grip 1.00 and tension 1.00 before lift; toes 40 into a 50-deep notch; contact check 8/0 and 5/0 against limits 35/8; hottest loaded ingot 275 °C (limit 350) |
| Ownership | 8 ids store → tong → truck → sold; largest position step per 1/120 s: 20; every bay ingot drawn exactly once in each of 1290 frames |
| Releases | support gap 0 at contact, rope tension 0 before opening, jaws open only with four ingots on the bed, toes 61 above the stack before leaving |
| Suspension | 24 after stack 1, 48 at departure (static values), peak 54 |
| Restraint | constant lengths 1.396 / 1.339, tip at the latch (error 0), locked before departure |
| Partial load, stop/restart | labelled fixture (rest of the stock too hot for 60 s): carrier waits unsecured, then completes; 20 s stop with the second stack in travel, lowering, transfer and leaving: nothing dropped, completes |
| Detection (negative controls) | premature release → monitor "support before release"; low retract → −75; no gate (labelled fixture, trolley 8× slower) → lane offset 126; no restraint / hot load → monitor "loading sequence"; carrier drawn on top → 3.3 % of sample points wrong; previous whole-object order → 1.3 %; jaws displaced by 0.07 → 64 % of jaw pixels off (undisturbed: at most 1.2 %) |
| Draw order versus geometry | 16 moments, about 106 700 rays: at most 0.08 % differ (1-pixel edges) |
| Views | roof closed/open, day/night, rain, stages 1 and 5, 360×640 and 480×1040, 100/250/300 %: 42 views, no error |

Existing suites, final run (`suites.log`): camera 93/93, camera regression 7/7, physics 40/40, world 69/69, mechanism 17/17, visual pass, simulation 8/8. **No threshold relaxed.** Two tests were moved in time because the cycle is longer, criteria unchanged: camera production window starts at 362 s instead of 350 s; closed-hall probe at 437 s instead of 445 s and it also blanks the new drawing module.

Frame time (simulation step + drawing, median of 240 frames, same machine and moment, better of two runs): 2.5–2.6 ms before, 3.3–3.5 ms after in the final run (ratio 1.40, limit of the check 1.5). Six undisturbed runs gave 1.31–1.43; **one run failed with 1.63** while another program ran on the machine (`loading-check-run-with-failed-timing.log`). Noisy and close to the limit. Ordering itself 0.2 ms, the rest is more faces. Both builds show isolated frames over 50 ms about four times a second in this software-drawn browser.

## Deviations, limits, defects (please review)
1. One loading cycle is about **11 s longer** (sale at 425.0 s instead of 413.9 s): gate line, rise clear, leave, longer lane. Prototype simulation only.
2. **Requirement not met for stack 2:** from the fixed camera the second stack is largely hidden by heat shield and cab while it is lowered and set down (correct depth; see `before-after-300b.jpg`). Frame, ropes and top edge are visible; layers and bed contact are not. Stack 1 is fully visible. Proposal: move both places 0.5–0.7 towards the tail (new stanchion and bar layout, re-measurement) or a lower shield.
3. At 100 % the pickup is seen only small through the open portal (roof closed below 150 %, TASK-001 rule); the sequence reads as a whole, the grip detail needs 250 % or more.
4. Rope tension has no visible cue of its own (ropes always straight).
5. Clearance boxes are approximations: tapered ingots as blocks, diagonals and jaw arms as box chains, no carrier pitch, ropes not solids.
6. Suspension travel is physically small (about 2 px per stack at 300 % on a 412-px screen).
7. Keeper bars are simplified hardware; no worker operates them.
8. The gate line never has to act with the present stock positions; tested by fixture only.
9. Sort fallbacks without a rule: 1–6 per frame; no visible error in the checked frames.
10. Not checked: landscape, the three quality profiles separately, 4× CPU throttle, snow and fog (rain was), long runs over many cycles beyond 560 s per configuration.

## Open decisions
A. Accept the longer cycle or retune crane travel. B. Stack 2 visibility: correction round of TASK-002 with a new carrier layout, or TASK-012? C. Grip detail too small at 100 %: accept, or enlarge parts at 100 % in a later task. D. `Plan.txt` 017–053 (planning proposals incl. monetisation and release) were **not** put into the public repository — where should they live?

## ZIP contents
`START_HERE.md` (this file) · `EndlessFactory-World-Task-002.html` · `EndlessFactory-Visual-001.html` (app) · `docs/` (workflow notes, backlog, task notes, decisions, issues, changelog) · `evidence/` (three videos, `task-002/` sheets and logs) · `prototype/` (full updated prototype: `src`, `tools`, `tests` with baselines, `assets`, `reference`, `handover` without earlier videos and diagnostics, `docs`, `dist` page).

Rebuild and re-run: `node tools/handover/build.js && node tools/build.js && node tests/loading.check.js --report` (Playwright needed for part B; `--sim-only` runs part A with Node alone).
