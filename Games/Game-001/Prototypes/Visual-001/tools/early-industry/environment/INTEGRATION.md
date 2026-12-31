# Environment assets (ALPHA 10F.2) — integration

## Load
After the world's scripts: `early-industry/src/scale-spec.js`, `figure.js`, `kit.js`, then `environment/assets.js`; call
`EFEnvAssets.register()` once (adds `env_well`, `env_deepwell`, `env_forest`, `env_earthwork` to `EFLandArt`).
Put the object into `site.land.objects` like any other. `demo.js` shows it.

`EFEnvAssets.object(kind, { id, x, y, z, w, d, region, state })` — `id` stable (suggested: `env.` + 10E parcel id); it fixes the
appearance. `region`: alpine, lowland, arid (other biomes map onto these). State lives in `o.env`; the host updates it, nothing here
keeps time or money.

| kind | state | from 10E |
|---|---|---|
| well, deepwell | `progress` 0..1 (below 1: building site); `drawing` / `pumping`, `t` seconds | at `water.at`; `progress` from `water.readyAt` and the well's `seconds`; deep = `deep` water class |
| forest | `stage` or `hours`; `harvested` 0..1; `regen` 0..1; `irrigated`, `flowing`, `t` | `forest.stage(hours)` thresholds 0, 8, 36, 72, 144; felled share from the economy's stand |
| earthwork | `kind` 'level' or 'excavate'; `progress`; `active`, `t`; `depth` tiles | parcel `levelled`, or a pit before `readyAt` |

Footprints: `footprints.json`. Entrances: none drawn; a way should end at the footprint edge toward +x.

## What the integrator must know
- Everything is painted live, in the object's place in the order (no ground-tile caching). Many large forests will cost draw time;
  if that matters, move forests to `draw` and repaint on state change.
- An excavation is painted over the flat ground, clipped to its opening; snow and other systems do not know about it.
- `earthwork` shows the work, it does not change terrain height. The finished quarry comes from `EFEI` (10F.1).
- Irrigation shows surface channels fed from a head tank; no pipe to the well is drawn.
- The demo places the assets on a meadow of the game's world; it is not a parcel layout from 10E.

## Build and test
`node environment/build.cjs` → `demo.html` (offline). `node environment/tests/check.cjs`. `node environment/tests/pictures.cjs`.
