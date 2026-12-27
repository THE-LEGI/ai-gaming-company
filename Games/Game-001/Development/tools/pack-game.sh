#!/usr/bin/env bash
# Packs and signs the game for the app's own update: tools/pack-game.sh key.pk8 out.game [needed app shell]
# The needed shell must be raised together with GameFile.SHELL when the page uses something new in the app.
set -euo pipefail
cd "$(dirname "$0")/.."
key=$1 out=$2 shell=${3:-1}
version=$(sed -n "s/^ *var VERSION = '\([0-9]\{1,3\}\.[0-9]\{1,3\}\)';.*/\1/p" web/game-core.js)
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
node tools/build-single.js "$work/page.html" >/dev/null
{ printf 'endless-factory-game\n%s\n%s\n' "$version" "$shell"; cat "$work/page.html"; } > "$work/signed-part"
openssl dgst -sha256 -keyform DER -sign "$key" -out "$work/sig" "$work/signed-part"
{ od -An -v -tx1 "$work/sig" | tr -d ' \n'; echo; cat "$work/signed-part"; } > "$out"
