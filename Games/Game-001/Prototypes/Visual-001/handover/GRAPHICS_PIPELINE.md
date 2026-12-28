# Graphics pipeline – evaluation and recommendation

Requirement: highly detailed, mechanically believable animation of connected machines, on Galaxy A52 5G / A54 5G, inside an
offline HTML app, with several visual stages per building and weather, light and seasons on top.

## Techniques for making and animating the pictures

| Technique | Strengths | Weaknesses for this game | Verdict |
|---|---|---|---|
| **Layered 2D sprites** (back / moving parts / front, plus masks) | exact occlusion at almost no cost; each part painted once at full quality; rigid machine parts (wheels, cages, cranes, trucks, moulds) move by position and rotation, which is how machines really move; small memory | needs exact registration (the templates solve that); a part cannot change its shape | **core technique** |
| **Skeletal animation** (bones, meshes: Spine, DragonBones) | smooth organic movement from few pictures | machines are rigid: bones add nothing over plain transforms; mesh deformation in a 2D canvas needs per-triangle drawing (slow) or WebGL; a runtime library is a new dependency | only the idea is used: a hierarchy of rigid parts with pivots, in our own code; no library |
| **Sprite sheets** (frame by frame) | any shape change; cheap to play | memory grows with frames x size (a 1024 px building x 16 frames = 64 MiB); fixed timing cannot follow production speed; frames would have to be painted consistently, which image generators do poorly | only for small things that change shape: worker walk cycle (8 frames x 48 px), optionally flames |
| **Pre-rendered 3D** (model in Blender, render to sprites) | projection, scale, light and layer registration are exact by construction; all stages and rotation frames come from one model; masks (snow = upward faces, windows) are rendered, not painted | needs modelling; the rendered look is clean but plain unless materials are painted well; free (Blender), no runtime cost | **recommended as the geometric base** for buildings; proven technically here (45 s per building, layers and ports exact), look not yet proven |
| Fully painted from image generation (current S3 packages) | richest surface look | no camera: two packages in a row failed perspective, mechanical logic and registration | usable as a paint-over on an exact base, not alone |

## Techniques for drawing in the app

| Technique | Strengths | Weaknesses | Verdict |
|---|---|---|---|
| **Canvas 2D** (current) | simple, no dependency, works offline in every WebView; `drawImage` is hardware-accelerated; the scene draws about 60 to 120 pictures per frame, far below where batching matters; own drawing work measured at about 1 ms | no shaders: tinting, normal-lit sprites and distortion are limited to blend modes and masks; large semi-transparent fills cost fill rate | **keep** |
| **WebGL** (own renderer or PixiJS) | batching of thousands of sprites; shaders for light, heat haze, water, colour grading; mesh deformation | new dependency or a renderer to write and maintain; context loss must be handled; text and vector shapes need extra work; no benefit while the scene is fill-rate-bound and small | **not now** |

Published comparisons disagree and are old (Canvas faster than WebGL for small sprite counts in some tests, the opposite in
others); none is specific to these phones. The decision therefore rests on measurement.

## Recommendation

1. **Canvas 2D stays.** No engine change.
2. **Buildings:** layered sprites (back, front) plus masks, registered on the templates.
3. **Machines:** rigid separate parts moved by code on a fixed-step simulation (see `ANIMATION_SPEC.md`).
4. **Sprite sheets** only for the worker and possibly flames. **Particles** for smoke, sparks, dust, rain, snow, within the budget.
5. **Source of the building pictures – decision for the owner and ChatGPT:**
   * A. ChatGPT paints directly on the templates and checks with the validator. Fastest to try. Risk: image generation may still
     miss the geometry; the validator will show it at once.
   * B. Claude builds simple 3D models from `tools/geometry.js`, renders exact base pictures and masks; ChatGPT paints the
     materials over them. More work at the start; geometry, layers and all five stages are then exact by construction.
   Proposal of Prototype 003: try A first. **Decision of the owner in Prototype 004: B, immediately.** The first base (level-40
   mine) is in `3d/mine_s3/`; it passes all 27 validator checks and its registration was measured at 0.01 px.
6. **When to reconsider WebGL** (measurable rule): if on the target phones, at STANDARD, 95 % of the frames are not within 20 ms
   after the automatic resolution reduction, and a test version of the same scene in WebGL is at least 30 % faster there. Any
   such change needs the owner's approval first.
