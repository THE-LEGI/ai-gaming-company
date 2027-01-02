# Integration

Order in the page: the world page of the game, economy, settlements, settlement-world (`src/*` then `index.js`), `src/expand.js`, `src/supply.js`, `index.js`,
then Claude 3's early-industry sources. `EFWorld` is the game's renderer factory; this module is `EFWidened`.

1. `X = EFWidened.widen(...)` once per country (seconds; see KNOWN_ISSUES). `renderer.setSite(X.land.site)`, then take the camera region anew.
2. Keep the simulation on the data (`X.wide`, the village), not on what is visible. The renderer draws only the tiles in view; chunks outside are data.
3. Saves: the world identity and the old plots are unchanged, so placement saves of the old picture load into `X.wide.place` (tested). The village save is not touched.
4. Draw an early-industry building with `EFEI.object(q.art.type, { x: q.art.x, y: q.art.y, z, stage, region, access })`; `z` the lowest corner of the plot.
   Load `scale-spec.js, figure.js` before `spec.js` (10A.2). `access` is `{ path }` from `q.access` (`X.showcase`, or `place.access(id)`), or `false`: the
   path is checked over its 0.6 tiles against water, walls, other buildings, their vehicle areas, landmarks and the works; `{ path: null, why }` when
   there is no free one, and then none is drawn. Clear trees, shrubs and stones from the box, the vehicle areas and along the path.
5. New game: `EFTrade.make({ region: X.region(biome) })` (`../trade/README.md`). Only owned sites of the region count; the rest is explored, reached and
   bought first. In a page load `settlement-world/src/region.js` before calling `X.region`.
6. Old placement saves: `../settlement-world/src/migrate.js`: `propose(place, data)` changes nothing and names every building (keeps, move, unresolved);
   `apply(storage, key, place, proposal, true)` writes only a complete proposal after the original is kept at `key.before-migration`.
7. `areas().parcels[].land`: exists, discovered, accessible, owned, permitted stay apart for Alpha 11; `null` = not decided yet. Ids do not change.

## Requests to other owners (nothing of theirs was changed)

- Renderer owner, `landview.js` terrain: below a picture scale of 0.13 it draws every second tile with the wrong parity, leaving a diamond pattern. Normal play
  does not get there; a whole-country overview of the wider land does (the pictures here are taken at 1100 px width, above that scale).
- Claude 3: the access track and the lane sides asked about in 10E are settled by 10A.1 and 10A.2 (`access.path`, `external`, `lanes`). Both sawmill lanes are mandatory and kept.

## Geographical ids for exploration (10G.2, not connected)
`src/geography.js`: `areas(W.wide.ground, region.sites)` -> `{ rules, size, home, start, owned, scenery, areas: [{ id: 'g:<x>:<y>', x, y, terrain, distance, links, needs, reach, detour, parcels }] }`.
- The shape `tools/exploration` (`create(seed, map)`) expects. Keep the world's id beside the area ids; `geography.of([x, y])` gives the area of any place.
- Ids come from world coordinates: stable across saves and frame sizes. Terrain is derived (water, mountain, hills, marsh, forest, dry, meadow; see the Alpha 12 sections below).
- Land of the register is not replaced: `parcels` maps it to areas. Exploration states stay separate from ownership.
- `start` = the home area and those with accessible or owned land. The host still has to make equipment obtainable before it is required.

### Alpha 12 W3: neighbours and ways
`areas(ground, parcels)` gives exploration's host geography: `links` (symmetric; real ways over real squares, with the gear in `needs`), `distance` (links from home; `null`: unreachable), `detour` (mountain crossed by a way), `start`, `owned`.
- Build it from the country's ground before player roads, and keep ids beside the world id.
- The land register decides ownership and access. After a purchase call `known(parcels)` and mark those areas in the exploration state, so nothing bought is discovered again.
- `marsh` exists from rules 2 on (addendum below).

## Alpha 12: world logic and reach
- New games only: a fishing hut that found no water is scenery, not land (`region()`); saved parcels are read as saved.
- Expedition areas carry `needs` ('rope' for ground too steep to walk, 'boat' for water or land beyond it); `route(ground, areaId, needs)` is the way.
  Forest (rules 2) means as many trees as a forest deposit (24) per area.
- Levelling: `EFWorldGround.pads(ground, P.list())` -> per building `{ level, floor, cut, fill, skirt, edge: 'slope'|'wall', against }`. Data only.

## Alpha 12 addendum: wetlands and rules version
- `region.rules` is 2. Keep it in a new save; a save without it is rules 1: pass `{ rules: 1 }` to `W.region(biome, o)` and `areas(ground, parcels, o)`.
- Rules 2: `marsh` areas where at least 12 % of the ground is damp: flat, open, with water at most 1.5 tiles away in a straight line
  (middle to middle of the 0.5-tile squares) that it stands at most 0.25 above. Never in dry country. Forest by tree count.
- For drawing: `EFWorldGeography.marsh(ground, areaId)` -> `[[x, y], ...]`, the wet squares (reeds). The ground itself is unchanged and stays walkable.
- `areas[].reach`: 'open' | 'equipment' | 'infrastructure' (a road, cut or bridge would do it) | 'natural' | 'fault'.
- `scenery`: ids of land cut off only by the edge of the made country. It is drawn as before but is no expedition area (12 in 121 countries).
