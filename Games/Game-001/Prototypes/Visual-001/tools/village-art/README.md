# Village art (ALPHA 11H-A)

Fifteen village buildings for the Endless Factory prototype, drawn in the game's own world renderer.
Status: IMPLEMENTED in this isolated preview; not integrated into a playable Alpha page.

## Vorschau öffnen
`demo/demo.html` im Browser öffnen (offline, eine Datei). Oben: Gebäude einzeln wählen, Dorf, Straße, Speicher, Felder, Mühle,
Bahnhof, Ufer, Alle, Weit; Zoom; Tag/Nacht; Bergland/Tiefland/Trockenland; Bewohnt; Arbeit; Weniger Bewegung. Karte ziehen.
Die Belegung, Meldungen und Arbeitszustände in der Vorschau sind erfunden.

## Contents
| Path | Content |
|---|---|
| `src/kit.js` | shared parts: walls, roofs, windows, doors, smoke, snow, props |
| `src/village.js` | registry, world-art adapter, host states, placement check |
| `src/residential.js`, `food.js`, `infra.js` | the buildings (phase 1, 2, 3) |
| `demo/` | preview build and demonstration layouts |
| `ASSET_MANIFEST.json` | object records and footprint comparison (generated) |
| `INTEGRATION.md` | API, host states, footprints, notes for claude1 and claude2 |
| `KNOWN_ISSUES.md` | limits and open points |
| `evidence/` | lettered pictures (a–o buildings, p–y villages, regions, night, zoom), `measure.json` |

## Commands
    node tests/check.cjs        # geometry, states, placement rules (no browser)
    node demo/build.cjs         # rebuild demo/demo.html
    node tests/pictures.cjs     # evidence pictures
    node tests/measure.cjs      # drawing time and memory
    node tests/records.cjs      # ASSET_MANIFEST.json
    node tests/placement.cjs    # PLACEMENT.json (entrances, routes, clearances, water, heights)
    node tests/real.cjs <export>  # REAL_PLACEMENT.json (needs an export of eee4943, see the file head)

## Decisions taken
Footprints are claude2's, unchanged. Door 2.16 m, storey 2.6 m. Art heights replace the provisional parcel heights.
The apartment has two full floors and an attic floor. Regions change materials and roof form (flat roofs in dry country).

G5.1 before/after pictures: `evidence/g51/` (`index.json`), made by `node tests/compare.cjs <old demo.html>`.
