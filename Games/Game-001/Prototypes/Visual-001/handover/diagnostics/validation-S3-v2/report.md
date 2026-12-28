# Asset validation report

42 checks, 8 failed, 0 skipped.

| Result | Target | Check | Detail |
|---|---|---|---|
| PASS | mine_s3 | has alpha channel | mode RGBA |
| PASS | mine_s3 | opaque where painted | 96.4 % of the painted pixels are fully opaque (at least 50 %) |
| PASS | mine_s3 | transparent background | 88.5 % of the canvas is fully transparent |
| PASS | mine_s3 | stray pixels | 0 small islands with 0 px (at most 20 px); 258 nearly invisible pixels (alpha 1..8) |
| PASS | mine_s3 | colour fringe | edge pixels are on average 4 of 255 darker than the painted pixels next to them (a light fringe of more than 40 fails; a dark outline is allowed) |
| PASS | mine_s3 | edge directions | 90 % of 4799 px of long edges near an allowed direction are within 1.5 deg of it (at least 85 %); 871 px of diagonals not judged. Worst: 98 px at 28.7 deg (2.1 off 26.6) near (443,173); 87 px at 28.6 deg (2.0 off 26.6) near (444,145); 81 px at 24.7 deg (1.9 off 26.6) near (321,318); 78 px at 28.2 deg (1.6 off 26.6) near (532,421) |
| PASS | furnace_s3 | has alpha channel | mode RGBA |
| PASS | furnace_s3 | opaque where painted | 98.4 % of the painted pixels are fully opaque (at least 50 %) |
| PASS | furnace_s3 | transparent background | 83.8 % of the canvas is fully transparent |
| PASS | furnace_s3 | stray pixels | 0 small islands with 0 px (at most 20 px); 245 nearly invisible pixels (alpha 1..8) |
| PASS | furnace_s3 | colour fringe | edge pixels are on average 13 of 255 darker than the painted pixels next to them (a light fringe of more than 40 fails; a dark outline is allowed) |
| FAIL | furnace_s3 | edge directions | 61 % of 4663 px of long edges near an allowed direction are within 1.5 deg of it (at least 85 %); 2810 px of diagonals not judged. Worst: 239 px at 157.9 deg (4.5 off 153.4) near (624,315); 221 px at 157.7 deg (4.3 off 153.4) near (634,330); 200 px at 157.7 deg (4.2 off 153.4) near (625,321); 174 px at 28.5 deg (1.9 off 26.6) near (436,551) |
| PASS | depot_s3_back | has alpha channel | mode RGBA |
| PASS | depot_s3_back | opaque where painted | 99.1 % of the painted pixels are fully opaque (at least 50 %) |
| PASS | depot_s3_back | transparent background | 96.0 % of the canvas is fully transparent |
| PASS | depot_s3_back | stray pixels | 0 small islands with 0 px (at most 20 px); 1 nearly invisible pixels (alpha 1..8) |
| PASS | depot_s3_back | colour fringe | edge pixels are on average 26 of 255 darker than the painted pixels next to them (a light fringe of more than 40 fails; a dark outline is allowed) |
| FAIL | depot_s3_back | edge directions | 76 % of 1460 px of long edges near an allowed direction are within 1.5 deg of it (at least 85 %); 0 px of diagonals not judged. Worst: 192 px at 20.4 deg (6.1 off 26.6) near (423,368); 151 px at 20.5 deg (6.1 off 26.6) near (349,341) |
| PASS | depot_s3_front | has alpha channel | mode RGBA |
| PASS | depot_s3_front | opaque where painted | 98.6 % of the painted pixels are fully opaque (at least 50 %) |
| PASS | depot_s3_front | transparent background | 87.1 % of the canvas is fully transparent |
| PASS | depot_s3_front | stray pixels | 5 small islands with 5 px (at most 20 px); 158 nearly invisible pixels (alpha 1..8) |
| PASS | depot_s3_front | colour fringe | edge pixels are on average 3 of 255 lighter (white fringe) than the painted pixels next to them (a light fringe of more than 40 fails; a dark outline is allowed) |
| FAIL | depot_s3_front | edge directions | 58 % of 9933 px of long edges near an allowed direction are within 1.5 deg of it (at least 85 %); 620 px of diagonals not judged. Worst: 269 px at 20.0 deg (6.6 off 26.6) near (394,357); 265 px at 155.6 deg (2.1 off 153.4) near (590,264); 265 px at 155.6 deg (2.1 off 153.4) near (588,262); 256 px at 156.1 deg (2.7 off 153.4) near (538,213) |
| FAIL | ground_yard_stone | join left-right | step across the join is 2.70 times a normal step (at most 1.3) |
| PASS | ground_yard_stone | join top-bottom | step across the join is 0.83 times a normal step (at most 1.3) |
| PASS | ground_yard_stone | no blurred border band | detail near the border is 87 % of the detail in the middle (at least 80 %) |
| PASS | ground_yard_stone | large-area variation | brightness of 64 big blocks varies by 2.7 of 255 (2 to 14: less is flat, more shows as a repeating blotch) |
| PASS | ground_yard_stone | saturation | mean saturation 103 of 255 (at most 140) |
| PASS | ground_grass | join left-right | step across the join is 1.03 times a normal step (at most 1.3) |
| PASS | ground_grass | join top-bottom | step across the join is 0.97 times a normal step (at most 1.3) |
| PASS | ground_grass | no blurred border band | detail near the border is 98 % of the detail in the middle (at least 80 %) |
| FAIL | ground_grass | large-area variation | brightness of 64 big blocks varies by 0.7 of 255 (2 to 14: less is flat, more shows as a repeating blotch) |
| FAIL | ground_grass | saturation | mean saturation 189 of 255 (at most 140) |
| PASS | wheel_yellow | square canvas | 256x256 |
| FAIL | wheel_yellow | hub in the centre | centre of the painted area is 2.03 px from the centre of the canvas (at most 1.0) |
| FAIL | wheel_yellow | round rim | rim radius varies by 6.1 px around the wheel (at most 2.0); radius 126.1 px |
| PASS | wheel_yellow | has alpha channel | mode RGBA |
| PASS | wheel_yellow | opaque where painted | 88.9 % of the painted pixels are fully opaque (at least 50 %) |
| PASS | wheel_yellow | transparent background | 48.5 % of the canvas is fully transparent |
| PASS | wheel_yellow | stray pixels | 0 small islands with 0 px (at most 20 px); 416 nearly invisible pixels (alpha 1..8) |
| PASS | wheel_yellow | colour fringe | edge pixels are on average 37 of 255 darker than the painted pixels next to them (a light fringe of more than 40 fails; a dark outline is allowed) |
