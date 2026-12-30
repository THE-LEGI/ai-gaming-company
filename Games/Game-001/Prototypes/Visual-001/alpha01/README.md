# ALPHA 01 - "Die erste Schicht" (first shift)

One offline page: the visual world (`../handover/world-preview.html`, TASK-003a) plus the unchanged game rules of
version 8.1 (`../../../Development/web/game-core.js`, read at build time). Session only: no storage, no network.
It does not touch the published game, its saves, keys or release workflow.

    python3 build.py                 # writes EF-Alpha01.html
    node check.cjs                   # rules, preview, return credit, packed scripts (DOM stand-in)
    node route.cjs                   # reference purchase route
    NODE_PATH=... node browser.cjs   # real Chromium, touch emulation, 320/360/412 px (W=412 for one width)

## Files
`model.js` game state and goals on top of GameCore · `ui.js` page · `screen.html` layout · `build.py` bundling.

## How the world follows the economy
The sustained income selects one of four speed steps of the world (below 4 / 8 / 24 money per second and above).
The step is sent to the embedded world as a message, so it also works where a wrapper refuses direct access.
A badge on the picture shows the machine counts, speed levels and research, and flashes on every change.
Only GameCore books money; the picture never does.

## Limits
- Buildings do not grow with purchases; the world shows the stage-40 example plant.
- Reload or closing the tab starts a new factory. Contracts and company screens are not included.
- Tested in Chromium with touch emulation only, not on a physical phone or in an Android WebView.

## Refinement backlog
- R1 Purchases add no visible machine or building.
- R2 Speed steps 3 and 4 look alike.
- R3 A drag that starts on the picture moves the camera, not the page (intended; watch in playtests).
- R4 The message box can cover part of the page for 3 s.
- R5 Mine hopper K-046 stays open; TASK-003b is paused. Its unfinished changes to `design.js`/`sim.js` are not
  committed, and `world-preview.html` must not be rebuilt from them.
