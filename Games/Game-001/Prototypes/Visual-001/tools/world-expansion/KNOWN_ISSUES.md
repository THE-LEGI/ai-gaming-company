# Known issues and limits

- Working out a country: 1.1 s median, 2.7 s worst over 61 countries on the development machine, four running side by side (10E: 4.6 s and 35 s). A phone
  is slower (not measured). Run it once per country, outside the frame loop, and keep the result.
- The faster way search (A*) finds ways as cheap as before; where several cost the same it may take another one (19 of 31 countries differ in such ways).
- Tracks of the drawings (10A.2): over the 31 countries 109 are drawn; for 10 buildings there is no free 0.6 tile track, so none is drawn (the building
  still has its way in the placement data).
  10E.2 looked at them (31 countries): all 119 art buildings have a road route that crosses no building and no water. Only the drawn
  track from the drawing's gate is missing: `original 0 quarry; alpine 3 forestry; alpine 10 quarry, sawmill; arid 2 quarry; arid 5 quarry,
  forestry; arid 6 sawmill; arid 7 sawmill; arid 8 quarry`. A screen must not show vehicles driving from those gates.
- No country has the whole early chain inside the old picture with the real sizes. Wood or stone missing there is taken from the new land or bought
  (`../trade`). 47 of 61 countries use at least one of the two on the new land; the economy does not yet know distance or ownership of that land.
- Old placement saves: in the test 9 of 19 buildings keep their place, 5 can move, 5 find no place near; then nothing is written and the player decides.
- Arid countries have no forestry anywhere: too few trees. No trees were added to make one.
- The new land is calmer than the old: it repeats the old country's kinds and density of trees and stones, and has no new lakes, fields, villages or landmarks.
  Its hills come from the height at the old edge and its own noise; the far distance has not been worked on by hand.
- Twice the size only; no unlimited generation. Further iron deposits, ownership rules, rail traffic are data or ids, not game logic. Trade is in `../trade`.
- `kept` plots keep their borders, but a search in the wider country may put a plot that was missing inside the old picture, where it then has newly usable ground.
- The review page shows example buildings; no construction, no economy. Buildings without a drawing have an outline only.
- Not tested on a real phone.
