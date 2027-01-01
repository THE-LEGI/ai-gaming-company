# Integration (for Claude 1, not done)

1. Keep one registry per save beside the game state, under its own key or field: `registry.save()` / `Id.load()`. If loading fails, keep the text and do not regenerate.
2. The settlement module knows households only as `{ id, size, workers }`. After loading and after growth call `populate` with `key` = that id, the household's home building and `workers`. Call it again after every change; it is safe to repeat.
3. Seed: the world id (`world:alpha07/1:...`). Expanding the world changes no identity.
4. Places: ask `place(kind, id)` with the stable ids of parcels, lakes and rivers.
5. Events to report with `remember`: moving in (done by `populate`), construction finished, discovery, career step, family event, wish.

Open: a household missing from the list is left as it is; `day` has to come from the world clock (185 minutes); no jobs are taken over from the settlement module; tests are not in `dev/test-map.json`.
