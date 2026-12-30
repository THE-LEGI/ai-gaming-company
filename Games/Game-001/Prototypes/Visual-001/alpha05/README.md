# ALPHA 05 - company progression and achievements

Builds on [Alpha 04](../alpha04/README.md), which is left as accepted. Same offline page, same world file, same save names
and format, so an Alpha 04 game simply goes on. Published game, its saves, keys and release workflow are not touched.

    python3 build.py                          # writes EF-Alpha05.html (needs ../handover/world-preview.html)
    node company.check.cjs                    # company, achievements, guidance, messages against GameCore (DOM stand-in)
    node contracts.check.cjs; node max.check.cjs; node check.cjs; node ui.check.cjs; node --test store.check.cjs
    NODE_PATH=... node company.browser.cjs    # real Chromium: Alpha 04 game continued (W=412 for one width)
    NODE_PATH=... node contracts.browser.cjs; node browser.cjs; node gameplay.cjs          # as in Alpha 04

## Company
All rules are `game-core.js` of 8.1: `COMPANY`, `ACHIEVEMENTS`, `measure`, `stageNeeds`, `updateCompany`, `stageSeen`, and the
save field `company`. `model.js` holds only the German names and picks which open point the goal area shows.

- Tab "Unternehmen": stage, the four stages, every requirement of the next one with value, target, bar and explanation, then
  the twelve achievements in four groups that open. "From each machine" is shown as three rows, one per machine.
- Values are cut, never rounded up, so nothing looks reached before it is.
- After the five introductory goals the goal area names the next stage and one open requirement in a fixed order: machine
  count, steady steel, research, money earned. None of them can open again, so the hint changes only when the player has
  done something. At the last stage it lists the open achievements.
- Stage message: at the top, stays until it is closed, "Ansehen" opens the section. Seen is GameCore's `seen`, saved at once.
  It takes no tap in its first 600 ms, the page takes none for 600 ms after it was closed (double tap), and it never
  stands together with a dialog.
- Achievements: a line above the normal message for 5 seconds that lets taps through, several at once in one line. What a loaded
  game already has is not announced. Achievements earned while away stand in the welcome-back
  summary until it was closed.
- `prefers-reduced-motion` switches off the colour flash of buttons and contracts.
- The buttons stand in two rows of three.

## Limits
- "Stahl herstellen" counts from version 7 on (GameCore); a save from before starts there with 0.
- An achievement earned in the last seconds before the page is killed is kept, but may not be announced.
- The limits of Alpha 04 stay (one browser, device clock); two windows at the same time: K-065.
- Tested in Chromium with touch emulation, not on a physical phone.
