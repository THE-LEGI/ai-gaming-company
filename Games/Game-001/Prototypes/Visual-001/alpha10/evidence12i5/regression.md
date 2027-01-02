# ALPHA 12 I5: test record (2027-01-02)

Targeted runs, not the full regression (that is due with I6).

| Run | State tested | Result |
|---|---|---|
| `select-tests --base af25254 --slow --run`, 29 suites (after the merge of claude2, before the screen) | merge + host | 28 passed, **`alpha10:shore.check` failed** (claude2's fishing rule against the shore placement of the game); fixed in `6454e69` |
| the 21 `alpha10:*` suites | `6454e69` | 18 passed, **3 failed**: `play.browser`, `play.browser.arid`, `village.browser` |
| the 3 failed suites after the fix of the tests | this commit (page unchanged) | 3 passed |
| `dev/tests/framework.test.mjs` | this commit | 28 of 28 |

Causes of the 3 failures (both in the tests, not in the page):
- `play.browser*`: the helper that plays took every button for a button of a list row; the new switch "Grundstücke | Erkunden" stands in no row. It now reads the buttons of rows, as before.
- `village.browser`: it looked for fishing land in arid 2, where no water can be reached; there is none there now. The test says so, and still checks the net store (for older saves).

No threshold was changed. Not tested on a phone.
