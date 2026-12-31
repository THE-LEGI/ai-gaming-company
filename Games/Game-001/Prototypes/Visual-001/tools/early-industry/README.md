# Early industry (ALPHA 10A): forestry, sawmill, stone quarry

Art and animation of three buildings for the existing world renderer. Baseline: Alpha 08C `ad2a4aa`. Nothing outside this folder is changed.

- Play: open `preview/early-industry-preview.html` (one offline file, German controls).
- Build: `node preview/build.cjs` (also writes `footprints.json`, `registry-proposal.json`).
- Check: `node tests/check.cjs` (writes `evidence/checks.json`). Evidence: `node tests/evidence.cjs`.
- Read next: `INTEGRATION.md`, `API.md`, `KNOWN_ISSUES.md`, `DESIGN_DECISIONS.md`.

| Folder | Content |
|---|---|
| `src/` | original visual sources: all art is drawn by code (no image assets) |
| `evidence/screens` | runtime screenshots, one letter each: a-c forestry stage 1-3, d-f sawmill, g-i quarry, j all three, k night, l sawmill interior, m forestry close, n quarry close, o-q phone sizes 412x915 / 360x740 / 320x568, r snow, s arid, t lowland evening rain |
| `evidence/diagnostics` | footprints, solids, envelopes, ports; preview controls |
| `evidence/video` | one production cycle per building, stage 1, real speed |

## ALPHA 10A.1
See CHANGELOG.md. Tests: `node tests/check.cjs`, `regress.cjs`, `scale.cjs`; `perf.cjs <old.html>`. Scale: WORLD_SCALE.md; preview `#b=scale` (diag=1 for labels).

## ALPHA 10A.2
Figure in `src/figure.js` (`node tests/figure.cjs`); close views of workers in `evidence/workers` (a standing, b the same with the 10A.1 figure, c walking, d carrying, e at a machine, f at the entrance, g normal zoom); screens and cycle videos re-recorded. Access and lanes: INTEGRATION.md.
