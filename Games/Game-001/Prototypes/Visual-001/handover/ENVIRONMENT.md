# Shared environment – one state for everything outdoors (Visual Prototype 004)

Rule: there is exactly one environment state. Smoke, dust, steam, flags, trees, water, rain, snow, wetness, shadows, sky and
light all read the same values, so they can never disagree (smoke blowing left while rain falls to the right).

## State (exists as `S.env` in `tools/mech/sim.js`)

```
env = {
  time,                 // hour of day 0..24
  wind: { dir, speed, gust },   // dir in radians in the ground plane (0 = +x), speed in tiles/s, gust = slow random part added to speed
  ambient,              // air temperature, deg C (cooling of ingots uses it)
  rain,                 // 0..1 intensity
  snow,                 // 0..1 intensity of falling snow
  wetness,              // 0..1 of the ground; rises with rain, falls by drying (faster with wind and warmth)
  cloud,                // 0..1 cover
  dark                  // 0..1, derived from time and cloud; lamps and headlights switch on above 0.5
}
```

## What uses it

| Consumer | Reads | Status in Prototype 004 |
|---|---|---|
| Cooling of ingots | `ambient` | implemented and checked |
| Smoke, steam, impact dust in the mechanism preview | `wind` (all light particles relax to the same wind vector) | implemented in the preview, not checked by a monitor |
| Truck headlights | `dark` | drawn in the preview when `dark` > 0.5; `dark` is constant 0 today, so they never light yet |
| Smoke, rain slant, snow drift, clouds in the painted prototype scene (`src/`) | its own weather object from Prototypes 001 to 003 | implemented there, **not yet wired to this structure**; the field names differ. Unifying them is the first step of the integration. |
| Vegetation sway | `wind`: amplitude ∝ speed, phase travels across the map along `dir` at wind speed (a gust is seen moving through the trees) | planned |
| River | own flow field (direction and speed per river cell, faster in narrows, eddies behind obstacles as a fixed pattern); surface ripples add `wind` | planned |
| Rain impacts, puddles | `rain`, `wetness`; puddles sit in fixed low spots of a ground-height map and fill above wetness 0.5 | planned |
| Snow | `snow`, `ambient`: a snow-depth value per building (through `*_mask_snow.png`) and for the ground; grows while snowing below 0 °C, melts above | partly: roofs of code-drawn buildings in `src/`; masks for painted ones exist now for the mine only |
| Local melting | heat sources (furnace body, runner, hot ingots, stack) are circles with a radius that follows their temperature; snow depth is multiplied by 0 inside, rising to 1 at the edge | planned |
| Shadows | sun direction from `time`; shadow strength × (1 − 0.8 `cloud`); the game draws shadows, they are never painted | implemented in `src/` for code-drawn objects; for painted buildings it needs the depth pass of the 3D base (`*_depth.png`) | 
| Light | sun colour and strength from `time` and `cloud`; lamp glow from `dark`; hot metal adds local light by temperature | partly in `src/`; local light from ingots in the preview |
| Wildlife (later) | `time`, `rain`, `wind`, plus a noise level per place from running machines | planned; birds avoid active machine volumes |

## Update rule

Implemented today: only the gust (two slow sine waves added to the wind speed) changes; all other values are constants
(wind direction 0.6 rad, speed 0.4 tiles/s, 20 °C, no rain, no snow, dry, cloud 0.3, day). Planned: the environment
advances on the same fixed step as the machines, but slowly: wind direction and speed follow a smooth random walk (time
constant minutes), gusts a faster one (seconds). Weather changes are transitions over at least 20 s, never a switch. The economy never reads the environment (no weather penalties; owner decision of Prototype 001).

## Not verified

Nothing in this file has been reviewed on a phone. The cost of vegetation, water and many particles on the Galaxy A52 5G /
A54 5G is unknown; the limits in `PERFORMANCE_BUDGET.md` apply (particles: 160 in the preview, fewer on reduced settings).
