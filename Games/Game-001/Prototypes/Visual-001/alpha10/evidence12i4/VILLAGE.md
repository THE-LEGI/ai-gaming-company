# ALPHA 12 I4: village drawings on the playable page

Branch `integration/alpha12-i4-villages` (from 11D.1 `1c0edb3`, with 10G.4 `2f32a2f` and village art `8870230`).

## Variant or substitute per place (`alpha10/village10.js`)
| building | drawn as |
|---|---|
| timber house, house, brick house, apartment, farm, windmill, warehouse, granary, bakery, station, tower, garden, grain field | its own drawing `vl_<type>`, region of the country |
| fishing hut | drawn for the water at its place (village art G5.1 `ea6742f`): jetty (lake), short landing (lake or river), net store where there is none |
| water mill at running water | own drawing, turned to the water |
| water mill without it | SUBSTITUTE: dry house without wheel |
| new fishing hut | needs water (owner, 2027-01-02): lake shore within 8 tiles as 10G.3, else the nearest bank on free land within 40 tiles |
| fishing hut already kept in a save | never moved, only drawn anew |
| any building while it is built | construction site, as before |

Homes with a household have lit windows at night. The ground under a village building is levelled when it differs by more than 0.15 tiles
(before: 0.3); without this, houses stood on slopes of up to 0.5 tiles (`tests/village.browser.cjs`). What is left of a slope is covered by a stone
course under the building (`EFVillage.seat`, G5.1).

Of 60 countries with a fishing ground (alpine, lowland, arid 1 to 30) 59 have a bank within 40 tiles for a new hut; arid 2 has none (net store).
A hut far from its ground can stand up to 29 tiles from the fishing ground (alpine 1).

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

## The whole page, 11D.1 against I4
`tools/economy/tests/perf-game.cjs`, processor slowed 4x, phone-sized screen (412x915 at 2.625), three runs each on a free machine. An emulation, no phone.
I4 contains 10G.4, the village drawings and the kept pictures together.

| | 11D.1 | I4 |
|---|---|---|
| pictures per second in play, new game | 9.5 / 9.7 / 10.0 | 18.4 / 17.5 / 17.8 |
| pictures per second in play, 2 h save | 10.4 / 10.5 / 10.6 | 15.5 / 15.1 / 14.6 |
| new game until ready | 17.7 / 17.5 / 17.3 s | 15.6 / 16.1 / 16.1 s |
| 2 h save until ready | 15.1 / 15.3 / 15.1 s | 14.6 / 14.8 / 15.2 s |
| longest standstill while loading | 3.2 to 3.4 s | 3.1 to 3.3 s |

## Open
- UNVERIFIED: no phone test.
- Station door on the wrong side and station track ending in grass (claude3, `tools/village-art/REAL_PLACEMENT.md`, measured on `eee4943`).
- Drawings for seasons: none.
