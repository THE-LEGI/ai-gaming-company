---
title: "TASK 001 — device test checklist (owner, Galaxy A52 5G / A54 5G)"
tags: [endless-factory, task, device-test]
---
# TASK 001 — device test checklist

For the owner on the real phone. Nothing in [[TASK_001_CAMERA]] counts as phone-verified before this list is done. Note per step: **ok** / **not ok + what happened**. Phone model and browser (Chrome version) at the top.

Setup: open the preview page in Chrome, portrait, screen brightness normal, battery saver off. Menu → quality "Standard" unless a step says otherwise.

| # | Do | Expected |
|---|---|---|
| 1 | Wait 5 s at 100 %. | Picture moves smoothly, status line "100 % · Übersicht". |
| 2 | Two fingers on the warehouse roof, spread slowly to the limit. | The roof point stays under the fingers. Roof fades between 150 and 175 %, inside visible above. Stops at exactly 300 %, no bounce. |
| 3 | At 300 % keep the fingers down, pinch together a little. | Zoom falls at once, no dead travel. |
| 4 | Pinch in and out quickly 5 times. | No black or empty picture, no jump, no flicker of the roof. |
| 5 | At about 250 %: drag with one finger in all directions, then hard against each edge. | Picture follows the finger 1:1, stops at the edge without bouncing, follows again at once. |
| 6 | While pinching, put a third finger on the screen. | Nothing jumps; the pinch goes on. |
| 7 | Pinch with two fingers, lift one, keep moving the other. | No jump; the picture now pans. |
| 8 | Double tap the mine. Double tap again. | Camera drives to the mine and opens it; second double tap returns to the view before. |
| 9 | Double tap on river, meadow, road. | Nothing opens, camera does not move. |
| 10 | Spread two fingers on open meadow. | Zooms; no building opens; status line shows no building. |
| 11 | Tap + three times, − once, then reset (⟲). | Each tap reacts at once; reset returns to 100 %. |
| 12 | Zoom to about 200 % on the warehouse. **While both fingers are still on the screen, rotate the phone** to landscape. Lift the fingers. Wait one second. Tap +, then "Menü". | Zoom and place are kept. + reacts. The menu opens. (This was the reported defect.) |
| 13 | Rotate back to portrait. | Same zoom, same building in the middle. |
| 14 | Start a pinch and let the gesture end on the "Menü" or + button. | The button is **not** pressed. |
| 15 | Zoom in while the truck is being loaded; watch 30 s. | Loading continues without restart; counters do not jump. |
| 16 | Menu → weather rain, then snow; time night. Zoom in and out each time. | Picture complete in every frame. |
| 17 | Menu → quality "Niedrig", then "Hoch": repeat steps 2 and 5. | Works in each; note which feels smooth. |
| 18 | Zoom to 250 %, press the home button, wait 10 s, return to the browser. | Same view, runs on. |
| 19 | Zoom and pan continuously for 2 minutes. | No growing stutter; phone not unusually hot. |
| 20 | Phone setting "Remove animations" on (Accessibility), reload, tap +, pinch across 160 %. | Camera jumps without animation; roof switches in one step. Then switch the setting off again. |

Also report: does the ground look soft or blocky **while** the fingers move (short softness is expected; it should be sharp within a fraction of a second after stopping)?
