# ALPHA 07 - wide country, two framings, exploration in full screen

Builds on [Alpha 06](../alpha06/README.md), which is left as accepted and can still be built to the same bytes. Same rules (`game-core.js`
of 8.1, read from `Development/web`), same save names and format, so an Alpha 06 game simply goes on. Published game, its saves, keys and
release workflow are not touched.

    python3 build.py                          # builds the world page from tools/handover/ and writes EF-Alpha07.html
    node land.check.cjs                       # plan of the country: proportions, connections, landmarks, planted faults
    node income.check.cjs; node preview.check.cjs; node company.check.cjs; node contracts.check.cjs; node max.check.cjs; node check.cjs; node ui.check.cjs; node --test store.check.cjs
    NODE_PATH=... node explore.browser.cjs    # real Chromium with touch: framings, exploring, edges, way back, saves (W=360x640 for one size)
    NODE_PATH=... node land.browser.cjs       # vehicles, order of depth, light, simulation out of sight, tiles, slow phone, road, memory (PART=vehicles|depth|light|simulation|tiles|slow|road|memory)
    NODE_PATH=... node river.browser.cjs      # river behind the trees, shadows across tiles, signaller behind the carrier (PART=river|shadows|signaller)
    NODE_PATH=... node design.browser.cjs; node company.browser.cjs; node contracts.browser.cjs; node browser.cjs; node gameplay.cjs
    NODE_PATH=... node measure.cjs            # drawing times and memory in the test browser (not a phone)
    NODE_PATH=... node pictures.cjs <folder>  # the pictures a to i in evidence/

## The country
`tools/handover/world/land.js` is the plan (no drawing), `landview.js` draws it, `landart/` holds the drawn objects. The living sources
ask for it with the option `land`; without it the site of Alpha 06 comes out unchanged, and so does `handover/world-preview.html`.

Size: the reference is what a 412 x 915 phone shows of the works at 100 %, 1128 x 2505 design pixels (18.8 tiles). The country is
120 % + 100 % + 120 % of that wide (3835 pixels, 340 %) and as high as before. It is the same on every screen; only the camera differs.
One continuous ground, one river, one road: nothing is stretched, mirrored or repeated.

Left: lake with jetty, rowing boat and a fisher, brook with footbridge, cabin with camp fire, lookout tower, clearing with deer.
Centre: the works, the road, the river. Right: road bridge, village with church, farm, sheep, windmill, fields.
A van drives between the village and the main road and gives way at the junction. The carriers come from the western edge and leave over the
eastern one; the part outside the simulation is only drawn, the simulation does not know about it.

## Normal mode
Two framings of the works, chosen in Einstellungen > Bildausschnitt der Fabrik (only in this test version, stored as `ef-alpha-frame`,
not in the save): A medium, B about 17 % wider. The camera can be moved a little around the works and zoomed as before. The buildings
themselves are not enlarged.

## Exploring
The full-screen button hides everything of the page except the button to leave. One finger moves the picture (it glides on a little, not with
reduced motion), two fingers zoom, a double tap opens a building, + and - are buttons. The factory button brings the camera back to the works and
is hidden while they are in view. Leaving (button or Escape) restores the camera of the normal mode exactly. The camera cannot leave the
painted country. Production, income, contracts and saving go on; nothing can be bought there. An open building stays open on the way in and out and when the phone
is turned. The back gesture of Android leaves the exploration like the Escape key (browser function CloseWatcher, not yet tried on a phone).
Held sideways, the normal picture is only a flat strip; it shows less of the height of the works, never bare ground beside the country.

## Income
The large figure is the lasting income of the production. Only when the income of the moment differs, a second line says so: "jetzt ...
(Vorrat)" while selling stock brings more, "jetzt ... (Auftrag)" while a contract makes it less. The line of the open contract names only
what the reservation costs at this moment. A tap on the income explains the parts.
Purchase cards and messages speak of the lasting income. All values come from GameCore; the economy is unchanged.

## Drawing
The still parts are kept as tiles around the visible area and thrown away when they are out of sight; a small copy of the whole country always
exists, so no place is ever empty while a sharp tile is being painted. Moving things are drawn only in sight. The simulation does not depend on the
camera. Changing light paints the new tiles beside the old ones and swaps them in one step.


Measured on a desktop computer in the headless test browser with software drawing (`measure.cjs`, 2 canvas pixels per CSS pixel; the full
table is in `evidence/test-results.txt`), median per picture: normal view 412 x 430 by day 7.2 ms in Alpha 06, 8.2 ms (A) and 6.5 ms (B) now; full
screen 412 x 915 at the works 8.8 ms in Alpha 06, 10.0 ms now, 11.9 ms while moving over the country. Single pictures in which
new tiles are painted take up to 0.2 s. Kept pictures: 16 MB in the normal view, up to 37 MB while moving, at most 60 MB in the tests (limit 64 MB).

## Limits
- All tests and measurements come from a desktop computer with a headless browser. Nothing here has been measured on a Galaxy A52 or A54, or on
  any other phone; the back gesture and the smoothness of moving have to be tried by the owner.
- The date in the picture is fixed (21 June); only the hour is real. Weather and snow are not shown in the game (Alpha 10).
- The furnace has no interior yet, so only mine and warehouse open (Alpha 09).
- The discoveries can only be looked at: no rewards, nothing about them is stored.
- Known issues of this step: K-066 to K-074 in `docs/KNOWN_ISSUES.md`.
