#!/usr/bin/env bash
# Signs the built app and the update file: dist/EndlessFactory.apk and dist/EndlessFactory.game.
# With ENDLESS_FACTORY_SIGNING_KEY set (the owner's private key, base64): the real, installable-as-update app.
# Without it: a throwaway key, good for the emulator test only. Such a file is never published.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ANDROID_HOME:?Android SDK missing}"
tools=$(ls -d "$ANDROID_HOME"/build-tools/35.* | sort -V | tail -1)
version=$(sed -n "s/^ *var VERSION = '\([0-9]\{1,3\}\.[0-9]\{1,3\}\)';.*/\1/p" web/game-core.js)
[[ -n "$version" ]] || { echo 'Version not found in web/game-core.js' >&2; exit 1; }
unsigned=android/app/build/outputs/apk/release/app-release-unsigned.apk
test -s "$unsigned"
umask 077
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
if [[ -n "${ENDLESS_FACTORY_SIGNING_KEY:-}" ]]; then
  printf '%s' "$ENDLESS_FACTORY_SIGNING_KEY" | tr -d '[:space:]' | base64 -d > "$tmp/key.pk8"
  cp android/signing/release-cert.pem "$tmp/cert.pem"
  signed=owner
else
  openssl ecparam -name prime256v1 -genkey -noout -out "$tmp/ec.pem" 2>/dev/null
  openssl pkcs8 -topk8 -nocrypt -in "$tmp/ec.pem" -outform DER -out "$tmp/key.pk8"
  openssl req -new -x509 -key "$tmp/ec.pem" -days 2 -subj '/CN=Throwaway test key' -out "$tmp/cert.pem"
  signed=test
fi
unset ENDLESS_FACTORY_SIGNING_KEY
rm -rf dist && mkdir -p dist
"$tools/zipalign" -f 4 "$unsigned" "$tmp/aligned.apk"
"$tools/apksigner" sign --key "$tmp/key.pk8" --cert "$tmp/cert.pem" --out "$tmp/signed.apk" "$tmp/aligned.apk"
"$tools/apksigner" verify --verbose --print-certs "$tmp/signed.apk" > dist/signature.txt
# The file must carry exactly the certificate that was meant (a wrong key in the secret fails here).
expected=$(openssl x509 -in "$tmp/cert.pem" -noout -fingerprint -sha256 | cut -d= -f2 | tr -d ':' | tr '[:upper:]' '[:lower:]')
actual=$(awk -F': ' '/Signer #1 certificate SHA-256 digest:/ {print $2}' dist/signature.txt)
[[ -n "$expected" && "$expected" == "$actual" ]] || { echo 'Signing certificate does not match.' >&2; exit 1; }
badging=$("$tools/aapt2" dump badging "$tmp/signed.apk")
if grep -q '^application-debuggable' <<<"$badging"; then echo 'Refusing a debuggable app.' >&2; exit 1; fi
grep -q "versionName='$version'" <<<"$badging" || { echo 'App version differs from web/game-core.js.' >&2; exit 1; }
if grep '^uses-permission' <<<"$badging" | grep -qv "name='android.permission.INTERNET'"; then echo 'The app may ask for internet access only.' >&2; exit 1; fi
chmod 644 "$tmp/signed.apk"
mv "$tmp/signed.apk" dist/EndlessFactory.apk
bash tools/pack-game.sh "$tmp/key.pk8" dist/EndlessFactory.game
chmod 644 dist/EndlessFactory.game
(cd dist && sha256sum EndlessFactory.apk EndlessFactory.game > SHA256SUMS.txt)
echo "$version" > dist/VERSION
echo "$signed" > dist/SIGNED_BY
if [[ -n "${GITHUB_OUTPUT:-}" ]]; then { echo "signed=$signed"; echo "version=$version"; } >> "$GITHUB_OUTPUT"; fi
echo "Endless Factory $version signed with the $signed key."
