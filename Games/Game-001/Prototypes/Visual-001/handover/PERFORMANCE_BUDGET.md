# Performance budget

Target devices: Samsung Galaxy A52 5G (Snapdragon 750G) and Galaxy A54 5G (Exynos 1380); both have 1080 px wide 120 Hz
screens (public specifications, not measured by us). **No measurement on a real phone exists yet.** Everything marked
"measured" below comes from headless desktop Chromium without a graphics card, at 412 x 915 px with device scale 2.625,
level 40; "CPU/4" means the browser's CPU slowed four times as a rough stand-in for a mid-range phone. These numbers
show relations, not phone performance.

## Budgets

| What | LOW | STANDARD | HIGH | Status |
|---|---|---|---|---|
| Target picture rate | stable 30 /s | 60 /s | 60 /s | target |
| Time between pictures, average | ≤ 33.4 ms | ≤ 16.7 ms | ≤ 16.7 ms | target |
| Time between pictures, 95 % of frames | ≤ 36 ms | ≤ 20 ms | ≤ 20 ms | target |
| Pictures slower than 34 ms | ≤ 1 % | ≤ 1 % | ≤ 2 % | target |
| Own drawing work per picture (JavaScript) | ≤ 4 ms avg, ≤ 10 ms max | ≤ 4 ms, ≤ 10 ms | ≤ 5 ms, ≤ 12 ms | target |
| Canvas resolution (of device pixels) | 1.25x | 2x | up to 2.625x | implemented |
| Automatic resolution reduction | down to 55 % | down to 55 % | down to 55 % | implemented; now redraws at once and settles after one up-down swing |
| Particles at once | ≤ 40 | ≤ 120 | ≤ 200 | target |
| Empty pictures shown | 0 | 0 | 0 | tested: 0 in 7 size changes |
| Pictures drawn while hidden | 0 | 0 | 0 | implemented (drawing stops when the page is hidden) |

| What | Budget | Status |
|---|---|---|
| Decoded picture memory, normal play | ≤ 48 MiB | estimate, see below |
| Decoded picture memory, hard limit (during a stage change) | ≤ 64 MiB | estimate |
| JavaScript heap | ≤ 32 MB | measured 4 to 10 MB |
| First picture after start | ≤ 400 ms on the phone | measured 185 to 263 ms with pictures, 74 to 117 ms code-drawn (desktop) |
| Decoding one more picture | never blocks a frame longer than 34 ms (decode off the main thread, then swap) | rule for the implementation |
| Prototype file | ≤ 1 MB | **exceeded since TASK-003: measured 1,582,918 bytes** (world page 1,034,160 bytes; mine pack 428,036 bytes before base64). Budget not changed; owner decision pending (docs K-030). Before TASK-003: 936,366 bytes |
| Level-40 mine as runtime pack (TASK-003: fixed building, 25 occluder layers, parts, masks, ground; 2x, WebP q90) | — | measured 428,036 bytes; 1x q80 would be 246,946 bytes. Decoded up to 41 MB with graded copies. Drawing with forced rasterising: about 2.1 ms at 100 %, 7.7 ms at 300 % (headless desktop; target 4 ms not met at 300 %, docs K-031) |
| One building stage (back + front, WebP quality 90 to 95) | ≤ 250 KB | measured 5 to 31 KB per layer today (WebP quality 95) |
| All building pictures (3 x 5 stages with masks) | ≤ 5 MB added to the app | estimate |
| Battery | ≤ 4 % in 15 minutes at STANDARD, 50 % brightness | target, not measurable here |
| Heat | no drop of the picture rate after 15 minutes; device warm, not hot | target, not measurable here |

## Memory estimate

One 1024 x 1024 RGBA picture needs 4.0 MiB decoded, whatever its file size.

* 3 buildings x 2 layers = 24 MiB if stored as delivered.
* The build step crops every layer to its painted rectangle and remembers the offset. On the current pictures the painted
  rectangle is 6 to 26 % of the canvas (measured); the template envelopes are larger, so expect 25 to 40 %: about 6 to 10 MiB
  instead of 24. (Estimate; cropping is planned, not implemented.)
* Masks: 8-bit, loaded only when needed (snow in snow, lights at night), stored at half resolution: 0.25 MiB each as a
  single channel, 1 MiB if the browser keeps them as RGBA.
* Parts: all 16 fit into one 1024 x 1024 atlas: 4 MiB. Ground: 2 x 1 MiB. Pre-rendered ground layer of the scene: about 4 to 8 MiB
  depending on the canvas size.
* During a stage change the old and the new layers of one building exist together: + 4 to 8 MiB for about one second.

## Measured (desktop, simulated; pictures vs. code-drawn, pictures per second)

| Profile | Full speed | CPU/4 |
|---|---|---|
| LOW, calm scene | 30.0 vs 30.0 | 30.0 vs 30.0 |
| LOW, rain at night, high production | 30.0 vs 30.0 | 29.8 vs 28.4 |
| STANDARD, calm | 60.0 vs 60.0 | 19.6 vs 27.4 |
| STANDARD, heavy | 59.8 vs 60.0 | 17.7 vs 16.9 |
| HIGH, calm | 42.9 vs 54.4 | 11.1 vs 10.2 |
| HIGH, heavy | 42.8 vs 53.0 | 10.2 vs 10.9 |

Own drawing work: 0.7 to 1.1 ms at full speed, 3.1 to 5.4 ms at CPU/4. Most of the frame time is the browser's software
rasteriser filling pixels, which a phone's graphics chip does differently. Conclusion that can be drawn: the scene's own work
fits the budget; whether 60 pictures per second hold on the phones is **unknown** until measured there.

## How to measure on the phone (owner)

1. Open the preview. Gear → "Messwerte im Bild" → "An".
2. Read the first number ("Bilder/s") after one minute with "Gebäudebilder: Gemalt" and again with "Vom Programm";
   note also the value after "Auflösung ×" (below 1 means the phone could not keep up at full resolution).
3. For heat and battery: play 15 minutes, note the battery percentage before and after and whether "Bilder/s" fell.
