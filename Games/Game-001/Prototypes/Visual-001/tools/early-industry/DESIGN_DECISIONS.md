# Design decisions (all provisional)
- Plug-in as landscape object types (`EFLandArt.ei_*`): the existing renderer sorts, caches and lights them; no shared file is touched, no second engine.
- Plots 6x5, 6.2x5.2, 6.2x5.2 tiles (12-12.4 m x 10-10.4 m). Loading side faces +b, access track runs along it.
- Forestry: stand of three rotating trees, two-man saw, skid poles, travelling gantry (the logs are always carried or supported).
- Sawmill: frame saw (vertical blades, crank under the table, flat belt from the engine). Stage 1 portable steam engine, 2 boiler house, 3 electric motor and sawdust silo. Receiving end open so the log store is visible.
- Quarry: derrick with fixed boom length, tipping trolley, jaw crusher. No heavy excavators.
- Stages reuse layout and interaction points; only materials, drive, transport and safety parts change. Stages 4 and 5 are PLANNED, not built.
- Production is a pure function of supplied `work` seconds; no economy, no own clock.
- Regions: alpine, lowland, arid palettes; snow cover and wind come from the shared weather.
