# Alpha 10G - integration plan

Baseline 837b3ef. Merged: 469441d (10E.4), e237fe3 (10F.2). Not merged: 11A or newer.

## Shape
- `alpha10/` = copy of `alpha09/` (outer page: GameCore, save, screen) plus
  - `game.js`: economy (`EFTrade.make` with the GameCore adapter), one clock, one save, migration.
  - `world10.js` (inside the world page): widened country, region, building places, drawing of the player's buildings.
  - `village.js`: the new screen parts (progressive disclosure).
  - `build.py` -> `EF-Alpha10G.html`. `alpha09/` stays as it is.
- World page sources in `tools/handover/world` change only behind flags set by the alpha10 bridge
  (camera start and range, night, nature, doors), so older pages and their tests keep their behaviour.

## Rules taken from the module documents
- `eco.advance(dt)` instead of `g.simulate`, `eco.absence(now)` instead of `g.applyOffline`, `eco.seen(now)` instead of `lastSeen =`.
- New game: region of the country, `first: true` for the first world. GameCore does not advance before `iron_mine`
  is restored; steel purchases and the works' motion are hidden until then.
- Older save: `start: 'works'`, GameCore unchanged.
- Own keys `ef-alpha10-*`; the alpha09 keys are read, never written. A damaged economy is kept and shown, never overwritten.
- Parcel works stand at the parcel's `at` (quarry with its `variant`, level ground where `levelled`). Other buildings get a
  spot from `Place` once, stored as the project's `at` in the save; never moved afterwards.
- Early-industry, environment and placeholder objects go into `site.land.objects`; a new or removed object rebuilds the view.

## Order
1 page and world, 2 economy and save, 3 graphics, 4 camera/night/nature/doors, 5 introductory path, 6 tests, pictures, video,
one full regression, private preview.
