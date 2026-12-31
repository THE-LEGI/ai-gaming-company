# Failed runs of ALPHA 08C, kept as they came

| Log | What was found | Result |
|---|---|---|
| `landscape.browser-<size>.run1.txt` (four sizes) | Part `light`: back at the factory at once after choosing another light, one or two pictures were seen half painted. | Real fault, corrected in `bridge.js` (D-073). The check also counted ground tiles outside the picture; it now looks at the view only and, more strictly, at the opacity of the picture. |
| `landscape.browser-360x740.run2.txt` | Part `memory`: 29 instead of 15 pictures after twelve changes of the landscape. The run fell into the sunrise of the game's clock (8:47): the working pictures of a new light, up to about 5 MB, were counted; they are gone a moment later. | No leak. The check now fixes the daylight; the limits are unchanged. A page with a planted leak still fails (38 to 130 MB). |
| `landscape.browser-fail.before-pause.txt` | Part `fail`: the settings did not open. The page ignores a second tap on the gear within 400 ms; the test tapped too early on a busy computer. | Test: 450 ms pause. |
| `progress.ui.browser-first.before-correction.txt` | Part `first`: the first picture differed by up to 49 levels, because the cage of the mine went past the headframe while the storage answered late. Also on the page of 08A. | Test: the works stand still during the comparison; the limit (45) is unchanged. A planted fault gives 218 and fails. |

The rope check (K-072, K-092) has its own numbers in `../ropes-repeated.txt`.
