---
paths:
  - "Games/Game-001/Prototypes/Visual-001/tests/**"
  - "Games/Game-001/Prototypes/Visual-001/**/tests/**"
  - "Games/Game-001/Prototypes/Visual-001/alpha0*/*.check.cjs"
  - "Games/Game-001/Prototypes/Visual-001/alpha0*/*.browser.cjs"
---
# Testing
- While developing: `node dev/select-tests.mjs --base <baseline> --run`. Add `--slow` for the long suites.
- Before integration: `node dev/select-tests.mjs --all --slow --run`, on a stable state.
- Suites that measure times run alone on an idle machine.
- Build first; browser suites need the built pages and Playwright (`NODE_PATH`). A build rewrites tracked generated files: commit them only when the task changes the page.
- A failure is explained (cause found) before it is fixed. A changed check is named in the report.
- Every new check is shown to fail on a planted fault.
