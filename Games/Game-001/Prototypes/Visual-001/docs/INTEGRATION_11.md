# Integration of residents, expeditions and exploration mist (preparation)

Status: PLANNED. Written during ALPHA 10G.1 after reading the branches below. Nothing of them is merged, copied or changed.

| Module | Read at | Folder | State there |
|---|---|---|---|
| Residents and names (11A.2) | `537b13c`, `feature/alpha11a-resident-identity` | `tools/identity/` | delivered, for review |
| Expeditions (11B.1) | code `d7c4041`, notes `315ee77`, `feature/alpha11b-exploration` | `tools/exploration/` | provisionally accepted, logic only |
| Ground mist (11C.1) | `5754345`, `feature/alpha11c-exploration-fog-art` | `tools/exploration-art/` | accepted as visual base; dynamic fog D decided, not built |

## Recommended order, one step per assignment

1. **Residents** (smallest risk: pure logic, no renderer).
2. **Expeditions** (needs decisions first, see below).
3. **Mist** (needs the real explored areas of step 2).

Before step 1: merge the branches into a fresh integration branch from the reviewed 10G.1 head and run their own checks
(`identity/tests/check.cjs`, `exploration/tests/check.cjs`) and add them to `dev/test-map.json` (none of them is mapped).

## 1. Residents

Fits well: the settlement module's households are `{ id, size, workers, home }` (`tools/settlements/src/settlements.js`),
which is what `registry.populate` takes.

| Work | Where |
|---|---|
| One registry per save, seed = world id | `alpha10/game.js`: keep `registry.save()` as `g10.identity`; a failed load keeps the text and shows it, never regenerates |
| `populate` after load, after a new household and after a move | `alpha10/game.js`, called where the view is read; safe to repeat |
| Names in the village panel | `alpha10/village.js` |
| Place names | `place(kind, parcel id)` |
| Events (moving in, building finished) | `remember` from economy events |

Saves of 10G without `g10.identity` get residents on first load; nothing else changes.

**Open: the calendar.** The registry counts game days of the accepted world clock (185 real minutes a day). 10G draws day and
night from the phone's own clock and starts the picture in April. Ages and birthdays need `day` from economy time
(`state.t / (185 * 60)`); whether the picture should follow the same clock is an owner decision.

## 2. Expeditions

The module's integration notes (7 points) stand. What 10G adds:

- **Two owners of "discovered".** 10G parcels already carry `discovered`, `accessible`, `owned` with the commands
  `region_discover`, `region_access`, `region_acquire`. The module has `unknown > discovered > accessible > owned`.
  Proposal: the land register stays the only truth for `owned` and for parcels already known; expeditions alone discover the
  outer areas. Decide before any code.
- **Areas from the world:** stable ids, terrain (seven kinds), links, distance from the real ways. Nothing supplies these yet;
  it is new code over the generator's ground (`tools/settlement-world`).
- **Equipment has no source** in the economy. Boat, rope, boots and water skins must be obtainable before an area demands
  them (accepted requirement 2).
- **Workers:** `absent().households` must be taken off each household's `workers`, and `host.canLeave` given. This is a change
  inside `tools/settlements` (people.js), not only in the glue.
- **Atomic supplies:** take and give back food and items in one command, saved together with `save()` of the module and of the
  residents.
- Accepted requirements 1 (seasonal equipment in `needed()`) and 4 (existing saves preserved) are still open.

## 3. Mist (dynamic fog D)

Renderer calls needed in the shared world code (`tools/handover/world`): the visibility picture as a further tile layer,
silhouettes of the works and of moving things, bridge and power lines as raised things, and hiding of unknown buildings and
resources in `landview.js` (`standing`, live loop, lights, cars), plus `land.invalidate()` when the set changes.
10G draws the village's buildings as land objects (`world10.js`, `mine`), so the same hiding covers them.

Risks measured by Claude 3 on desktop: rebuilding the mist after a camera change costs 40 to 95 ms, up to 180 ms; no phone
test. Performance must be measured again on the joined page.

## Things of 10G to keep in mind

- `K-127`: the region generator sometimes gives two neighbouring parcels places that are too close (38 pairs in 91 countries,
  counting forest and fishing hut rectangles). Fix it in the generator before expeditions open more land.
- `alpha10/build.py` changes shared sources by text patches (`K-125`); renderer hooks for the mist should go into the sources
  behind switches, not into more patches.
