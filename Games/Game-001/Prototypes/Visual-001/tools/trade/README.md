# Early trade (Alpha 10E.1)

What a country does not have is bought; what it has too much of is sold. An extension inside the economy: one purse, one set of stores, one clock, one
save. Selling is the economy's existing sale to the market. New is buying. Status: IMPLEMENTED in logic and tests; no screen (PLANNED).

## The start of each kind of country
| Country has | Start | Buys | Sells |
|---|---|---|---|
| wood and stone | forestry (as before) | nothing needed | surplus |
| stone, no wood | quarry instead of the forestry | logs (sawn here), wood | stone |
| wood, no stone | forestry | stone | logs, wood |
| neither | refused (`no_start`); none of the 61 tested countries | | |

"Has" means a building of it really stands in the old picture or the new land around it (`landOf` plus the placement check in `tests/countries.cjs`).
When the bridge stands, a country without stone, or one that started with a quarry, counts the step "quarry" as done. Nothing needs the good it would unlock.
The starting works are not a project: they cannot be demolished, so money can always be earned again.

## Figures (EXPERIMENTAL)
| Good | Buy | Sell |
|---|---|---|
| logs | 5 | 2 |
| sawn wood | 7 | 3 |
| stone | 9 | 4 |

10 units per delivery, 2 deliveries at once, 45 s, cancelling returns 80 %. Buying to sell again always loses. Sawing bought logs earns a little
(5 -> 2 wood = 6), far less than sawing own logs.

## Use
```js
const Tr = require('./tools/trade');                    // in a page: economy, settlements, trade/src/trade.js, trade/index.js -> EFTrade
const game = Tr.make({ start: 'fresh', now, land: Tr.landOf(X.supply()) });   // land only for a new game; settlement: false for the works alone
game.run('import', { res: 'logs', n: 10 }, tapId);      // paid now, arrives in 45 s; { ok, order, cost, seconds }
game.run('cancel_import', { order: 'o1' }, tapId);
game.run('trade_set', { auto: false, keep: 50 }, tapId); // automatic buying (default on), money it must not touch
game.trade();                                           // prices, orders on the way, what the automatic mode wants, history (last 100)
```
Errors: `not_traded, bad_amount, no_truck, no_money, arrived, unknown, not_in_this_land, land_fixed, no_start, bad_land`.

Automatic: buys only what the land lacks and only for building sites under way (and logs for the sawmill); while saving for a delivery it sells goods
nobody waits for. Closed roads stop deliveries; a full store leaves the rest waiting outside. All of it also runs while away.

## Saves
The trade part is `state.ext.trade`. A save from before opens with `land: null`: nothing is removed or added, nothing is bought by itself. A program
without trade refuses a trade save (`newer`) and does not overwrite it. Changed in `tools/economy` for this (no change of behaviour without trade):
an extension may consist of several parts (`ids`, `schemas`, `has`).

## Integration
Use `EFTrade.make` instead of `EFSettlements.make` (vault: `catalog: EFTrade.catalog`). The screen should show prices, deliveries under way and the
history, and offer the automatic switch. GameCore is not touched.

## Limits
- Only logs, wood and stone. Food is not traded; a village in a country without farm land relies on what it has. No international trade or price changes.
- A country is assigned its land once, when the game starts. Land gained later (exploration) does not change it yet.
- Not wired into any screen or preview. Balance figures are first guesses.

## Tests
`node tests/check.cjs` (rules and the way to steel), `node tests/faults.cjs` (planted faults), `node tests/countries.cjs report.json` (61 countries;
reports in `tests/`).
