# Changelog
## ALPHA 10F-A (hand contact)
- Sawmill: the sawyer and the loader hold the end of every carried board and walk with it; boards move on one smooth path.
- Forestry felling and planting and quarry shovelling: work positions moved closer; knees bend more for low work.
- `tests/figure.cjs` now fails when a hand is more than 0.10 m from its grip point (three body heights, all stages).
## ALPHA 10A.2
- Fixed: arms of standing, walking and sitting people were crossed (each shoulder was joined to the other hand).
- New figure drawing with fixed bone lengths, fuller body, hands, face and work clothes; bending towards work; carry pose. Physical sizes unchanged. Some work positions moved closer to their target.
- Access: host path or point; no preview fallback; machine-readable lanes. Sawmill keeps two required lanes.
- Kept pictures limited to 48 MB; off-screen pieces skipped.
## ALPHA 10A.1
- Scale: shared dimensions (`scale-spec.js`, WORLD_SCALE.md); doors 1.40 → 2.16 m, eaves 1.84 → 2.50 m; windows, lamps, rails (0.68 → 1.04 m), lean-tos, lorry cab (1.76 → 2.40 m), traction-engine wheels (1.2 → 1.7 m). New figure of about 5.75 heads, 1.62–1.88 m, without minimum pixel sizes. Scale reference scene with door demonstration.
- Sawmill drive: one mechanism for pulley, crank and saw; fixed-length rod; belt direction corrected; bearings and supports.
- Empty stores look empty; work in progress separate; delivery and collection orders; safe waiting, pause and restart.
- External access point, envelopes, local depth data. Caching of static parts.
## ALPHA 10A
- First version of forestry, sawmill and stone quarry (3 stages each), preview, checks, evidence, footprint and registry proposals.
