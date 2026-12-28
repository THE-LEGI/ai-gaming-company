# Endless Factory • Visual 001 • S3 art trial 01

Work only in Games/Game-001/Prototypes/Visual-001. No production changes, publication, paid services or new permissions. Read the local asset manifest. Treat these six PNGs as candidates for level 40. Retain the procedural fallback and add a preview switch. Do not mix up level 40 and company stage 3.

## Registration

All building files are 1024 × 1024 sRGB RGBA. Keep the transparent margins. Plot anchor (512,300). For a 40 × 20 design tile, draw at plotOrigin minus (512,300)/3, size (1024,1024)/3. Apply the same scene transform to art and moving parts. Do not double-apply pixel density. The painted perspective is approximate. Use ports.json for local visual positions, not world coordinates.

- Mine. Two separate animated pulleys over the bearings. Do not draw the old tower. Route the moving cage behind the portal trim or mask it to the dark opening. The discharge spout is at x711 vs the nominal x620. Keep the world conveyor path fixed. Bridge visually with a short local chute or route to a small transfer bin. Check overlap before approval. Do not move simulation anchors. 
- Furnace. Emit smoke at both rim centres. Intake x260 vs nominal x323. Cover the join with a short feeder. Keep fire inside the dark arch, fine-tune the approximate mask at 3x scale, pour from the sill. Keep windows dark during daylight.
- Warehouse. Draw back, then stock clipped to stockClip, then front at identical coordinates. Only the visible interior is on the back layer. The front layer includes the exterior side wall for correct occlusion. Keep inventory simulation unchanged. Test empty, half-full and full. Recombination of empty layers was pixel-tested.
- Ground. Opaque 512 × 512 top-down tiles. Repeat before projecting. Edge crossfades are applied. Inspect a 3 × 3 repeat for repeated marks or paving joints. Keep weather, shadows and moving objects separate.
- Keep existing lighting subtle. No painted external shadows, smoke or moving wheels. Build card icons from the composed building without framing. Preserve reduced motion.

## Fix the supplied phone preview

The third card is hidden behind the bottom navigation and status text is truncated. Budget the actual visible height for the nav, safe areas and browser chrome. Compress scene height before hiding controls. Allow local panel scrolling on exceptionally short screens. Keep 48 CSS px touch targets. Disable the large diagnostics overlay by default. Separate gross machine capacity from actual extra income. If unchanged, show the bottleneck, not a misleading identical before/after number.

## Verify and return

Offline standalone HTML with embedded assets, no network. Verify 320x568, 360x640, 360x740 and 412x915 plus short browser viewport. Capture a clean daylight and sunset view, a diagnostic overlay of planned vs painted ports, close-ups of moving cargo at handoffs, empty and full depot. Report remaining misalignment, body overlap, texture seams, timings vs procedural fallback and packed size. Test mixed levels 20/40/60, stopped and congested flow, rain at night, reduced motion and hidden tabs. No auto-release. Ask owner for a phone test after browser validation.
