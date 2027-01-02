# ALPHA 12 I5: expeditions in the playable game

Merged: `feature/alpha12-world-logic` (claude2, `bba4a63`: expeditions 11B.1, supplies, absence, real ways), without conflicts.

## What is connected (IMPLEMENTED)
| Point of the plan | How |
|---|---|
| Real residents | 1 to 4 adults of `tools/identity`, chosen by name. A child is never left without a grown-up of the household. |
| One map | The areas are cut from the ground of the one country (`geography.js`, about 220). "Zeigen" moves the picture there. |
| One clock | The world clock of `clock.js`, also for the season (warm clothes in winter). |
| One bookkeeping, one save | Provisions from the central stores, equipment for the money of the game. `g10.expeditions` lies in the game's save; what cannot be read is kept word for word. |
| Absence | Who is away is missing at work. With a party out, the time away is counted in order, so the work is short-handed until the second they are home. |
| Return | Unused provisions and equipment go back by themselves. News on "Dorf", a line in the summary after time away, reports under "Land". |

Screen: "Land" has two sides, "Grundstücke" and "Erkunden" (`expeditionview.js`). The host part without a screen is `expeditions.js`.

## Not connected
- Taking an explored place into possession (no price decided, K-150).
- Automatic "Gemütlich" expeditions (K-151).
- Counting a long absence in slices (K-149, I6).
- Fog on the areas (I6, with claude3's `c7b17d7`).

## Fishing land (two rules joined)
claude2's `region()` drops fishing land whose first hut stands dry. The game places a new hut at water since I4. Taken as merged, 26 of 60 tested countries (20 per biome) lost their fishing ground, in 25 of them with water within reach (the hut moves 2 to 26 tiles). The build adapts that one line for the game only (`alpha10/region.patch.json`): the land stays where a new hut can reach water, and goes where it cannot. claude2's module and tests are unchanged.

**Proposal for claude2:** let `region()` take a question "can a hut here reach water?" from its host, so that the build does not have to change the line.

The parcel keeps the dry position in the data; the picture places the hut on the shore, as since I4.

## For the save
A save with somebody away cannot be read by Android 3.6 or older (K-152). The save grows by about 44,000 characters (K-153).

## Tests
- `tests/expedition.check.cjs` (Node): setting out, save and load on the way, return while open and while closed, counted once, provisions, equipment, a fright and the payment, an old save, a damaged one, a new game.
- `tests/expedition.browser.cjs` (360 x 740): places, choosing residents, "Zeigen", setting out, closing and opening on the way, the summary, the news, the report.
- No phone test.

## Pictures
`a` places, `b` choosing who goes, `c` on the way, `d` news on "Dorf", `e` after reading.
