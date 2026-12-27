# Endless Factory 0.8 – Player experience

Date: 2026-12-27. Rules, prices, research, contracts, stages, achievements and offline limits are unchanged; the save format is still 5. Nobody has tested this version for fun or ease of use yet.

## Audit of 0.7

Measured with an advanced save at 320×568, 360×640 and 412×915.

| Problem | Finding | Solution in 0.8 |
|---|---|---|
| Scrolling | One page, 7.8 / 6.6 / 4.3 screens long. Research started 3.1 / 2.6 / 1.7 screens down, the company 6.5 / 5.5 / 3.6. | Four sections with fixed buttons at the bottom. Each remembers its place. |
| Balances out of sight | Money and stocks scrolled away while buying research. | They stay on top in every section. |
| Clutter | Up to 17 buttons on one page; finished research as large as open research. | One section at a time. Finished research is shorter and stands last. |
| Missing feedback | A purchase only changed a number. A button without enough money did nothing. | Short message and marked card. It says how much money is missing and how long that takes. |
| Production hard to follow | Only text and two arrows. The slowest machine had to be worked out. | Picture of the chain with amounts, rates, moving goods and the named bottleneck. |
| Stock numbers | They fell without a reason, and when goods were delivered. | A line says what happens to the goods. Delivered goods count until the contract is completed. |
| Small controls | 11 controls were 44–46 pixels high. | All at least 48. |
| Contrast | Text on blocked buttons about 3:1. | All text at least 4.5:1. |
| No introduction | New players got no help. | Six optional steps. |
| Rarely used controls | Update and restart at the very bottom of a long page. | Menu at the top right. |

## Pictures

| Kleinbetrieb | Fabrik | Industrieunternehmen (section Fabrik) | Industrieimperium |
|---|---|---|---|
| ![](screenshots/stage-1.png) | ![](screenshots/stage-2.png) | ![](screenshots/stage-3-factory-section.png) | ![](screenshots/stage-4.png) |

| Forschung | Aufträge | Unternehmen | Introduction |
|---|---|---|---|
| ![](screenshots/tab-research.png) | ![](screenshots/tab-contracts.png) | ![](screenshots/tab-company.png) | ![](screenshots/intro.png) |

| Menu | 320 wide | 320 wide, offers | 412 wide |
|---|---|---|---|
| ![](screenshots/menu.png) | ![](screenshots/factory-320.png) | ![](screenshots/contracts-offers-320.png) | ![](screenshots/factory-412.png) |

## How the picture follows the game

- Everything is drawn in code (`web/art.js`), no image files and no internet.
- Belts move only while goods flow. Their speed has three steps: below 5, below 1,000 and from 1,000 pieces per second. Smoke and glow need a working smelter, the coin needs a sale.
- Bottleneck = the machine type with the smallest of mine ÷ 2, smelter and depot. No bottleneck when all are equal.
- With everything reserved for a contract, the belt behind it is empty and the reserved amount is shown.
- The three machines look the same at every stage; only the buildings behind them change. The company section says that the picture has no influence on production.
- The picture only reads the state.

## Introduction

Six steps: automatic work, ore to steel, steel to money, bottleneck, buying, research. New games get an offer they can decline; saves from earlier versions do not. It can be skipped at every step, ends when another section is opened, buys and gives nothing, and can be started again in the menu.

## Accessibility

- Bottleneck, status, locks and messages use words or signs besides color.
- "Weniger Bewegung" follows the phone's setting until the player changes it. Movement also stops in other sections and in the background.
- Messages are announced to screen readers and disappear by themselves.

## Performance

Same method for both versions (`performance.js`): 360×740, processor slowed down four times, middle of three runs of three seconds. Measured on a computer, not on a phone.

| Build | Save | Size KB | Load ms | Main thread busy % | Script % | Layout and style % | Frames/s | Longest frame ms | One tap ms | DOM nodes | Heap MB |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 0.7 | normal | 61 | 162 | 6.5 | 3.2 | 1.1 | 60 | 17 | 4.22 | 1122 | 2.4 |
| 0.8 | normal | 91 | 169 | 9.3 | 1.9 | 2.3 | 60 | 17 | 1.81 | 1617 | 2.3 |
| 0.8, less movement | normal | 91 | 167 | 4.6 | 1.9 | 0.7 | 60 | 17 | 1.84 | 1617 | 2.3 |
| 0.7 | huge | 61 | 167 | 5.4 | 2.7 | 0.5 | 60 | 17 | 3.48 | 958 | 2.3 |
| 0.8 | huge | 91 | 168 | 8.7 | 1.8 | 2.1 | 60 | 17 | 1.83 | 1575 | 2.3 |
| 0.8, less movement | huge | 91 | 180 | 4.5 | 1.9 | 0.5 | 60 | 17 | 1.87 | 1575 | 2.3 |

- Regression: the movement raises the load of the main thread from about 6 to 9 %. With less movement it is lower than in 0.7. The files are 30 KB larger and there are about 500 more page elements.
- Better: a tap is handled in less than half the time, because only the visible section is refreshed.
- Frame rate and loading time are practically the same.

## Usability test on a real phone (15 minutes)

1. Minute 0–2: update, open the game. Is everything readable, is nothing behind the phone's bars?
2. Minute 2–5: Menü → „Einführung zeigen“. Was any step unclear?
3. Minute 5–8: say aloud which machine is the bottleneck, then buy one. Did the message help? Tap a button that is too expensive.
4. Minute 8–12: open all four sections. Accept a contract, reserve, deliver. Are the numbers on top clear?
5. Minute 12–14: Menü → „Weniger Bewegung“ on and off. Close the game completely and open it again. Is everything still there?
6. Minute 14–15: write down the most annoying and the best thing.
