# ALPHA 04 - production contracts

Builds on [Alpha 03](../alpha03/README.md), which is left as accepted. Same offline page, same world file, same save names
and format, so an Alpha 03 game simply goes on. Published game, its saves, keys and release workflow are not touched.

    python3 build.py                          # writes EF-Alpha04.html (needs ../handover/world-preview.html)
    node contracts.check.cjs                  # contracts on the packed page against GameCore (DOM stand-in)
    node max.check.cjs; node check.cjs; node ui.check.cjs; node --test store.check.cjs     # rules, saves, sessions
    NODE_PATH=... node contracts.browser.cjs  # real Chromium: Alpha 03 game continued with contracts (W=412 for one width)
    NODE_PATH=... node browser.cjs            # sessions, as in Alpha 03
    NODE_PATH=... node gameplay.cjs           # purchases, research, zoom, as in Alpha 02

## Contracts
All rules are `game-core.js` of 8.1: `contractOffer`, `acceptContract`, `deliver`, `setReserve`, `completeContract`,
`cancelContract`, `contractRank`, `owned`, `flows`. `model.js` only puts together what the screen shows.

- Tab "Aufträge": locked text with the way to research, then all six offers, then the open contract. The goal area shows
  rank, points and bonus while this tab is open. The tab itself shows the progress or "fertig".
- Accepting books exactly the offer that was shown, or nothing.
- "Liefern" hands over what is there, reserved goods first. The reward is a separate button and is paid once.
- For 600 ms after a contract was accepted, finished, collected or cancelled the contract buttons do not react, so a double
  tap cannot press what appears under the finger. Dialogs take no answer in their first 600 ms, and contract buttons rest
  for 600 ms after a dialog closes. The welcome-back summary waits while another dialog is open.
- The overview at the top counts goods of the unfinished contract. The line below splits them into free, reserved and
  delivered; the parts are cut from `owned()` and always add up. If the reservation lowers the income, both values stand there.
- Every contract action is saved at once. The welcome-back summary names what was reserved. Nothing is delivered or
  collected while away.

## Limits
- "Normal verkauft" is GameCore's `usual` value: the selling price of the goods, without regard to how fast the depot sells.
- GameCore has no delivery of a chosen amount; a partial delivery is always everything that is there.
- Income values follow the current flow and can change for a moment while stock is being used up.
- The limits of Alpha 03 stay (one browser, device clock); two windows at the same time: K-065.
- Tested in Chromium with touch emulation, not on a physical phone.
