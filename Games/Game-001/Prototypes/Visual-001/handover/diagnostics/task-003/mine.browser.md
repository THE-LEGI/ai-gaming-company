# Mine of levels 40 to 59 on the world page: browser test

65 of 65 checks passed, 96 s, headless desktop browser (no device).

| result | check | measured |
|---|---|---|
| ok | registration: zoom 100 %: every moving part is drawn where the simulation has it (limit 3 source px) | worst 0.95 px (bankGateTip in phase ramBack); 48 instants, 10 phases, cage z -1.25..2.04 |
| ok | registration: zoom 250 %: every moving part is drawn where the simulation has it (limit 3 source px) | worst 0.95 px (bankGateTip in phase ramBack); 48 instants, 10 phases, cage z -1.25..2.04 |
| ok | registration: zoom 300 %: every moving part is drawn where the simulation has it (limit 3 source px) | worst 0.95 px (bankGateTip in phase ramBack); 48 instants, 10 phases, cage z -1.25..2.04 |
| ok | registration: zoom 100 %, reduced motion: every moving part is drawn where the simulation has it (limit 3 source px) | worst 0.95 px (bankGateTip in phase ramBack); 48 instants, 10 phases, cage z -1.25..2.04 |
| ok | registration: zoom 250 %, reduced motion: every moving part is drawn where the simulation has it (limit 3 source px) | worst 0.95 px (bankGateTip in phase ramBack); 48 instants, 10 phases, cage z -1.25..2.04 |
| ok | registration: zoom 300 %, reduced motion: every moving part is drawn where the simulation has it (limit 3 source px) | worst 0.95 px (bankGateTip in phase ramBack); 48 instants, 10 phases, cage z -1.25..2.04 |
| ok | connectivity: zoom 100 %: rope ends lie on drum, sheaves, cage hanger and counterweight; hose ends on fitting and cylinder port (limit 1.5 source px, 36 instants) | worst 0.00 px (rope2 end on counterweight top (drawn part) in phase tip) |
| ok | connectivity: zoom 100 %: every rope is one unbroken chain: fixed end, turns, span, arc in the groove, hanging part (gap limit 1 source px) | largest gap 0.000 px |
| ok | connectivity: zoom 200 %: rope ends lie on drum, sheaves, cage hanger and counterweight; hose ends on fitting and cylinder port (limit 1.5 source px, 36 instants) | worst 0.00 px (rope2 end on counterweight top (drawn part) in phase unseat) |
| ok | connectivity: zoom 200 %: every rope is one unbroken chain: fixed end, turns, span, arc in the groove, hanging part (gap limit 1 source px) | largest gap 0.000 px |
| ok | connectivity: zoom 300 %: rope ends lie on drum, sheaves, cage hanger and counterweight; hose ends on fitting and cylinder port (limit 1.5 source px, 36 instants) | worst 0.00 px (rope2 end on counterweight top (drawn part) in phase ramOut) |
| ok | connectivity: zoom 300 %: every rope is one unbroken chain: fixed end, turns, span, arc in the groove, hanging part (gap limit 1 source px) | largest gap 0.000 px |
| ok | connectivity on the canvas: rope pixels at the cage hanger at every instant (marker view, occluders off) | 28/28 |
| ok | connectivity on the canvas: rope pixels at the counterweight top at every instant | 28/28 |
| ok | connectivity on the canvas: rope 1 comes out from behind the drum barrel, rope 2 leaves the underside of the drum | rope 1 28/28, rope 2 28/28 |
| ok | connectivity on the canvas: rope pixels on both sides of both sheaves | 28/28 |
| ok | connectivity on the canvas: at least 70 % of each span between drum and sheave is visible rope (the rest is behind the drum barrel and the near sheave) | smallest share 78 % |
| ok | connectivity on the canvas: with the cradle down, hose pixels at the fixed fitting of both hoses and at least 70 % of each hose visible (the tilted cradle and tub stand in front of them) | 44/44; smallest visible share with the cradle down 76 % |
| ok | no clock of its own: with the simulation standing, two frames 0.35 s apart are identical around the mine | 0 changed pixels |
| ok | movement on the canvas: the cage picture moves by the travel of the simulation | cage moved -0.25 tiles: drawn 18.56 px, expected 18.56 px; 12560 changed pixels at the cage |
| ok | rotation: sheaves and drum turn in the sense of the simulation, the two sheaves against each other, by rope travel / radius | sheave 1 -0.56 rad (sim -0.56), sheave 2 0.56 (sim 0.56), drum -0.83 (sim -0.83), rope -0.25 tiles, turns on the drum -0.13 |
| ok | speed 1 of 4: registration, connections and every ore lump drawn exactly once | registration 1.08 px, connections 0.00 px, up to 11 lumps in a frame, 0 drawn twice |
| ok | speed 2 of 4: registration, connections and every ore lump drawn exactly once | registration 0.48 px, connections 0.00 px, up to 12 lumps in a frame, 0 drawn twice |
| ok | speed 3 of 4: registration, connections and every ore lump drawn exactly once | registration 0.76 px, connections 0.00 px, up to 13 lumps in a frame, 0 drawn twice |
| ok | speed 4 of 4: registration, connections and every ore lump drawn exactly once | registration 0.76 px, connections 0.00 px, up to 13 lumps in a frame, 0 drawn twice |
| ok | stopped loaded belt: the belt comes to rest with its load, every lump is drawn exactly once, nothing moves in the picture | 3 lumps on the standing belt, 3 drawn; everything at rest 5 s after the stop, then 0 changed pixels in 0.5 s; registration 0.00 px |
| ok | restart under load: after the stop the plant runs on, registration and connections hold, no lump twice | registration 0.00 px, connections 0.00 px |
| ok | blocked hopper: with the slide gate shut the hopper fills and the cage waits at the bank with a full tub; picture stays registered | phase "wait", 8 lumps drawn in the tub, 12 in the hopper (capacity 16); registration 0.00 px |
| ok | blocked hopper released: the cycle goes on through tipping, registration and connections hold, no lump twice | registration 1.24 px (bankGateTip in phase ramBack), 12 phases |
| ok | mixed stages: "stage=1&mine=40" gives stages [2,0,0]; the mine is drawn from the pack and registered | registration 0.58 px, connections 0.00 px |
| ok | mixed stages: "stage=2&mine=45" gives stages [2,1,1]; the mine is drawn from the pack and registered | registration 0.58 px, connections 0.00 px |
| ok | mixed stages: "stage=4&mine=59" gives stages [2,3,3]; the mine is drawn from the pack and registered | registration 0.58 px, connections 0.00 px |
| ok | mixed stages: "stage=5&mine=40" gives stages [2,4,4]; the mine is drawn from the pack and registered | registration 0.58 px, connections 0.00 px |
| ok | mixed stages: "stage=3&mine=20" gives stages [1,2,2]; the mine is drawn the previous way | no pack drawing |
| ok | mixed stages: "stage=3&mine=60" gives stages [3,2,2]; the mine is drawn the previous way | no pack drawing |
| ok | mixed stages: "stage=3" gives stages [2,2,2]; the mine is drawn from the pack and registered | registration 0.58 px, connections 0.00 px |
| ok | mixed stages: "stage=2" gives stages [1,1,1]; the mine is drawn the previous way | no pack drawing |
| ok | camera motion: while panning and zooming every frame is registered and connected (same camera transform as the scene) | 140 frames, registration 1.05 px, connections 0.00 px, picture levels used: 1 and 2x |
| ok | inspection view: opens at the mine at 300 % and closes again, five times after the first | reveal in/out: 1.00 0.00 1.00 0.00 1.00 0.00 1.00 0.00 1.00 0.00 1.00 0.00 |
| ok | inspection view: five more times in and out create no further pictures and no further cached copies | cached pictures 18.9 MB after the first time and 18.9 MB after the sixth; copies built 2 and 3; 12 canvases |
| ok | level 39 starts with the previous drawing of the mine |  |
| ok | level change to 40 in the running plant: same simulation object, no reset, mine stage 2, pack drawing registered, cycle goes on | stages [2,2,2], event restage 1->2, 9 phases in 36 s, registration 0.57 px |
| ok | level change to 39 in the running plant: same simulation object, no reset, mine stage 1, previous drawing, cycle goes on | stages [1,2,2], event restage 2->1, 10 phases in 36 s |
| ok | level change to 40 in the running plant: same simulation object, no reset, mine stage 2, pack drawing registered, cycle goes on | stages [2,2,2], event restage 1->2, 9 phases in 36 s, registration 0.79 px |
| ok | level change to 59 in the running plant: same simulation object, no reset, mine stage 2, pack drawing registered, cycle goes on | stages [2,2,2], 10 phases in 36 s, registration 1.07 px |
| ok | level change to 60 in the running plant: same simulation object, no reset, mine stage 3, previous drawing, cycle goes on | stages [3,2,2], event restage 2->3, 11 phases in 36 s |
| ok | level change to 59 in the running plant: same simulation object, no reset, mine stage 2, pack drawing registered, cycle goes on | stages [2,2,2], event restage 3->2, 9 phases in 36 s, registration 0.63 px |
| ok | level change to 60 in the running plant: same simulation object, no reset, mine stage 3, previous drawing, cycle goes on | stages [3,2,2], event restage 2->3, 9 phases in 36 s |
| ok | level change to 40 in the running plant: same simulation object, no reset, mine stage 2, pack drawing registered, cycle goes on | stages [2,2,2], event restage 3->2, 10 phases in 36 s, registration 0.00 px |
| ok | fault controls: the clean run passes all five checks | registration 0.48 px, rotation right, connections 0.00 px, 25 occluder layers, 0 lumps twice |
| ok | fault "drift" through the hash is detected | registration 4.00 px, rotation right, connections 4.32 px (rope2 arc in groove (drawn sheave) in phase up), 25 occluder layers, 0 lumps twice |
| ok | fault "drift" through EFWorldPage.setFault is detected | registration 4.00 px, rotation right, connections 4.32 px (rope2 arc in groove (drawn sheave) in phase up), 25 occluder layers, 0 lumps twice |
| ok | fault "wrongRotation" through the hash is detected | registration 0.48 px, rotation wrong, connections 0.00 px, 25 occluder layers, 0 lumps twice |
| ok | fault "wrongRotation" through EFWorldPage.setFault is detected | registration 0.48 px, rotation wrong, connections 0.00 px, 25 occluder layers, 0 lumps twice |
| ok | fault "detachedRope" through the hash is detected | registration 0.48 px, rotation right, connections 127.33 px (rope1 end on cage hanger (drawn part) in phase below), 25 occluder layers, 0 lumps twice |
| ok | fault "detachedRope" through EFWorldPage.setFault is detected | registration 0.48 px, rotation right, connections 127.33 px (rope1 end on cage hanger (drawn part) in phase below), 25 occluder layers, 0 lumps twice |
| ok | fault "noFront" through the hash is detected | registration 0.48 px, rotation right, connections 0.00 px, 0 occluder layers, 0 lumps twice |
| ok | fault "noFront" through EFWorldPage.setFault is detected | registration 0.48 px, rotation right, connections 0.00 px, 0 occluder layers, 0 lumps twice |
| ok | fault "duplicateLoad" through the hash is detected | registration 0.99 px, rotation right, connections 0.00 px, 25 occluder layers, 8 lumps twice |
| ok | fault "duplicateLoad" through EFWorldPage.setFault is detected | registration 0.99 px, rotation right, connections 0.00 px, 25 occluder layers, 8 lumps twice |
| ok | offline: with every address other than the file itself blocked the page starts and draws the mine from the pack | 5 pictures decoded before the page object existed |
| ok | offline: the page asks for nothing outside its own file (all runs of this test) | 0 requests, 0 resource entries, 0 tags with an outside source |
| ok | the built page contains no fetch, XMLHttpRequest, storage, outside script or stylesheet | 1013 KB |
| ok | no page error and no console error in any run |  |
| ok | the whole test takes less than 10 minutes | 96 s |

```
REGISTRATION, worst error per part over one cycle at 300 % (source px):
  cage             0.00
  counterweight    0.00
  tubPivot         0.00
  ramHead          0.00
  cylinderBase     0.00
  cylinderEye      0.00
  cradlePivot      0.00
  bankGateHinge    0.00
  bankGateTip      0.95
  sheave1          0.00
  sheave2          0.00
  drum             0.00
  brakeDisc        0.00
  gatePlate        0.00
  keps_nTip        0.00
  keps_pTip        0.00

ROPES ON THE CANVAS (marker view, occluder layers off): 41 samples along rope 1 span, rope 1 hanging, rope 2 span, rope 2 hanging; # = rope pixel found
  zoom 1 up       .##############################.....##..# #.####################################### #######################################.. ...######################################
  zoom 1 below    .##############################.##..##..# #.####################################### #######################################.. ....#####################################
  zoom 1 unseat   .##############################.##..##..# #....#################################### #######################################.. ..#################################......
  zoom 3 ramOut   .##############################.#...##... #....#################################### ######################################... #.#################################......
  zoom 3 up       .##############################.##..##... #..###################################### #.####################################... #..######################################
  zoom 3 below    .##############################.##..##... #.####################################### #.####################################... #...#####################################

```
