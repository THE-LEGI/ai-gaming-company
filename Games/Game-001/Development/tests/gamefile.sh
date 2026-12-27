#!/usr/bin/env bash
# Tests that the app accepts only complete update files signed with the right key.
set -euo pipefail
cd "$(dirname "$0")/.."
t=$(mktemp -d)
trap 'rm -rf -- "$t"' EXIT
for k in own other; do
  openssl ecparam -name prime256v1 -genkey -noout -out "$t/$k.pem" 2>/dev/null
  openssl pkcs8 -topk8 -nocrypt -in "$t/$k.pem" -outform DER -out "$t/$k.pk8"
done
openssl req -new -x509 -key "$t/own.pem" -days 2 -subj '/CN=Test' -out "$t/cert.pem"
bash tools/pack-game.sh "$t/own.pk8" "$t/good.game"
bash tools/pack-game.sh "$t/other.pk8" "$t/other.game"
bash tools/pack-game.sh "$t/own.pk8" "$t/newer.game" 9999
version=$(sed -n "s/^ *var VERSION = '\([0-9.]*\)';.*/\1/p" web/game-core.js)
javac -encoding UTF-8 -d "$t/classes" android/app/src/main/java/com/thelegi/endlessfactory/GameFile.java tests/GameFileTest.java
java -cp "$t/classes" com.thelegi.endlessfactory.GameFileTest "$t/cert.pem" "$t/good.game" "$t/other.game" "$t/newer.game" "$version"
