# ALPHA 11D.1: usability, integration, performance (Alpha 12 tasks I1, I2, I3)

Status: IMPLEMENTED, delivered for review. Full regression: 111 of 113 suites passed, the other 2 passed when run again alone (`regression.md`).
Repository `THE-LEGI/ai-gaming-company`, branch `integration/alpha11d1-usability`.
Baseline: `f76d88c` (11D) with 10G.3 `eee4943` merged (`e43092b`). Final commit: the branch head.

## Implemented
- **I1** The village menu of Android build 3 (`d0a5fb3:alpha10p/tools/clarity.py`) is in the regular sources; no Python patch is used.
  Five areas from the start (Dorf, Bauen, Betriebe, Land, Handel); Land and Handel stand back with one sentence until the first step.
  One main goal with its button; a standstill names the cause and offers the solution. Residents are built only when opened; a tap on
  a house opens its household. Unchanged parts of the panel stay. The panel takes at most 276 px. Before the steelworks there is no
  bottom bar and the header shows logs and planks; after it the bottom bar and the five areas are both there.
- **I2** 10G.3 merged. A fishing hut and a water mill are placed with `shoreCheck`, else moved a short way on their own plot
  (`shoreFind`), else drawn as a dry stand-in without jetty or wheel. Places of saved games are not moved. The drawings are stand-ins.
- **I3** Playable page `alpha10/EF-Alpha10G.html`. Checked with touch input: one tap acts once, a swipe presses nothing, a saved game
  of Android build 3 loads whole, the change to the steelworks works. The page keeps what build 3's host needs (`ef-alpha10`,
  `settingsView`, the `pagehide` save). Signing and update channel untouched. Building the APK is not part of this report.
- Art direction P and Q: `docs/art-direction/` (from `24fbecd`), named in `CLAUDE.md` and `.claude/rules/graphics.md`.

## Measured (desktop Chromium, 4 cores, 412x915, medians of 5; not a phone)
| | 11D `f76d88c` | 11D.1 |
|---|---|---|
| New game until playable | 7.7 / 7.9 s | 8.4 / 7.5 / 7.6 s |
| Saved game until playable | 4.5 / 4.7 s | 5.3 / 4.7 / 4.8 s |
| Longest standstill at a start | 0.65 to 0.68 s | 0.63 to 0.78 s |
| New game, processor slowed 4x | 19.0 s, longest 3.7 s | 19.0 s, longest 3.4 s |
| Saved game, processor slowed 4x | 14.3 s, longest 3.0 s | 14.2 s, longest 3.1 s |
| Longest pause changing village/works, areas (4x) | 125 ms, 80 ms | 83 ms, none over 50 ms |
| Parts of the panel built anew in 10 s without a touch | 28 | 7 |

Runs of the same page differ by up to 0.9 s, so no difference in start time is shown. The panel is calmer; the start is not faster.
Starting the worker earlier was implemented and measured, brought nothing here and was removed (K-142).

## Defects found and fixed
- The sentence under the goal was cut off at 320 and 360 px width.
- The search for a shore ignored ground kept for works still to come.
- A missing semicolon stopped the page after adding the shore module (caught by the tests before any push of that state).

## Decisions taken
Five areas from the start (plan I1) instead of hiding two; goal sentence of up to three lines, shorter texts; a hut moves at most
8 units per axis and only on its own plot or unowned land.

## Limitations
No phone test. One older page check (`explore.browser`) failed once without a found cause (K-144). Shore buildings are stand-ins (K-140); some fishing places stay dry (K-141); slow start on slow processors (K-142).
10G.4 and the village drawings are not integrated (I4).

## Pictures (real page, `a` to `p`)
| 360x740 before / after | 412x915 before / after | Scene |
|---|---|---|
| a / b | i / j | new game |
| c / d | k / l | building stands still |
| e / f | m / n | residents opened |
| g / h | o / p | after the steelworks (saved game of build 3) |

## Next
I4 on `integration/alpha12-i4-villages`: village drawings and 10G.4.
