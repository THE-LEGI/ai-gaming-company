# tools/identity (ALPHA 11A, 11A.1)

Resident identity and world naming. No dependencies; no game module is changed. See `API.md`, `INTEGRATION.md`, `KNOWN_ISSUES.md`.

    node tests/check.cjs
    node --expose-gc tests/perf.cjs tests/perf-report.json
    node preview/build.cjs && node tests/preview.cjs     # preview/EF-Identity.html
