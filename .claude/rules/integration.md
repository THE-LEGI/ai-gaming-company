---
paths:
  - "Games/Game-001/Prototypes/Visual-001/tools/handover/*"
  - "Games/Game-001/Prototypes/Visual-001/tools/handover/mech/**"
  - "Games/Game-001/Prototypes/Visual-001/alpha0*/**"
  - "Games/Game-001/Prototypes/Visual-001/registry/**"
  - "Games/Game-001/Prototypes/Visual-001/docs/**"
---
# Main application and integration
- Owner of these paths: claude1. Others file an integration request.
- One simulation (`tools/handover/mech`), one renderer, one terrain tile system. No second engine or generator.
- Generated pages (`handover/*.html`, `alpha0*/EF-*.html`) are rebuilt, never edited or merged by hand.
- Every new physical object gets a record in the object register (`docs/OBJECT_REGISTRY.md`).
- The simulation is not bit for bit equal in Node and Chromium: a test must not take a moment from Node and look at it in the browser.
- Feature branches of other developers are integrated only on assignment.
