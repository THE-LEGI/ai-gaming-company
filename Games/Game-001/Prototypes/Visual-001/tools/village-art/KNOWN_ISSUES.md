# Known issues and limits
- UNVERIFIED: no phone test. Times and memory are from headless desktop Chromium (`evidence/measure.json`).
- Not integrated into the playable Alpha pages; states in the preview are invented.
- Zoom detail fades by the kit's `soft()` steps; the shared dynamic LOD module is not connected.
- SIMPLIFIED: garden and grain field have no seasons; the field only has `growth`. Snow lies on gable and flat roofs,
  not on the windmill cap, tower roof, porches or props.
- SIMPLIFIED: people appear only on the station platform; residents are not drawn at homes.
- SIMPLIFIED: windmill sails and watermill wheel turn at a fixed speed (no wind or water strength).
- The watermill and fishing hut work only with water on the two visible sides (see INTEGRATION.md).
- Watermill water area is smaller than settlement-world 10G.3 asks for (INTEGRATION.md, point 3).
- Moving parts are not hidden behind taller buildings in front more precisely than the renderer's object ordering.
- Single slow frames on desktop are batched rasterisation (INTEGRATION.md, point 6); phone behaviour is unmeasured.
- Building sprites use up to 16 MB on top of the renderer's tiles.
- Arid homes keep tall chimneys above their flat roofs.
- Flat drawings on sloped places, and the station approach from the track side: REAL_PLACEMENT.md.

## G5.1
- `seat` only covers falls up to 0.3 tiles (60 cm); more needs levelling by the host. Yard items stay at `o.z`.
- 37 of 61 real fishing huts are drawn as net stores until claude2 places them at water.
- Station: claude2's `ART.station` still has the old step and rail (INTEGRATION.md point 7); a rail line must meet b = -0.92.
- No phone test.
