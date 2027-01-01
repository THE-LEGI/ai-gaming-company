---
paths:
  - "Games/Game-001/Prototypes/Visual-001/tools/early-industry/**"
  - "Games/Game-001/Prototypes/Visual-001/tools/visual-study/**"
  - "Games/Game-001/Prototypes/Visual-001/tools/world-logic-audit/**"
  - "Games/Game-001/Prototypes/Visual-001/tools/blender/**"
  - "Games/Game-001/Prototypes/Visual-001/tools/handover/world/shell/**"
  - "Games/Game-001/Prototypes/Visual-001/tools/handover/world/smelter/**"
  - "Games/Game-001/Prototypes/Visual-001/tools/handover/world/regionalart/**"
  - "Games/Game-001/Prototypes/Visual-001/tools/village-art/**"
  - "Games/Game-001/Prototypes/Visual-001/alpha10/world10.js"
---
# Graphics and animation
- **Art direction (owner approved, permanent):** `Games/Game-001/Prototypes/Visual-001/docs/art-direction/` (README.md, P.png industry, Q.png terrain). Read it before any visual work. Reproduce its principles, never its incidental mistakes; physical logic, scale and function come first. Review visual changes with the same seed, camera and time, before and after.
- claude3 owns `early-industry`, `visual-study` and `world-logic-audit`; the paths under `tools/handover` belong to claude1 (integration request).
- Fixed 2:1 dimetric projection, 1 tile = 2 m (`docs/PARALLEL_DEVELOPMENT.md`, part 4).
- Every moving part has a visible support and drive; no floating or teleporting material; no drawing through solid walls.
- Production animation runs only while production runs.
- Screenshots are real output of the running page, with one small lowercase letter and no other labels.
