# Alpha 10G.4: performance audit (Claude 2)
Measured with `tests/perf-game.cjs`: headless Chromium, processor slowed 4x, 412x915 at 2.625. An emulation, not a phone; canvas is drawn in software.
Pages: 10G.1 as tested on Android (blob 262bfd05), `eee4943` rebuilt, and this branch. Saved game: alpine 6 after 2 h.

## Measured (medians)
| | before (eee4943) | after |
|---|---|---|
| New game, until playable (3 runs) | 37.7 s | 27.2 s |
| New game, longest freeze (3 runs) | 24.5 s | 14.6 s |
| Saved game, until playable (5 runs) | 17.2 s | 17.2 s |
| widen + region in Node, 8 countries | 19.3 s | 16.1 s (gen. results identical) |
| Pictures per second while playing | 7-13 | 6-10 (unchanged) |
| JS memory, 5 min play | | 21.5 -> 26.3 MB |
| Save size 2 h / 10 h of play | 20 KB / 20 KB | same |
10G.1 itself: new 31-35 s with a freeze of 20-23 s, saved 17-19 s with about 4 s. Single runs vary by +-30 %.

## Changed (same answers, fewer sums)
- `sites.js`: the dear quarry level check is asked last; shore search sorts only places with water.
- `place.js`/`ground.js`: square heights and house squares of a plot are kept.
- `expand.js`: ways far from a point are skipped; no hill noise on a way.

## For Claude 1 (shared files, not changed), largest first
1. Drawing while playing: `handover/world/landview.js` `over_` redraws every object in front of each moving thing in every picture; about 57 % of the
   processor time of steady play (profile of 10G.1). Keep those front objects as a bitmap per moving thing, renewed only on camera or light change.
2. World preparation runs in one block on the main thread (`alpha10/world10.js` `settled`, `regionOf`). `widen` and `region` use no page: run them in
   a Web Worker, or keep the region of a seed with the save. Until then show that the game is working.
3. First ground drawing (`buildGround`, about 5 s in the emulation): draw in pieces across pictures.
4. Pictures while nothing is touched: limit to 30 per second, pause under full-screen lists (phone heat and battery).
5. `handover/world/site.js` `height`/`distLine`: skip roads whose frame is far (as done in `expand.js`).
## Open
- Not measured on a phone. The freeze of a new game is still long. Memory after an hour of play and canvas memory not measured.
- Economy steps and saving were not a noticeable cost (render and tick about 5 % while playing); not changed.
