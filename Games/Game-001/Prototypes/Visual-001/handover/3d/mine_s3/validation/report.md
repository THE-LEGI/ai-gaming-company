# Asset validation report

27 checks, 0 failed, 0 skipped.

| Result | Target | Check | Detail |
|---|---|---|---|
| PASS | mine_s3_back | canvas size | is 1024x1024, must be 1024x1024 |
| PASS | mine_s3_back | has alpha channel | mode RGBA |
| PASS | mine_s3_back | opaque where painted | 82.7 % of the painted pixels are fully opaque (at least 50 %) |
| PASS | mine_s3_back | transparent background | 91.1 % of the canvas is fully transparent |
| PASS | mine_s3_back | stray pixels | 0 small islands with 0 px (at most 20 px); 0 nearly invisible pixels (alpha 1..8) |
| PASS | mine_s3_back | colour fringe | edge pixels are on average 5 of 255 lighter (white fringe) than the painted pixels next to them (a light fringe of more than 40 fails; a dark outline is allowed) |
| PASS | mine_s3_back | edge directions | 96 % of 2938 px of long edges near an allowed direction are within 1.5 deg of it (at least 85 %); 0 px of diagonals not judged. Worst: 116 px at 66.3 deg (1.6 off 64.7) near (591,347) |
| PASS | mine_s3_front | canvas size | is 1024x1024, must be 1024x1024 |
| PASS | mine_s3_front | has alpha channel | mode RGBA |
| PASS | mine_s3_front | opaque where painted | 67.5 % of the painted pixels are fully opaque (at least 50 %) |
| PASS | mine_s3_front | transparent background | 97.3 % of the canvas is fully transparent |
| PASS | mine_s3_front | stray pixels | 0 small islands with 0 px (at most 20 px); 0 nearly invisible pixels (alpha 1..8) |
| PASS | mine_s3_front | colour fringe | edge pixels are on average 3 of 255 lighter (white fringe) than the painted pixels next to them (a light fringe of more than 40 fails; a dark outline is allowed) |
| PASS | mine_s3_front | edge directions | 100 % of 2059 px of long edges near an allowed direction are within 1.5 deg of it (at least 85 %); 606 px of diagonals not judged. Worst: none |
| PASS | mine_s3 | inside envelope | 0 painted pixels lie outside the envelope (+6 px), at most 0.5 % |
| PASS | mine_s3 | uses the envelope | painted area is 40 % of the envelope (a much smaller share means wrong scale or position) |
| PASS | mine_s3 | keep open: cage window | 44 % covered by the front layer (at most 45 %) |
| PASS | mine_s3 | keep open: hopper opening | 14 % covered by the front layer (at most 20 %) |
| PASS | mine_s3 | keep open: sheaves | 0 % covered by the front layer (at most 30 %) |
| PASS | mine_s3 | no slits between layers | 5 px in 1 slit lines of 5 px or more between the back and the front layer (at most 60 px); 44 single gap pixels ignored |
| PASS | mine_s3 | mask lights size | is 1024x1024 |
| PASS | mine_s3 | mask lights on the picture | 0 of 973 white pixels lie outside the painted building |
| PASS | mine_s3 | mask snow size | is 1024x1024 |
| PASS | mine_s3 | mask snow on the picture | 0 of 23415 white pixels lie outside the painted building |
| PASS | mine_s3 | mask gloss size | is 1024x1024 |
| PASS | mine_s3 | mask gloss on the picture | 0 of 3561 white pixels lie outside the painted building |
| PASS | mine_s3 | connection places | all 14 within 3 px |
