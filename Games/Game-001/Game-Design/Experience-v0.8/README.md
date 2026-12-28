# Endless Factory 0.8 – Player experience

Date: 2026-12-28, published the same day as `endless-factory-v0.8`. Rules, prices, research, contracts, stages, achievements and offline limits are unchanged; the save format is still 5. Nobody has tested this version for fun or ease of use yet, and no real phone has run it.

Testing this version also uncovered a weakness of every version so far: the game could start without seeing its save. It is closed in 0.8, see [The save at the start](#the-save-at-the-start).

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

Taken in a desktop browser with the font of Android phones (Roboto), 360×740 unless the name says otherwise.

| Kleinbetrieb | Fabrik | Industrieunternehmen (section Fabrik) | Industrieimperium |
|---|---|---|---|
| ![](screenshots/stage-1.png) | ![](screenshots/stage-2.png) | ![](screenshots/stage-3-factory-section.png) | ![](screenshots/stage-4.png) |

| Forschung | Aufträge | Unternehmen | Introduction |
|---|---|---|---|
| ![](screenshots/tab-research.png) | ![](screenshots/tab-contracts.png) | ![](screenshots/tab-company.png) | ![](screenshots/intro.png) |

| Menu | 320 wide | 320 wide, offers | 412 wide |
|---|---|---|---|
| ![](screenshots/menu.png) | ![](screenshots/factory-320.png) | ![](screenshots/contracts-offers-320.png) | ![](screenshots/factory-412.png) |

First start of 0.8 with a game from before (the note is shown once):

![](screenshots/returning-player.png)

From the Android emulator of the release check (Android 15, 320×640), not from a real phone:

| New game | After the update, in the app of version 0.4 | Menu in the app, movement switched on | After buying a mine |
|---|---|---|---|
| ![](screenshots/android-new-game.png) | ![](screenshots/android-after-update-app-0.4.png) | ![](screenshots/android-menu.png) | ![](screenshots/android-factory.png) |

## How the picture follows the game

- Everything is drawn in code (`web/art.js`), no image files and no internet.
- Belts move only while goods flow. Their speed has three steps: below 5, below 1,000 and from 1,000 pieces per second. Smoke and glow need a working smelter, the coin needs a sale.
- Bottleneck = the machine type with the smallest of mine ÷ 2, smelter and depot. No bottleneck when all are equal.
- With everything reserved for a contract, the belt behind it is empty and the reserved amount is shown.
- The three machines look the same at every stage; only the buildings behind them change. The company section says that the picture has no influence on production.
- The picture only reads the state.

## Introduction

Six steps: automatic work, ore to steel, steel to money, bottleneck, buying, research. Each points at the thing it explains. The texts are made from the rules and the state of the game (offline limit, price of steel, cost of the research lab, what can be researched next), so they are also right for a player who starts it again later.

It can be skipped at every step, ends when another section is opened, buys and gives nothing, and can be started again in the menu.

- New game: one card offers it. "Nein danke" removes the card for good.
- Game from before 0.8: nothing starts. The same card says once what has moved ("Unten wechselst du zwischen … Die Suche nach Updates ist jetzt im Menü oben rechts.") and offers the steps.
- Later starts and later versions: no card.

## Phones that still run the app of version 0.4

Version 0.4 was the last app that had to be installed by hand; since then the game inside it is replaced. Such a phone still runs the app of 0.4. On Android 15 that app lets the page run under the status and navigation bar. The page notices this and keeps 48 px at the top and 52 px at the bottom free, also for the menu, messages, the introduction and windows.

Checked in the browser at three sizes, and in the emulator with the published 0.4 app (`tools/emulator-upgrade.sh`). After 0.8 was published that app did what such a phone does: it fetched the published 0.8 by itself and started it in place of its own page. The game waited for the browser's answer (it had started after 72 ms), found the save the old page had written and showed the note about the new screen. The note closed, a mine could be bought, the save was there at 11 more starts, the game lay between the bars and its update button answered.

## The save at the start

Found on 2026-12-28 because one browser check failed now and then. It concerns every version from 0.1 to 0.7, not only the new screen.

**What happens.** Chromium, the browser inside the app, can give a page an empty storage when the page asks for it in its first moments, before the browser itself has finished opening the page. The page then sees no save, keeps nothing it saves, and cannot notice any of this. Chromium's own source says so (`content/browser/dom_storage/dom_storage_context_wrapper.cc`, `IsRequestValid`): "it's possible this is the result of a race condition between committing the new document and binding the DOM Storage. For now, we'll just fail to bind." In the measurements this happened to pages opened as files, which is how the app opens the game. The same page from a web address was never affected (0 of 214); why not was not looked into.

**What a player would have seen.** The game starts as a new game. Whatever is done in that session is lost. The old save is back at the next start, because such a page cannot overwrite it.

**How often.** Measured in Chromium 159 on a computer with `storage-finding.js` (a page with a few lines of script) and `Development/tests/storage.check.js` (the game):

| Page | One tab | 38 tabs at once |
|---|---|---|
| Few lines, reads at once | 8 of 150 | 51 of 190 |
| Few lines, reads when the page has loaded | 16 of 150 | 39 of 190 |
| Few lines, reads 100 ms after loading | 0 of 150 | 0 of 190 |
| Few lines, reads after an answer from the browser | 0 of 300 | 0 of 380 |
| Game 0.7, as a folder (how a freshly installed app has it) | 0 of 150 | 0 of 456 |
| Game 0.7, packed into one page (how an update inside the app has it) | 0 of 150 | 18 of 456 |
| Game 0.8, as a folder | 0 of 150 | 0 of 456 |
| Game 0.8, packed into one page | 0 of 150 | 0 of 1,368 |

The lines of 0.8 are from the final code. Earlier states of 0.8 with the same wait: 0 of 5,472 packed starts in 38 tabs.

Without any test tool attached, a page that reads at once saw nothing in 3 of 40 fresh starts of the browser with the value on disk, and in 51 of 300 changes from one page to the next. With Chromium's `RenderDocument` switched off, a page opened after another one was not affected (0 of 100, against 5 of 100 with it on).

**On Android.** Not measured on a real phone. The Android part that shows the game (WebView) is built from the same source; in version 159 the switch named above is on by default there too (`kWebViewRenderDocument`). The emulator of the release check has WebView 124. No emulator run ever showed a start without the save, with 0.7 or with 0.8. So whether phones were ever affected is unproven in both directions, and the game no longer depends on it. The form in which 0.7 missed its save in the table above, one page, is the form the game has on phones that updated inside the app.

In the emulator the game says at every start what it waited for. Five runs on 2026-12-28 with the published game code:

| Run | Starts of 0.8 | The browser answered first with | Starts with a save, each showed it |
|---|---|---|---|
| Test run before publishing | 35 | lock list 33, database 2 | 33 |
| The run that published 0.8, with its update check | 43 | lock list 35, database 8 | 41 |
| Test run after publishing (stopped in a check, see below) | 26 | lock list 26 | 23 |
| Test run after publishing, check repaired | 37 | lock list 35, database 2 | 34 |
| Update check again | 8 | lock list 7, database 1 | 8 |
| Together | 149 | lock list 136, database 13 | 139 |

The game ran as the new app, as one page inside the published apps of 0.7 and 0.4, as the page that replaces another one inside a running app, and after an older app had fetched it. No start went on without an answer. 140 of the 149 starts took 72–631 ms from the moment the page began to load; the other 9, first starts after installing or fetching, took 0.7–1.8 s.

The third run stopped in the check with the app of 0.4, not in the game: with 0.8 published, the fetched game shows the note for players from before. The check did not close that note (it had looked at the screen only once, right after the page had changed) and then tapped a button that was scrolled out of sight. The check was repaired and now also proves that the fetched game finds the save of the page it replaces.

**What 0.8 does.** Before it touches its storage, the game asks the browser two harmless questions (the list of locks, and deleting a database that never exists) and waits for the first answer. An answer can only arrive after the browser has finished opening the page: the line that carries such questions is opened in the same step that gives the page its storage key (`RenderFrameHostImpl::DidCommitNavigation`). With nobody to ask, the game waits until 100 ms after the page has loaded; with no answer at all, 3 seconds. Until then the page shows nothing; it is shown also when the start fails half way, as before 0.8. In the measurements the game was ready as fast as 0.7 (see Performance). One line in the phone's log says how long the start took and what the game waited for.

**What stays open.** The game still has one storage only. If a phone hid that storage for another reason, the game could not tell. A second, independent place for the save would close that; it is not part of 0.8.

## Accessibility

- Bottleneck, status, locks and messages use words or signs besides color.
- "Weniger Bewegung" follows the phone's setting until the player changes it. Checked in the emulator: with the phone's animations off the box is ticked at the first start; after the tick is taken away the movement stays on.
- Movement also stops in other sections, in the background and while the picture is scrolled out of sight.
- Messages are announced to screen readers and disappear by themselves.
- The menu button is drawn as a button.

## Performance

Same method for both versions (`performance.js`): 360×740, processor slowed down four times, middle of three runs of three seconds. Measured on a computer, not on a phone.

| Build | Save | Size KB | Ready ms | Main thread busy % | Script % | Layout and style % | Frames/s | Longest frame ms | One tap ms | DOM nodes | Heap MB |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 0.7 | normal | 61 | 194 | 8.2 | 4.0 | 1.2 | 60 | 17 | 4.74 | 1122 | 3.2 |
| 0.8 | normal | 97 | 206 | 12.0 | 2.2 | 3.1 | 60 | 17 | 2.09 | 1624 | 3.4 |
| 0.8, less movement | normal | 97 | 189 | 5.2 | 2.1 | 0.7 | 60 | 17 | 1.99 | 1624 | 3.4 |
| 0.7 | huge | 61 | 187 | 6.3 | 3.1 | 0.5 | 60 | 17 | 4.17 | 958 | 3.2 |
| 0.8 | huge | 97 | 190 | 9.9 | 1.9 | 2.3 | 60 | 17 | 1.99 | 1582 | 3.4 |
| 0.8, less movement | huge | 97 | 193 | 5.9 | 2.4 | 0.7 | 61 | 17 | 2.13 | 1582 | 3.4 |

Ready = the page has loaded and the game has started; for 0.8 that includes waiting for the browser's answer.

- Regression: with this method the main thread is busy 10–12 % instead of 6–8 %. The files are 36 KB larger and there are 500 to 620 more page elements.
- Better: a tap is handled in less than half the time, because only the visible section is refreshed.
- The frame rate is the same.
- Ready: between 22 ms earlier and 12 ms later than 0.7 in the two tables. Single runs differ by as much, so the wait for the browser's answer cannot be seen in these numbers.

The method counts frames, which makes the page draw 60 times per second. A second measurement without the counter (`performance.js old new idle`) shows the page as it just runs:

| Build | Save | Ready ms | Main thread busy % | Script % | Layout and style % |
|---|---|---|---|---|---|
| 0.7 | normal | 199 | 6.7 | 3.4 | 1.2 |
| 0.8 | normal | 195 | 5.0 | 1.9 | 1.2 |
| 0.8, less movement | normal | 204 | 4.6 | 2.0 | 0.8 |
| 0.7 | huge | 222 | 6.3 | 3.5 | 0.7 |
| 0.8 | huge | 200 | 4.9 | 1.8 | 1.0 |
| 0.8, less movement | huge | 200 | 4.4 | 2.1 | 0.7 |

So the extra load of the first table comes from drawing the movement on request. Neither table shows the work of the graphics part of a phone; only a real phone can tell how the movement affects its battery.

## Checks

| Check | What it proves | Where it runs |
|---|---|---|
| 48 rule tests | Rules, economy, saves of all formats, offline limits as in 0.7. | Release workflow |
| `tests/gamefile.sh` | The app accepts only complete update files signed with the owner's key. | Release workflow |
| `tests/ui.check.js` | The flows of 0.1–0.7 on the new screen, old saves, the update button. | Computer with Playwright |
| `tests/experience.check.js`, 48 phones | Sections, locked section, messages, picture against the rules, reserved goods, stage pictures, introduction, returning players, movement, settings, the app of version 0.4, five screen sizes with new and huge games, no internet. The save: not touched before the browser has answered, every combination of answers, 12 starts in a row. A start that fails half way still shows the page. | Computer with Playwright |
| `tests/storage.check.js` | 456 starts of the game in 38 tabs at once: every one sees the save. | Computer with Playwright |
| `tests/packed.sh` | All three browser checks with the game packed into one page, the form an update has. | Computer with Playwright |
| `tools/emulator-smoke.sh` | In the real app: introduction, the motion setting follows the phone, switching the movement on, buying a mine, every section, the update button, restart, 10 more starts that each must show the save and must have waited for the browser's answer. | Release workflow |
| `tools/emulator-upgrade.sh` | The published app and the app of version 0.4 get this build, in the app and as a new app. Inside each published app this build is one page; 10 more starts there must each show the save and must have waited for the browser's answer. The app of 0.4 first fetches the published game by itself and starts it in place of its own page; that game must find the save of the old page. | Release workflow |
| `tools/emulator-update.sh` | An older app fetches the published version by itself. Then 5 more starts that must show the save. | Release workflow, after publishing |

Messages that disappear after two seconds are checked in the browser only: reading the screen of the emulator takes longer. The browser part of the emulator does not say whether a box is ticked (it reports `checkable=false` for it), so the check reads the box from the picture of the screen. What is scrolled out of sight is described without a place; the checks never tap such a thing.

Before the wait for the browser's answer existed, the packed-page check failed in 4 of 9 runs, always because a page had not seen a save. Since then it passed in all 15 runs, the last 3 on the final code.

## Usability test on a real phone (15 minutes)

1. Minute 0–2: update, open the game. Is everything readable, is nothing behind the phone's bars? Does the note about the new screen help?
2. Minute 2–5: "Zeig es mir" (or Menü → "Einführung zeigen"). Was any step unclear?
3. Minute 5–8: say aloud which machine is the bottleneck, then buy one. Did the message help? Tap a button that is too expensive.
4. Minute 8–12: open all four sections. Accept a contract, reserve, deliver. Are the numbers on top clear?
5. Minute 12–14: Menü → "Weniger Bewegung" on and off. Close the game completely and open it again. Is everything still there?
6. Minute 14–15: write down the most annoying and the best thing.
