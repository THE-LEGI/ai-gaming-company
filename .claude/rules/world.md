---
paths:
  - "Games/Game-001/Prototypes/Visual-001/tools/handover/world/procgen/**"
  - "Games/Game-001/Prototypes/Visual-001/tools/handover/world/lod/**"
  - "Games/Game-001/Prototypes/Visual-001/tools/handover/world/land*"
  - "Games/Game-001/Prototypes/Visual-001/tools/handover/world/render.js"
  - "Games/Game-001/Prototypes/Visual-001/tools/handover/world/scene.js"
---
# World generation and rendering
- Owner: claude1 (modules may be assigned to others for one task).
- Same input, same output: no clock and no unseeded random number in plans, still pictures or data.
- Generators return plain data in world tiles; they do not draw and do not read the page.
- Keep the shared time allowance per picture and bounded picture memory; keep the fallback to the plain drawing.
- Dynamic detail stays off by default until it was judged on a phone.
