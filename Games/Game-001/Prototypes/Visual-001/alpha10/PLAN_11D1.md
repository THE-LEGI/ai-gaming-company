# ALPHA 11D.1 plan (usability, integration, performance)

Branch `integration/alpha11d1-usability`, from `f76d88c` (11D), with 10G.3 (`eee4943`) merged.
Source for the concept: `d0a5fb3:alpha10p/tools/clarity.py` (ChatGPT, Android trial build 3). Built into the sources; no patch step.

## Panel

- Five areas under their own small bar (`#vnav`): Dorf, Bauen, Betriebe, Land, Handel. Only the chosen area is in the document.
- All five areas from the start (ALPHA 12 plan, I1: "fünf frühe Bereiche"). Gradual: Land and Handel stand back (paler,
  with one sentence saying when they matter) until the first step is finished, or a step needs them.
- Before the works: no bottom bar, no ore/steel/income; Rundholz and Bauholz stand in the header.
- After the works: the bottom bar stays, the same areas stand in the village.
- The panel takes at most 275 px; the picture keeps the rest.
- Each area is made of blocks; only a block whose content changed is replaced. Nothing is replaced while a finger is down.
- Residents: built only when opened.

## One goal

- One goal, above the panel, with one button that does the next thing (`#goalGo`). Difference to trial 3: no second copy
  of the goal as a card in "Dorf".
- `village.goal()` returns `{title, text, p, act, label}`.
- A stopped building site or works names its cause and what to do, with the button that does it (`trouble(project)`).
- The village advice already carries an action (`hint.do`); it is wired to the button.

## Tests

`tests/usability.browser.cjs` (new): areas, gradual introduction, goal button, stall cause and solution, unchanged blocks
stay the same elements, picture height, four screen sizes, a 10G.1 save. Existing suites stay unchanged in what they
check; `page.cjs` learns to change the area.

## Not in 11D.1

Expeditions, fog, village art (11H-A), Claude 2's 10G.4, Android shell, signing, update channel.
