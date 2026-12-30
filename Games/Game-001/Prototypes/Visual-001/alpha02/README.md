# ALPHA 02 - bulk purchases and a factory that visibly grows

Builds on [Alpha 01](../alpha01/README.md): the same single offline page (visual world plus the unchanged rules of 8.1),
session only, no storage, no network. It does not touch the published game, its saves, keys or release workflow.
`alpha01/` is left as accepted.

    python3 build.py                 # writes EF-Alpha02.html (needs ../handover/world-preview.html)
    node check.cjs                   # rules, bulk purchases against the core, goals, packed page, bridge
    node world.check.cjs             # the extensions stand on free ground (all biomes)
    node route.cjs                   # reference purchase route
    NODE_PATH=... node browser.cjs   # real Chromium, touch emulation, 320/360/412 px (W=412 for one width)

## What is new
- **Quantity** ×1 / ×10 / Max (one button that cycles) for machines and speed levels. ×10 is all or nothing, Max buys
  as many as the money pays for. Price and income preview come from running the real core on a copy of the state;
  the purchase is the same core calls on the real state.
- **Visible growth** (`../tools/handover/world/growth.js`): at 2, 5, 10 and 25 machines one more extension stands beside
  the building (ore bays, auxiliary kilns, goods stacks); every speed level adds an amber lamp (at most 4). A label with
  name and count stands above each building; a purchase shows a ground ring and a rising "+n".
  The extensions are ordinary world objects: lit, with shadow and snow, painted in the depth order of the scene.
- **Feedback and phone use**: message at the bottom (no longer over the picture), row flash, button shows quantity and
  price, the row names the next extension. The counter badge of Alpha 01 is replaced by the labels in the picture.
- **Research step**: any of the three technologies behind the laboratory completes it, so the text no longer names one.

## Page and world
The page sends `{efSpeed, efGrowth:{mine:{count,level}, smelter, depot}}` to the embedded world; the bridge in `build.py`
accepts only small whole numbers from the surrounding page. Without this message the world draws as before.

## Limits
- The extensions are prototype shapes drawn from primitives, not finished art. The buildings themselves do not change.
- No further extensions above 25 machines or 4 speed levels; the label keeps counting.
- Extensions cannot be selected and are not part of the simulation (no vehicle or worker uses them).
- Tested in Chromium with touch emulation only, not on a physical phone or in an Android WebView.
- Reload or closing the tab starts a new factory.

## Refinement backlog
R2, R3 and R5 of Alpha 01 stay open (R1 and R4 are addressed). Added: R6 art pass for the extensions; R7 the zoom buttons
cover the right edge of the picture, including part of the goods stacks and lamps at the warehouse.
