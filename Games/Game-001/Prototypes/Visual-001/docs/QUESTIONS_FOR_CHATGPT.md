---
title: "TASK-003a — questions for the reviewer"
tags: [endless-factory, review]
---
# QUESTIONS_FOR_CHATGPT — TASK-003a

Each question gives the facts, the options and a recommendation. Nothing below was decided silently; the delivered build does what is marked "now".

**Q1. Older factory picture as first screen of the app page.** Facts: it is a counter diagram with its own small simulation, shares no geometry with the audited world, and opens first; goods jump 0.45–3.96 tiles between places (K-047). Options: A keep it (now). B open the world page first and move the older picture behind a menu entry or retire it. Recommendation: B.

**Q2. Throughput of the mine.** Facts: the ram now waits for the landed cage and leaves before the cage does. Over 20 runs of 600 s the mine raises 4.5 % less ore in total (worst pair 10.3 %), 3.7 % fewer castings (worst 10.4 %), nothing is lost; at the slowest setting one truck load of 8 leaves after the 600 s mark at stages 1 and 3. Prototype only; the published game and its economy are untouched. Options: A accept (now). B speed up cage or ram to win the 1.9 s back, which changes approved motion values. Recommendation: A until the economy is connected to this simulation.

**Q3. Blueprint buttons on very low screens.** Facts: 48 px from 560 px page height, 32 px below; larger ones push the drawing under the 150 px an existing check requires. Options: A keep (now). B 44 px with a scrolling button bar and a smaller drawing. Recommendation: A, it is a test page.

**Q4. Engine house of the level-40 mine.** Facts: two far walls and a roof strip, open to the camera by design; the strip is now carried. Options: A keep the open shelter (now). B a closed house whose near walls and roof are cut away in the inspection view. Recommendation: B, together with the final art of the mine.

**Q5. Charging hopper at the furnace.** (Answered in ALPHA 09A: option B is built.) Facts: the conveyor head now stands above it. Its lumps no longer enter each other or the walls, but springs still draw them to five prescribed places, and its feed gate is not drawn (K-051, K-053). Options: A leave for TASK-004 (now). B give it the free heap of the mine hopper and draw the gate. Recommendation: B inside TASK-004 (furnace).

**Q6. Casting on the slide plate.** (Answered in ALPHA 09A: option B is built.) Facts: one corner enters the plate by up to 0.029 tiles for a few steps when it lands and at the knee to the table (K-052). Options: A accept (now). B corner-accurate contact, which changes landing times and needs a new trace. Recommendation: B with the casting line in TASK-004.

**Q7. Through road and truck.** Facts: road 3 m wide with a centre line, truck 2.4 m wide on that line. Options: A remove the centre line (single-track works road). B widen the road to about 3.3 tiles and drive on the right. Recommendation: A now, B only with a new site plan. Not changed yet, because the truck and its lane are approved.

**Q8. Crossing between west and east yard.** Facts: the only link led through the casting machine and is closed. Options: A two separate parts (now). B a footbridge or marked crossing as a new object. Recommendation: A.

**Q9. Mine hopper outlet.** Facts: the outlet (0.30 x 0.30) is wider than two lumps, so one slide plate cannot let out one lump and hold the rest. Now: the other lumps are carried at the level of the plate while it is away, without real support for that time (K-046). Options: A accept as stylisation (now). B narrower outlet in the model. C a second gate. Recommendation: B. If A: the knocker that shakes a hanging lump loose exists only in the simulation; may it get a visible part?

**Q10. Landscape layout of the app shell.** Facts: held sideways the picture was a 120 px strip and 0–1 buy buttons were visible; a two-column layout below 520 px height was added. Is landscape a supported use? If not, the rule can be removed as one block.

**Q11. Which gate did the owner mean?** The four candidates of the brief are separate objects with their own checks: Schachtsperre `mine.s3.bank_gate`, Entladeklappe `mine.s3.tub_end_door`, Trichterschieber `mine.s3.gate_plate`, Maschinenhauswand `mine.s3.engine_house_wall`. The owner can point at a number with `#ids=1` or in `registry/INDEX.de.md`.

**Q12. Next step proposed by the owner: draw only what can be seen.** Idea: skip what is outside the frame or completely hidden behind a building, give the zoomed area priority, keep the simulation running for everything, no visible difference. Facts: the mine pack already skips parts outside the frame; buildings, people and machines do not. Not started, because the brief keeps the rendering pipeline stable this round. Recommendation: a small task of its own with a pixel comparison (skipping on against off, 0 differing pixels) as acceptance test and timings at 100, 250 and 300 %.
