# Alpha 10G: dependencies before integration

Written with Alpha 09A.1. This is a list only. **Nothing has been integrated.**

Sources read (2026-12-31): this branch; `feature/alpha10e-expandable-world` at `fe0fc76` (`tools/economy`, `tools/trade`,
`tools/settlement-world`, `tools/world-expansion`); `feature/alpha10f-visual-study` at `6a3d2f8` (`tools/visual-study`,
`tools/world-logic-audit/INTEGRATION.md`, `tools/early-industry`). Their code was not run here.

Neither branch changes `tools/handover`, `alpha0*`, `tests` or `Development`, and neither contains Alpha 09A.

## 1. Physical footprints

| Object | Box in world tiles (1 tile = 2 m) | Height | Source |
|---|---|---|---|
| Mine | x 1.2 to 5.3, y 2.2 to 5.6 | 5.2 | `handover/world/progress.js` `BOX` |
| Furnace | x 7.9 to 11.8, y 1.3 to 4.7; scaffold up to x 12.02, y 4.92 | 5.6 | same |
| Warehouse | x 12.4 to 16.8, y 4.6 to 9.3; scaffold up to x 17.02 | 3.8 | same |
| Forestry, sawmill, quarry | 6 x 5, 6.2 x 5.2, 6.2 x 5.2 | per type | `early-industry/footprints.json` |
| Other village buildings | proposals, provisional boxes | proposals | `settlement-world/src/footprints.js` |

- The furnace of 09A opens inside its old box. No plot, road or neighbour has to move.
- Vehicle lanes of forestry, sawmill and quarry need free ground outside the plot (`early-industry/INTEGRATION.md`, `external`).
- 10F.1 accepts higher doors and floors; no code exists yet, and object heights used for drawing order then change.

## 2. World coordinates

- World tiles are the one coordinate system; height comes from `site.height(x, y)`.
- This branch: `site.js` bounds x [-34, 52], y [-36, 58] with a country.
- 10E widens the country around an unchanged core (`EFWidened.widen`, factor 2). 10F.1 widens `site.js` bounds instead
  (x [-52, 70], y [-54, 80]). **These are two different ways to get more ground; 10G has to choose one.** Whether the changed
  bounds leave heights and objects of the old core unchanged was not checked.
- Do not save positions of generated objects as truth (`economy/INTEGRATION.md`); save identities and plots.
- 10E builds its preview from the world of commit `ad2a4aa` (08C) and the early industry of `931eb67`. In the game it has to run
  on the 09A.1 renderer.

## 3. Resource availability

- Today the only economy is `Development/web/game-core.js` (money, ore, steel, machines).
- The 3D picture is told only an activity level (0 to 3) and counts and levels of the machines (`alpha09/model.js` `speed`,
  `growth`). The ore and steel moving in the mine and the furnace belong to the picture's own simulation. They are **not** stock:
  the economy must not read them, and they must not show a second balance.
- 10E: goods have a source (`works`, `core`, `expansion`, `import`, `none`, `world-expansion` `supply()`). The mine is
  `<world>/res:iron:works`; there is no second ore body.
- 10E.3: deposits follow from the ground before any building; not every country has its own route to wood (`trade/README.md`).

## 4. Building access

- Early-industry buildings draw no track without `access.path` from the host; the host has to check it is free.
- `world-expansion` `place.access(id)` or `X.showcase` give `{ path }` or a reason why there is none.
- Discovered, accessible, owned and permitted are separate states of a parcel.
- Player-built roads and bridges do not yet reach the renderer (`settlement-world/INTEGRATION.md`).

## 5. Save ownership

| Data | Owner | Where |
|---|---|---|
| Money, ore, steel, machines, research, contracts, achievements | GameCore | prototype key `ef-alpha-save` and its database copy (`alpha09/store.js`) |
| Economy, stores, vehicles | economy | to be written **into the same text** as the GameCore state (`raw.economy`), one write |
| Trade and land | trade | `state.ext.trade`, schema 2 |
| Placements | settlement-world | `place.save()` next to the village save; migration keeps the old text first |
| Test country, light, framing | prototype page | own local keys |

Not one of these has been wired into `alpha09/store.js`. Production saves stay untouched.

## 6. Simulation timing

- GameCore: whole steps, `advance(dt)` while running, `applyOffline` after an absence.
- With the economy: `eco.advance(dt)` **instead of** `advance`, `eco.absence(now)` **instead of** `applyOffline`; never both.
- The picture: fixed step `S.DT`, at most 40 steps a frame, visual pace 1.0 to 1.28. None of this is economic time.
- Early-industry animation: `EFEI.step` with simulation seconds; goods change at its process marks.
- World clock (decision GD-016, `dev/DECISIONS.md`): 185 real minutes a game day, 30 real days a year. The weather and day
  light of the picture do not follow it yet.

## 7. Renderer ownership

`tools/handover` (renderer, camera, simulation, world) and `alpha0*` belong to the integration session (Claude 1, `CLAUDE.md`).

Open requests against the renderer:

| From | Request |
|---|---|
| 10F.1 | camera 70 % (85 % on small screens) and range 0.4 to 3.0 (today 1 to 3); new night values in `render.js` `light()` and `glow()`; vegetation; quarry variants chosen by terrain (the choosing is not built); higher doors |
| 10E | `landview.js` draws every second tile with the wrong parity below picture scale 0.13; player roads and bridges; buildings from `place.list()` as land objects |
| Early industry | one global drawing order including people; redraw when `EFEI.staticKey` changes |

Rules that 09A.1 adds to the renderer, to be kept: while one finger pans or the picture glides, the inspected building does not
change (`page.src.html`); a change of the camera range must keep the thresholds of `camera.js` consistent with it.

## Before integration

1. Choose one way to widen the country (section 2).
2. Decide whether the lower camera limit changes the zoom thresholds of inspection (they are set for a start at 100 %).
3. Open from 10F.1: higher doors and ground floors (no code yet), choosing the quarry variant by terrain (no code yet).
4. Full regression on the joined sources (still open for 10F.1 as well), and a test on a real phone (none has been made).
