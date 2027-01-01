# Integration (not done)

1. Supply the areas from the world (ids stable across expansion, terrain one of the seven, grid `links` and `distance` from the real ways, `detour` only where a route exists) and the start ids.
2. Before `start`: take food and items from the stores; after return call `collect` and put the rest back. For `fund` take `FUND` money first.
3. Equipment needs a source in the economy (none exists). Without it boat, rope, boots or water skins areas stay shut: every item `needed()` names has to be obtainable.
4. `claim` only after the host has handled ownership and price; map `owned` onto the land register.
5. Keep the text of `save()` beside the identity save; both must be saved together.
6. Workforce: subtract `absent().households` from the workers of each household, and give `host.canLeave` so that a working resident is not sent.
7. Home screen: show `notices()`, then `acknowledge`.

## Alpha 12 W4: supplies (`src/supplies.js`)
`make({ game, economy, data })` wraps departure, return, funding and the Cozy deposit: `buy(item, key)`, `plan`, `start(area, ids, { food }, now)`, `collect(id)`, `decide`, `cozyOrder`, `save()`.
- Use these instead of the game's own calls. Save economy, exploration and this text together.
- Food comes from the central stores, plainest first; the village keeps one meal for everybody. A ration is one portion.
- Equipment source: bought for money. **Proposed prices, owner's decision open:** rope 20, boots 30, water_skins 25, warm_clothes 40, boat 150; funding a frightened party 60.
- `needed(now)` now includes the winter clothes.

## Alpha 12 W5: absence
- The supplies wrapper tells the village who is away (`absence` command of the settlements): the household works with that many fewer, once, and gets them back on return. Call `su.advance(now)` instead of `game.advance`, and `su.sync()` after `recall`.
- A party is refused (`child_alone`) if a household's child would be left without a grown-up of it.
- The save field `households[].away` exists only while somebody is away; a page without this code refuses such a save.
- Not changed: the absent still count as eating at home (provisions are taken as well). Owner's decision.
