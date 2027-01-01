# Known issues and limits
- UNVERIFIED: no phone test. Times and memory are from headless desktop Chromium (`evidence/measure.json`).
- Not integrated into the playable Alpha pages; states in the preview are invented.
- Zoom detail fades by the kit's `soft()` steps; the shared dynamic LOD module is not connected.
- SIMPLIFIED: garden and grain field have no seasons; the field only has `growth`. Snow lies on gable and flat roofs,
  not on the windmill cap, tower roof, porches or props.
- SIMPLIFIED: people appear only on the station platform; residents are not drawn at homes.
- SIMPLIFIED: windmill sails and watermill wheel turn at a fixed speed (no wind or water strength).
- The watermill and fishing hut work only with water on the two visible sides (see INTEGRATION.md).
- Moving parts are not hidden behind taller buildings in front more precisely than the renderer's object ordering.
- The slowest 5 % of pictures take 80 to 105 ms in the village and far views, with or without the village buildings
  (`frameMsWithoutBuildings`). This comes from the test world, not from this art; the cause was not investigated.
- Building sprites use up to 16 MB on top of the renderer's tiles.
