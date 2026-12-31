# Game design decisions (index)

Maintained by claude1. Permanent decisions about the game, one line each. It records direction, **not** what is implemented. Others ask for a change in their report.
Status: `confirmed` (by the owner) · `proposed` (not to be built on as if settled) · `superseded`. An entry is never deleted; a new one names the one it supersedes.

References: **A** = the owner's assignment "Development Framework 1.1" (2026-12-31). **V n** = `GAME_VISION.md` part n, read with
`git show origin/feature/alpha09a-smelting:Games/Game-001/Prototypes/Visual-001/docs/GAME_VISION.md`.

## Confirmed
| ID | Decision | Module | Reference | Supersedes |
|---|---|---|---|---|
| GD-001 | Every new world starts in spring. | world, time | A | - |
| GD-002 | Natural resources and terrain determine valid production locations. | world, economy | A | - |
| GD-003 | Industrial buildings need not be adjacent. | land, economy | A | - |
| GD-004 | Long-term independence in basic resources must be possible. | economy | A | - |
| GD-005 | Exploration, accessibility, ownership and construction are separate concepts. | land, exploration | A | - |
| GD-006 | Five pillars: produce, build, discover, shape, bring the world to life. | all | V 1 | - |
| GD-007 | Playstyles can be combined in one save; there is no mandatory optimal end state. | all | V 2 | - |
| GD-008 | Residents are persistent individuals; their personal wishes are optional and never block economic progression. | residents | V 3 | - |
| GD-009 | Decorations need no economic bonus. | economy, visuals | V 3 | - |
| GD-010 | About 20 to 30 % of the world is visible at the start, under animated fog; the camera is free. | exploration, camera | V 4 | - |
| GD-011 | Expeditions: automatic and directed, map tracking only for now, report after the return; unprepared parties return safely. | exploration | V 4 | - |
| GD-012 | Discoveries persist; rare places exist; player decisions can transform the world permanently. | exploration, world | V 4 | - |
| GD-013 | Grounded realism with mysterious discoveries. | visuals, story | V 5 | - |
| GD-014 | Normal and Cozy playstyles; automation is optional; nature, population limits and small settlements are allowed choices. | economy, settlements | V 6 | - |
| GD-015 | Physical consistency, warm atmosphere, intuitive controls, progressive complexity; playable foundations before polish. | all | V 7 | - |
| GD-016 | World clock: 185 real minutes per game day, 30 real days per game year, 7.5 real days per season. About 233.5 game days per year are intended. Every new world starts in spring (GD-001). Not implemented yet. | time, world | owner, 2026-12-31 | GD-P01 |

## Proposed, not confirmed
| ID | Proposal | Module | Reference | Note |
|---|---|---|---|---|
| GD-P01 | World clock: 185 real minutes per day, 30 real days per year. | time | A | Superseded: confirmed by the owner on 2026-12-31 as GD-016. |
| GD-P02 | A separate, optional fantasy mode. | modes | V 5 | "may be considered later" |

Not listed yet: economy and settlement decisions given to claude2 in its assignments; claude2 reports them with their source.
