# Known issues and limits

## Seeds
- No tested seed ended with a violation: seeds 1 to 120 and 1000 to 1499 of each of the three biomes, 1860 worlds.
- Some seeds broke a rule at the first attempt and were built again by the generator. They are all kept with the reason in `tests/failed-seeds-1-120.json` and `tests/failed-seeds-1000-1499.json`. Together 104 of 1860 (alpine 40, lowland 8, arid 56). Reasons counted over all rejected attempts: road too steep 56, no settlement found room 29, house not level on the ground 11, stream uphill 10, unjoined or crossing way 9.
- If six attempts all fail, `generate` returns the best one with `validation.ok: false`. Never seen, not ruled out for the four thousand million other seeds. `tryGenerate` turns this into an explicit failure (API.md).
- Single discoveries that turn out not to be reachable or not visible are left out (`validation.repairs`).

## The country
- World size, main road, works and the general direction of the river are the same in every country: the renderer and the works need them. The river always runs behind the works and is crossed by the branch road exactly once.
- The generator builds only the size of Alpha 07.
- Some footpaths end at a viewpoint or a bench in open country, on purpose.
- Villages that find no room become hamlets; a wanted farm or landmark can be missing. `metadata.notes` says so.
- An `old_river_arm` of the lowland is only a wet meadow so far; no water is drawn.
- A few arid countries have only one settlement with one house.
- Five biome ids are placeholders that borrow another landscape (README.md).
- The biome does not follow from latitude and longitude. The choice of a place is out of scope here.

## Pictures
- Existing art only. Arid houses have clay colours but still the gabled roofs and porches of the existing drawings; trees are olive-coloured broadleaf trees, not acacias or palms (INTEGRATION.md, regional look).
- In about one of three alpine countries one viewpoint lies so close to the upper edge of the visible country that its bench finds no room. Its path runs towards the edge of the picture.
- `abandoned` and `geology` have no pictures yet; a group of boulders stands in, shown as `art: null` with `standIn`. Some animals, such as lizards, also use a stand-in.
- Fords of dry streams have no drawing of their own: the road simply runs through the bed.
- The visible van drives from the settlement at the branch road, or from the edge if there is none.
- Rivers with a dry bed use the seasonal river of the existing renderer.

## Not measured, not done
- No real phone was used. The figure with a slowed-down processor is only a rough stand-in.
- Only Chromium and Node were compared. Other browsers should give the same bytes, because no engine-dependent function decides anything, but this was not tried.
- No connection to saving, map, weather by place, rewards or quests.
- The view that taller Alpha 08A buildings leave of the country behind them was not reviewed.
