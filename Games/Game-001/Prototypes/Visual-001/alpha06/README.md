# ALPHA 06 - new interface, day and night, purchase preview

Builds on [Alpha 05](../alpha05/README.md), which is left as approved. Same rules (`game-core.js` of 8.1, read from
`Development/web`), same world file, same save names and format, so an Alpha 05 game simply goes on. Published game, its saves,
keys and release workflow are not touched.

    python3 build.py                          # writes EF-Alpha06.html (needs ../handover/world-preview.html)
    node preview.check.cjs                    # machine columns against GameCore, colour contrast, light, sections (DOM stand-in)
    node company.check.cjs; node contracts.check.cjs; node max.check.cjs; node check.cjs; node ui.check.cjs; node --test store.check.cjs
    NODE_PATH=... node design.browser.cjs     # real Chromium: layout at four sizes, both themes, full screen (W=360x640 for one size)
    NODE_PATH=... node company.browser.cjs; node contracts.browser.cjs; node browser.cjs; node gameplay.cjs

Files: `screen.html` (structure), `style.css` (design tokens and all styles), `icons.js` (own drawings in code), `ui.js`,
`model.js`, `store.js`, and for the factory picture `bridge.js` and `world.css`, which `build.py` puts into the world page.
`page.cjs` holds the layout rules of the browser tests.

## Factory screen
Top line: ore, steel, money, income, settings. Below it, only while a contract runs, where its goods are and what the
reservation costs. Then the picture, the goal with its bar, the choice Kaufen / Tempo and ×1 / ×10 / Max, three equal
columns, navigation. The page does not scroll; only the other sections do.

A column shows icon, name, count (or speed), production now and after the purchase, change of the steady income, and on the
button quantity and price. Everything is read from a copy of the game on which GameCore really made the purchase (`plan` in
`model.js`). "+0 Geld/s" is correct where another machine kind is the bottleneck, which is marked "Engpass". The button books
exactly what it shows or nothing (Alpha 03). With Max and too little money the column shows the next single purchase.
Rounding: both production values share one unit and keep two or three true digits, and values that differ look different; a
shortened price (from 1 Mrd.) is rounded up, the full one is in the text for screen readers.

Buttons: gold = possible now, bronze = money is missing (a tap says how much), dashed = locked, dark with gold edge = selected.
The goal bar shows the met conditions plus the progress of the open one. Tapping the goal line shows its explanation, on
screens from 700 px height it is always visible. For 0.6 s after a dialog, a stage message or the full screen was closed the
page takes no tap (double tap).

## Day and night
All colours are tokens at the top of `style.css`; the night block changes these values and nothing else. In "Auto" the picture
uses the real hour at the factory (Europe/Berlin) and reports its daylight; below 0.45 the interface turns to night, above 0.55
to day. Settings > Licht holds Auto / Tag / Nacht for review; Tag sets the picture to 11:00, Nacht to 22:12. The choice is stored as
`ef-alpha-theme`, not in the save. Colours fade in 0.8 s, with reduced motion they change at once.
At night the picture is brightened and warmed with a CSS filter so that the plant stays readable.

## Removed from the picture
The small furnaces, ore bays, crates and speed lamps of Alpha 02. `build.py` patches the world text while packing;
`world-preview.html` and `growth.js` are unchanged and `ui.extensions = true` would show them again. Name, count and ring over
a building now appear only for a moment after a purchase.

## Limits
- The date in the picture stays 21 June with its seeded weather; only the hour is real. The picture stays covered until it
  has the right light.
- Behind other sections the picture rests and goes on where it was.
- On low windows (below about 510 px, 550 px with a contract, for example a phone held sideways) the page scrolls.
- At night some lamps behind a roof show their glow as a soft disc on the roof (drawing of the world page, unchanged).
- The limits of Alpha 05 stay (one browser, device clock); two windows at the same time: K-065.
- Tested in Chromium with touch emulation, not on a physical phone.
