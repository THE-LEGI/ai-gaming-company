---
title: Shared level of detail (architecture, not built)
status: design note of ALPHA 08C (2026-12-31); nothing of the shared part is implemented
tags: [endless-factory, rendering, performance, lod]
---
# Shared level of detail

What an object shows should follow from its size on the screen, by one rule for works and country. This note records what exists, what is wanted and how it can be reached step by step. ALPHA 08C builds none of the shared part. Related: [[DESIGN_DECISIONS]] · [[KNOWN_ISSUES]] · `tools/handover/world/regionalart/README.md`

## 1. What exists today
`sc` is the scale of the picture: canvas pixels per design pixel (one tile is 120 x 60 design pixels). Measured with quality STANDARD (1.5 canvas pixels per CSS pixel): 0.19 on 320x568 and 0.44 on 412x915 in the normal view, 0.35 and 0.55 in full screen at 100 %, three times as much at 300 %.

| Part | Rule today | Where |
|---|---|---|
| Regional plants (08D.1) | a crown is a set of balls; how many bumps the outline of a ball has (0, 5, 7, 9) and how many single leaves it carries (0, 2, 5, 9, 13) follows from its radius in canvas pixels (steps at 3.4, 6, 7, 11, 15 and 20), so small crowns are painted with few shapes and near ones with many | `regionalart/plants.js` |
| Regional buildings and finds | fine lines from `sc` 0.3, close ones from 0.62; simple shape before | `regionalart/kit.js` (`fine`, `close`) |
| Country of Alpha 07 | flowers from 0.18, terrain in double steps below 0.13 | `landview.js` |
| Works: stages | fine parts from 0.30 to 0.42, sharp ones from 0.55, per building | `shell/mine.js`, `shell/furnace.js`, `shell/depot.js` |
| Mine model | one rendered picture pack per stage, scaled; copies per zoom step | `mine3d.js` |
| Ground | tiles painted anew for every resting zoom; while the camera moves the nearest finished tiles are scaled, then the small copy of the whole country | `landview.js`, `render.js` |

Weak points: every file has thresholds of its own; they compare `sc`, not the size of the object, so a church and a fence post change at the same zoom; the change is a hard switch without hysteresis. It is hardly seen today because still things are kept as ready pictures and a new picture appears only when the zoom rests.

## 2. What is wanted
1. **Good silhouettes far away.** The outline, the main colours and the shadow are right at every size. Detail is added inside the outline, never to it.
2. **Progressive refinement.** Each level contains the one before (level n + 1 = level n + more), so nothing is replaced.
3. **Selection by size on the screen**, not by zoom: projected height of the object in CSS pixels, with the pixel density of the screen as a second factor for hair lines.
4. **Stable transitions with hysteresis.** A level is entered at a size `s` and left at `0.85 s`; a camera resting at a border never flickers.
5. **Selective cross-fading**, only where a level changes the look of an area (texture, windows, leaves) and only for objects large enough to be noticed; small ones switch at once.
6. **No visible replacement.** Position, outline, light and contact shadow of an object are the same in all levels.
7. **One implementation** for works, regional art, country, vehicles, people and later industrial objects.

## 3. Proposed shape
A small module without drawing, for example `tools/handover/world/lod.js`:

```
EFLod.size(K, box, height)            -> projected height in CSS pixels
EFLod.level(object, size, table)      -> { level, mix }     table: ascending entry sizes; keeps the last level per object (hysteresis); mix 0..1 while fading
EFLod.budget(quality, frameMs)        -> factor on the sizes; quality profiles keep their meaning, slow frames never lower a level that is on the screen
```

| Level | Size on the screen (CSS pixels, to be measured) | Content |
|---|---|---|
| 0 silhouette | below 12 | outline, two or three light values, shadow |
| 1 form | 12 to 40 | main volumes, roofs, doors and windows as areas |
| 2 surface | 40 to 120 | courses, planks, leaves in groups, railings |
| 3 inspection | above 120 | bolts, single leaves, signs, wear |

- The drawing asks for `F.level` (and `F.mix`) instead of comparing `K.sc`. `fine` and `close` become names for levels 2 and 3.
- Ready pictures (ground tiles, copies of shells, wind pictures, mine packs) carry the level in their key. A tile is painted with the levels of the zoom at which it will rest, not of the moment.
- While fading, only the object that changes is painted twice; at most a fixed number at once, the others wait (nearest first).
- Everything is deterministic: same object, size and history of the camera give the same level. The registry can list the levels of an object as a field of its record.

## 4. Way there
1. Move the thresholds of today into one table without changing a single picture (check: pixel comparison).
2. Replace `sc` by the size of the object, one family after the other: regional plants (closest to it), regional buildings, works, country.
3. Hysteresis; test with a camera that swings around each border.
4. Cross-fading where a comparison shows a visible step.
5. Budget per quality profile, measured on the owner's phones. The profiles LOW, STANDARD and HIGH stay as they are until then.

Each step can be delivered and undone alone. Checks needed: no level change at rest; no change of outline beyond one pixel between levels; no flicker in a slow zoom; frame time and memory not worse than before.

## 5. Not decided
Sizes of the table; whether the picture packs of the mine get a second, smaller size for far views (would also lower the memory); whether level 0 of the whole country can replace the small copy.
