#!/usr/bin/env bash
# Runs both browser checks against the game packed into one page: the form in which the app's own update brings it to a phone.
set -euo pipefail
cd "$(dirname "$0")/.."
t=$(mktemp -d)
trap 'rm -rf -- "$t"' EXIT
node tools/build-single.js "$t/index.html" >/dev/null
cp web/style.css "$t/style.css"   # the checks open it as an empty page of the same place to prepare a save
if grep -qE '<script src=|<link rel="stylesheet"' "$t/index.html"; then echo 'The packed page still needs other files.' >&2; exit 1; fi
WEB=$t node tests/ui.check.js
WEB=$t node tests/experience.check.js
echo 'packed page passed'
