# Endless Factory · Art direction P & Q

**Owner-approved visual direction for the prototype.** P and Q are AI-generated concept images. The playable renderer, asset dimensions and simulation remain authoritative for geometry and behavior. Keep the two PNG files in documentation, outside game bundles.

| P · Industry & village | Q · Terrain & nature |
| --- | --- |
| [![P, mine, brick works and village beside a river](P.png)](P.png) | [![Q, forest, spring meadow, lake and village](Q.png)](Q.png) |

Open either image at full resolution to inspect edges. Each letter is a review label only.

## Why this looks like Endless Factory

The starting point was the [11H-A village preview](https://github.com/THE-LEGI/ai-gaming-company/blob/39a2be2/Games/Game-001/Prototypes/Visual-001/tools/village-art/evidence/u.jpg). The owner preferred keeping its dimetric view, proportions and readable industrial shapes. Early studies E and I suggested richer colours and subtle separation between layers. The decisive detail was one deciduous tree under the power line in study O. Its crown reads as a single tree from a distance and as overlapping clusters up close. P applies that principle around the works. Q carries it into a wider landscape.

## How to reproduce it

- **From far away** — Preserve open space. Separate warm masonry, cool steel, water and vegetation by colour and silhouette. Keep machinery identifiable at phone size. Keep the camera and projection consistent.
- **Ground** — Blend broad, irregular patches of sunlit yellow-green, mid green and cooler shade. Anchor variation in world coordinates so it stays still during camera movement. Blend across tile boundaries. Keep the grid invisible, including at the widest zoom. Avoid triangular colour facets.
- **Trees** — Start with an irregular crown mass, group smaller overlapping lobes, deepen the underside and catch sunlight on a few upper clusters. Give conifers uneven layered branches. Vary species, spacing, size and silhouette by local conditions and seed.
- **Edges** — Let grass taper into footpaths, exposed earth and stony shores. Add sparse tufts, reeds, pebbles or small flower groups where they fit. In water, transition from pale shallows to deeper blue, with restrained ripples around obstacles.
- **Buildings** — Retain blue steel and warm safety accents, brick, timber, slate and clay roofs. Use thin sunlit edges, shade beneath eaves and soft contact shadows. Keep the brightest accents selective. Preserve warm windows and legible terrain at night.
- **Zoom and regions** — Fade fine details in gradually, retaining object silhouettes. Keep planted trees distinct from naturally scattered vegetation. Carry the lighting and material principles into each region using its own vegetation and soil. A dry region should still look dry.

## Construction recipes for new assets

The following are starting techniques. Tune them against the live game. No fixed palette, number of leaves or texture size is required.

### A broadleaf tree from the ground up

1. Read the trunk position, mature height and clearance from the world. Start with a tapered trunk and an asymmetric canopy outline. Test this solid silhouette against both a meadow and a dark forest.
2. Draw a connected cool shadow mass. Lay three to six unequal, partly overlapping groups over it. Offset the highest cluster from the trunk. Allow small notches in the rim and a glimpse of a fork below. Avoid a chain of equal circles.
3. Derive a leaf midtone from the species. Shift the lit side a little warmer and brighter, the inside cooler and darker. Use the same light direction as roofs and rocks. Keep some groups in a single shared shadow so the canopy reads as one volume.
4. Only near the camera add a few broken leaf shapes on exposed ridges. Keep the shadowed centre quiet. Place a short contact shadow at the trunk and a broader directional canopy shadow on the actual ground.
5. Vary width, lean, branch spacing and cluster sizes with a stable per-object seed. Wind moves the light outer layer gently, with the trunk anchored. At long range retain the outline, light side and shaded base.

For a conifer use the same light logic with a tapered spine and irregular downward branch tiers. Vary the widths and offsets. Keep gaps small enough that the tree never resembles separate floating triangles.

### A meadow that flows across tiles

Use a broad field to organise sunlit clearings and cooler damp ground. Change hue and brightness together within a narrow family of greens. Use a second, weaker irregular field to break edges. Compute both at continuous world coordinates. For a canvas tile, sample a small margin beyond its bounds and crop after blending. Never reseed at a tile edge.

Example implementation for the visual layer only:

```text
wetness = blend(actualMoisture, proximityToWater, localWeight)
base = mix(sunnyGrass, coolGrass, smoothstep(low, high, wetness + broadVariation))
edge = smoothstep(-edgeWidth, edgeWidth, signedDistanceToPath + smallVariation)
ground = mix(pathColour, base, edge)    // distance is positive outside the path
```

Keep these fields separate from terrain height, collision, ownership and deposits. Use the real path centre and width. A passing vehicle must stay on the playable road. Cluster flowers in a few clearings and leave the rest calm. Reuse prepared ground tiles and avoid full terrain repainting each frame.

### A convincing building at a new site

Begin with the parcel, foundation, door, stairs, roof volume, moving parts and access. Read the object as two or three large values first. Give timber grain a direction, brickwork staggered courses and steel a narrow light edge. Lower detail contrast as the view recedes. Add wear mainly around entrances, water runoff and frequent use. Keep the focal point readable, for example a warm furnace mouth inside a shaded wall. Light from a window follows occupancy. The building must still read correctly when all effects are off.

### Show that the style transfers

Use a new seed with a scene absent from both references, for example a lowland fishing hut by a reed bank or an irrigated grove in dry country. Explain which terrain data informed placement, which large shapes carry the scene and which details disappear first at distance. Show a matched far and close view. Check during a slow pan for repeating crowns, visible tile boundaries and sliding grass. Where the result looks busy, simplify small marks before desaturating the whole scene.

## Physical rules take priority

Do not reproduce incidental image mistakes. Connect entrances to paths, keep roads and moving clearances free, anchor bridges on both banks, and place a working waterwheel in flowing water. Check doors against actual residents and equipment against real supports. Use terrain, resource and parcel data for placement. Do not copy decorative cables, tracks, scale errors or disconnected paths from the concepts.

## Review a change

Compare the same seed, camera, time and state before and after in the real renderer. Include a phone overview and a close view. Check moving edges, occlusion, frame time and memory. Keep clean review pictures free of extra annotations apart from a small corner letter. Record any mismatch between the intended look and what actually runs.

Use P for industry, Q for vegetation and terrain, both for mixed settlements. Changes to the approved direction should be explicit and versioned.

