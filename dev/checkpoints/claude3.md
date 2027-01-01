# Checkpoint claude3 — ALPHA 11C.1 accepted, paused (branch feature/alpha11c-exploration-fog-art)

Ground mist approved as the visual foundation (work f72ee2e, V/tools/exploration-art/). The 11C cloud design was rejected.
Now: paused until the next assignment. No further development, no merge/PR/ZIP/release.

## Owner decision: dynamic fog D (not built yet; comes with shared renderer integration)
- A at exploration boundaries, B over normal unexplored land, C in distant unexplored regions; smooth by world distance, not zoom.
- Local density variation about ±15-25 %; denser in valleys, forests, near water; thinner on high, exposed ground.
- Day: slightly darker warm neutral grey. Night: deeper blue-grey.
- Drifting patches, irregular clearings; no uniform walls, repeating patterns or cloud shapes.
- Keep elevated silhouettes, terrain depth, natural visibility. Hide undiscovered buildings, resources, discoveries independently.
- Respect reduced motion and performance.

## Integration requirements (also README.md there for the renderer hooks)
- Correct silhouettes for moving people, vehicles, bridges, power lines, industrial buildings.
- Real exploration cells and expedition routes.
- Camera rebuild stalls of up to 180 ms.
- Shared rendering pipeline and dynamic LOD.

## Other
tests/check.cjs and tests/pictures.cjs (also in early-industry/environment) are not in dev/test-map.json (claude1). No phone test.
10F.2 accepted (reference e237fe3), waiting for Alpha 10G integration.
