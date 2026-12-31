# Population, settlements, food and land (Alpha 10D)

A village on top of the resource economy of Alpha 10B.1: people live in houses, work, eat, are more or less content, and new ones arrive. Land is opened up plot by plot. It is a simulation with a playable German preview. It is not part of the game yet, and no save of the game is read or written.

**Every number is experimental** ([BALANCING.md](BALANCING.md)).

| Look at | For |
|---|---|
| `preview/EF-Settlements-Preview.html` | playing it: one file, offline, German. "Dorf", "Karte", "Bauen", "Mehr" (play style, size of the village, save, test controls) |
| `screenshots/` | the preview at 320x568, 360x740 and 412x915, taken by the test |
| [API.md](API.md) | population, work, food, land: commands, views, events |
| [INTEGRATION.md](INTEGRATION.md) | GameCore, landscape of 08C, several settlements and regions, "Meine Welt" |
| [SAVE_FORMAT.md](SAVE_FORMAT.md) | what is saved, older saves, interrupted writes |
| [KNOWN_ISSUES.md](KNOWN_ISSUES.md) | what is missing or simplified, open decisions |

## One economy, not two
The settlements are an **extension** of `tools/economy`. They live in the same state (`ext.settlements`), run in the same second, pay from the same purse and book food in the same double-entry books as wood and steel. Houses and farms are ordinary building projects with ordinary deliveries. Without the extension the economy is exactly Alpha 10B.1 (`make({ settlement: false })`, tested second by second).

| File in `src/` | Task |
|---|---|
| `content.js` | data only: food, recipes, farms, houses, land needs, workers, all numbers about people |
| `land.js` | the seven plots, links between them, requirements |
| `people.js` | households, homes, work, meals, satisfaction, newcomers |
| `auto.js` | the assistant of the play style "Gemütlich" |
| `settlements.js` | the extension: hooks, commands, taking over older games, checks, view |
| `advice.js` | what helps most right now (one order of priorities), used by the view and the text |
| `text.js` | German sentences and the one hint of the moment |

## Tests
`node tests/all.cjs` (about 3 minutes with 4 processors). Reports in `tests/reports/`.

| Test | What it shows |
|---|---|
| `corrections` | the four corrections of 10D.1 (steel milestone, access, recommendations, wording), with before/after |
| `village` | people, homes, work, food, shortage, land, assistant, dead ends, time steps, comparison with 10B.1, GameCore |
| `saves` | saving in every second, saves written by 10B.1 itself, 17 forged saves, country, the common save, Alpha 08 in between |
| `browser` | the common save in a real browser: full storage, refused storage, half a write, damage, two tabs, Alpha 08, 10B.1 |
| `preview` | the page at three phone sizes, by touch and keyboard, without network |
| `balance` | the reference players and seven ways to play, with and without a settlement |
| `fuzz` | 40 chance players; books, people and homes checked after every second; then a sensible player or the assistant must reach steel, food and homes |
| `faults` | 47 faults planted one at a time; each must be noticed |
| `performance` | alone, after the others |

`node preview/build.cjs` builds the page, with `--check` it only compares. The tests of the economy, with the four corrections of 10B.1 (`defects`), are run with `node ../economy/tests/all.cjs`.

The geographic side (real plots in the generated country) is a separate module, `../settlement-world`.

## Faults the tests found in this work, corrected
- **The steel milestone counted a finished mine** (10D): it now needs steel really produced. **A save was refused as damaged** after a small house had been demolished: demolishing counts to 30, the house needs only 20 seconds of work, and the check of the economy compared the two. In 10B.1 no building is that quick, so it could not happen there. Corrected in `economy/src/save.js`.
- **The assistant waited for ever** for wood when the yard was full, while people had no home. It now orders when no site of the player needs the same material.
- The assistant kept a house that costs no money waiting for the money reserve, and gave "no room" as the reason when the sawmill was missing.
- The second building of a new game came up to 3 minutes later than in 10B.1. See BALANCING.md.

**Rules of tests that were changed while working:** listed in BALANCING.md ("Changed criteria").
