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

## Alpha 12 W5.1
- Trial prices accepted. Equipment does not wear. The absent do not eat at home; their rations come out of the stores on departure, what is less than
  a unit comes along next time. `su.recall(id, now)`: home for free at any time before they have turned back (`options` always offers `return` too).
- Time away: do not call the economy's `absence` while somebody is out. `su.offline(fromExpeditionSeconds, toExpeditionSeconds, realNowMs).step(seconds)`
  until it answers with the report: the village works short-handed until the second the party is home.
- Without expeditions a host can use `eco.catching(realNow).step(600)` between pictures instead of `eco.absence(realNow)` (same result).
- Ways: `areas()` links only follow real squares; `route(ground, areaId, needs)` gives the way with that gear. Build areas from the current ground.
- Levelling and foundations: `EFWorldGround.groundwork(ground, box)`.

## Alpha 12: reach and catch-up
- `areas[].needs` from the world are asked for on top of what the land asks for. Both ordinary finds of each reachable kind of land are sure
  (decided when the world is made; start areas are already open and hold none). Rare discoveries are left to chance: not every world has each.
- Catch-up per picture: `const c = su.offline(...); loop: r = c.stepFor(8, () => performance.now()); bar.value = c.progress()` until `r`.
  Until then run no commands and no `advance` (`eco.busy()` is true; `seen` does nothing). Saved or closed half way, the rest is counted next time.
- Shop: show only `su.offers()` (`[{ item, price }]`); `buy` answers `no_use` for gear that opens nothing in this world. Boots need a marsh in reach.
