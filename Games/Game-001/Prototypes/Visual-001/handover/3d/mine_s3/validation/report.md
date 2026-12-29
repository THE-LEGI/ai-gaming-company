# Asset validation report

27 checks, 0 failed, 0 skipped.

| Result | Target | Check | Detail |
|---|---|---|---|
| PASS | mine_s3_back | canvas size | is 1024x1024, must be 1024x1024 |
| PASS | mine_s3_back | has alpha channel | mode RGBA |
| PASS | mine_s3_back | opaque where painted | 82.9 % of the painted pixels are fully opaque (at least 50 %) |
| PASS | mine_s3_back | transparent background | 91.1 % of the canvas is fully transparent |
| PASS | mine_s3_back | stray pixels | 0 small islands with 0 px (at most 20 px); 0 nearly invisible pixels (alpha 1..8) |
| PASS | mine_s3_back | colour fringe | edge pixels are on average 3 of 255 lighter (white fringe) than the painted pixels next to them (a light fringe of more than 40 fails; a dark outline is allowed) |
| PASS | mine_s3_back | edge directions | 91 % of 2256 px of long edges near an allowed direction are within 1.5 deg of it (at least 85 %); 0 px of diagonals not judged. Worst: 124 px at 66.3 deg (1.6 off 64.7) near (593,351); 84 px at 135.0 deg (5.7 off 129.3) near (562,286) |
| PASS | mine_s3_front | canvas size | is 1024x1024, must be 1024x1024 |
| PASS | mine_s3_front | has alpha channel | mode RGBA |
| PASS | mine_s3_front | opaque where painted | 70.2 % of the painted pixels are fully opaque (at least 50 %) |
| PASS | mine_s3_front | transparent background | 97.2 % of the canvas is fully transparent |
| PASS | mine_s3_front | stray pixels | 0 small islands with 0 px (at most 20 px); 0 nearly invisible pixels (alpha 1..8) |
| PASS | mine_s3_front | colour fringe | edge pixels are on average 3 of 255 darker than the painted pixels next to them (a light fringe of more than 40 fails; a dark outline is allowed) |
| PASS | mine_s3_front | edge directions | 88 % of 2056 px of long edges near an allowed direction are within 1.5 deg of it (at least 85 %); 599 px of diagonals not judged. Worst: 66 px at 83.9 deg (2.5 off 81.4) near (524,498); 64 px at 84.6 deg (3.2 off 81.4) near (542,573); 61 px at 84.4 deg (3.0 off 81.4) near (530,555); 61 px at 87.2 deg (2.8 off 90.0) near (547,555) |
| PASS | mine_s3 | inside envelope | 0 painted pixels lie outside the envelope (+6 px), at most 0.5 % |
| PASS | mine_s3 | uses the envelope | painted area is 40 % of the envelope (a much smaller share means wrong scale or position) |
| PASS | mine_s3 | keep open: cage window | 40 % covered by the front layer (at most 45 %) |
| PASS | mine_s3 | keep open: hopper opening | 11 % covered by the front layer (at most 20 %) |
| PASS | mine_s3 | keep open: sheaves | 0 % covered by the front layer (at most 30 %) |
| PASS | mine_s3 | no slits between layers | 0 px in 0 slit lines of 5 px or more between the back and the front layer (at most 60 px); 51 single gap pixels ignored |
| PASS | mine_s3 | mask lights size | is 1024x1024 |
| PASS | mine_s3 | mask lights on the picture | 0 of 1030 white pixels lie outside the painted building |
| PASS | mine_s3 | mask snow size | is 1024x1024 |
| PASS | mine_s3 | mask snow on the picture | 0 of 25352 white pixels lie outside the painted building |
| PASS | mine_s3 | mask gloss size | is 1024x1024 |
| PASS | mine_s3 | mask gloss on the picture | 0 of 3878 white pixels lie outside the painted building |
| PASS | mine_s3 | connection places | all 14 within 3 px |
