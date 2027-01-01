# Integration (not done)

1. Supply the areas from the world (ids stable across expansion, terrain one of the seven, grid `links` and `distance` from the real ways, `detour` only where a route exists) and the start ids.
2. Before `start`: take food and items from the stores; after return call `collect` and put the rest back. For `fund` take `FUND` money first.
3. Equipment needs a source in the economy (none exists). Without it boat, rope, boots or water skins areas stay shut: every item `needed()` names has to be obtainable.
4. `claim` only after the host has handled ownership and price; map `owned` onto the land register.
5. Keep the text of `save()` beside the identity save; both must be saved together.
6. Workforce: subtract `absent().households` from the workers of each household, and give `host.canLeave` so that a working resident is not sent.
7. Home screen: show `notices()`, then `acknowledge`.
