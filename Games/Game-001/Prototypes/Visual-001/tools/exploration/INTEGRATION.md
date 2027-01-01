# Integration (not done)

1. Supply the areas from the world (ids stable across expansion, terrain one of the seven, grid neighbours by x/y) and the start ids.
2. Before `start`: take food and items from the stores; after return call `collect` and put the rest back. For `fund` take `FUND` money first.
3. Equipment needs a source in the economy (none exists); without it the long way round applies.
4. `claim` only after the host has handled ownership and price; map `owned` onto the land register.
5. Keep the text of `save()` beside the identity save; both must be saved together.
