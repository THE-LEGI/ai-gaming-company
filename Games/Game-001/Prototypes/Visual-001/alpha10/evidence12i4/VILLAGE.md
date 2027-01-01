# ALPHA 12 I4: village drawings on the playable page

Branch `integration/alpha12-i4-villages` (from 11D.1 `1c0edb3`, with 10G.4 `2f32a2f` and village art `8870230`).

## Variant or substitute per place (`alpha10/village10.js`)
| building | drawn as |
|---|---|
| timber house, house, brick house, apartment, farm, windmill, warehouse, granary, bakery, station, tower, garden, grain field | its own drawing `vl_<type>`, region of the country |
| fishing hut, water mill, place with a shore (`axis` x or y) | own drawing, turned to the water |
| fishing hut, water mill, dry place (`axis` dry) | SUBSTITUTE: dry hut without jetty or wheel |
| fishing hut, water mill of an older save | not moved; own drawing if the water at its place allows it (10G.3 check), else the substitute |
| any building while it is built | construction site, as before |

Homes with a household have lit windows at night. The ground under a village building is levelled when it differs by more than 0.15 tiles
(before: 0.3); without this, houses stood on slopes of up to 0.5 tiles (`tests/village.browser.cjs`).

## Performance (10G.4 suggestion 1, `tools/handover/world/landview.js`)
The things in front of smoke, flags and sails that stay put are painted once and laid on again in every picture, renewed on camera or light change.
Vans and animals: as before. Memory: at most 8 MB.
Moving-things layer per picture, desktop Chromium, 412x915 at 2x, median of 7 blocks of 60 pictures, measured while another test run used the machine:

| country | before | after |
|---|---|---|
| hand-made | 5.4 ms | 1.0 ms |
| alpine 1 | 4.5 ms | 0.6 ms |

Same picture: at most 0.2 % of the drawn pixels differ by more than a tenth of full brightness (`tests/frontcache.browser.cjs`). The village drawings keep
their own pictures to a tenth of a pixel, so single roof-edge pixels differ between two moments with or without this change. A picture shifted by one
pixel fails the check with 2,400 to 4,600 differing pixels.

## Open
- UNVERIFIED: no phone test.
- Station door on the wrong side and station track ending in grass (claude3, `tools/village-art/REAL_PLACEMENT.md`, measured on `eee4943`).
- Drawings for seasons: none.
