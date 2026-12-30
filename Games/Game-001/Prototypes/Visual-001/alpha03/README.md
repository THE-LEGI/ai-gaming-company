# ALPHA 03 - persistent progress and offline production

Builds on [Alpha 02](../alpha02/README.md), which is left as accepted. Same offline page, same world file, same unchanged
rules of 8.1. It does not touch the published game, its saves, keys or release workflow.

    python3 build.py                  # writes EF-Alpha03.html (needs ../handover/world-preview.html)
    node max.check.cjs                # the Max purchase defect of Alpha 02
    node check.cjs                    # Alpha 02 rules and packed page
    node --test store.check.cjs       # save rules: damage, backup copy, reset, no storage
    node ui.check.cjs                 # several sessions of the packed page (DOM stand-in)
    NODE_PATH=... node browser.cjs    # real Chromium, several sessions, 320/360/412 px (W=412 for one width)
    NODE_PATH=... node gameplay.cjs   # the Alpha 02 gameplay check on this page

## Purchases
`model.quote()` fixes quantity, price and owned count when a button is drawn; `model.commit()` books exactly that or
nothing. An offer stands still while a finger is on its button.

## Saves (`store.js`)
Format, checksums, revisions, backup copy and the choice between the two are `game-core.js` and `saves.js` of 8.1, read at
build time. Names are Alpha's own: localStorage `ef-alpha-save`, `ef-alpha-save-unreadable`, `ef-alpha-reset`,
`ef-alpha-probe`; IndexedDB `ef-alpha-backup`. `saves.js` names the production database itself, so the factory handed to it
opens Alpha's database instead. Beside the core state a save holds play time and the chosen quantity.

- Written after every purchase and research, every 5 s, and when the page is hidden or left.
- Damaged save: the backup copy is loaded and the damaged text kept. No usable copy: nothing is written until the player
  chooses "Neu anfangen"; the text is shown and then kept.
- Reset asks first and starts a new generation, so neither save nor copy of before comes back.
- A window that is behind another one takes over the newer game instead of overwriting it.
- Growth in the picture follows from the loaded state.

## Offline production
`applyOffline()` of the core with its limits of 2, 4, 6 and 8 hours. The stored time always belongs to the stored state, so
time is credited once. From 60 s away a summary shows time, money, ore and steel. The picture does not catch up on frames.

## Where storage does not work
The page says at the top that progress is temporary. "Geprüft" appears only after a save was really read back from storage.
Fallback everywhere: "Code sichern" / "Code laden" (the save as text). A code gives no offline production.

## Limits
- Verified by the owner on their phone in the private preview on 2026-12-30: after a purchase, closing the app and reopening it
  the save was loaded again. Other devices and longer periods are not tested.
- Saves stay in one browser on one device and go with its site data.
- The time comes from the device clock, as in 8.1.
- Two windows used at the same time: a purchase in the one that is behind is dropped when it takes over the newer game.
- The damaged text of a save and a code are not protected against deliberate editing.
