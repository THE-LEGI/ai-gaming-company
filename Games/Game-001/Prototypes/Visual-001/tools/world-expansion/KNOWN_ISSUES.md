# Known issues and limits

- Working out a country takes seconds, in some lowland countries over half a minute on a desktop core; a phone is slower (not measured on a device). It should run
  once per country, outside the frame loop (worker or prepared), and be kept.
- No country has the whole early chain inside the old picture with the real sizes; 20 of 31 need trade for at least one good even with the new land (CAPACITY.md).
- Arid countries have no forestry anywhere: too few trees. No trees were added to make one.
- The new land is calmer than the old: it repeats the old country's kinds and density of trees and stones, and has no new lakes, fields, villages or landmarks.
  Its hills come from the height at the old edge and its own noise; the far distance has not been worked on by hand.
- Twice the size only; no unlimited generation. Further iron deposits, ownership rules, trade, rail traffic are data or ids, not game logic.
- `kept` plots keep their borders, but a search in the wider country may put a plot that was missing inside the old picture, where it then has newly usable ground.
- Placement saves written with the provisional sizes (10D.1) are refused whole if a building no longer fits with the real size. No shipped game has such saves.
- The review page shows example buildings; no construction, no economy. Buildings without a drawing have an outline only.
- Not tested on a real phone.
