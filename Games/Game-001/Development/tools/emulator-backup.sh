#!/usr/bin/env bash
# The save and its backup copy in the real signed app (since 8.1). The save or the copy is taken away from the app's
# data while the app is stopped, then the app is started: the game must go on with what is left, and say so.
# What the copy does not protect against is shown at the end: without both places the game is a new one.
set -euo pipefail
cd "$(dirname "$0")/.."
pkg=com.thelegi.endlessfactory
source tools/emulator-lib.sh
adb root >/dev/null; sleep 3; adb wait-for-device
adb uninstall "$pkg" >/dev/null 2>&1 || true
adb install dist/EndlessFactory.apk
fresh_log
start
no_intro
buy_mine
wait_for '2 Stück'
echo '1. The save is gone: the game goes on with the backup copy and says so.'
lose 'Local Storage'
echo "   The backup copy lies in $(kept_in IndexedDB)."
start
restored backup-restored
wait_for '× 2'
if grep -qE 'Neu hier|Neue Ansicht' dist/ui.xml; then fail 'The settings did not come back with the copy: the introduction was offered again.'; fi
echo '2. The next start is an ordinary one: the save is back in its place.'
sleep 8; adb shell am force-stop "$pkg"; start
wait_for '× 2'
if grep -qF 'Spielstand wiederhergestellt' dist/ui.xml; then fail 'The game took the copy again although its save was back.'; fi
said=$(said_loaded); echo "   $said"
[[ $said == *'loaded its save (backup copy: revision'* ]] || fail 'The game did not go on with its save.'
echo '3. The same without a network.'
adb shell cmd connectivity airplane-mode enable
lose 'Local Storage'
start
restored backup-restored-offline
wait_for '× 2'
adb shell cmd connectivity airplane-mode disable
echo '4. The backup copy is gone: the game goes on with its save and makes a new copy.'
lose 'IndexedDB'
start
wait_for '× 2'
if grep -qF 'Spielstand wiederhergestellt' dist/ui.xml; then fail 'The game said it restored something although only the copy was gone.'; fi
said=$(said_loaded); echo "   $said"
[[ $said == *'loaded its save (backup copy: none'* ]] || fail 'The game did not start with its save and without a copy.'
lose 'Local Storage'
start
restored backup-restored-new-copy
wait_for '× 2'
echo '5. After "Neu anfangen" the old factory does not come back, also when the save is gone afterwards.'
wait_for 'Menü'; tap 'Menü'; wait_for 'Neu anfangen'; tap 'Neu anfangen'
wait_for 'Alles löschen'; tap 'Alles löschen'
wait_gone '2 Stück'
lose 'Local Storage'
start
restored backup-after-reset
screen
if grep -qE '2 Stück|× 2' dist/ui.xml; then fail 'The factory from before "Neu anfangen" came back.'; fi
echo '6. The limit: without the save and without the copy the game is a new one.'
sleep 8; adb shell am force-stop "$pkg"; sleep 1
adb shell "rm -rf '$(kept_in 'Local Storage')' '$(kept_in IndexedDB)'"
start
wait_for 'Neu hier?'
said=$(said_loaded); echo "   $said"
[[ $said == *'loaded nothing: a new game (backup copy: none'* ]] || fail 'The game did not start as a new one.'
if adb logcat -d | grep -F "Process: $pkg"; then fail 'The app crashed.'; fi
echo 'Backup check passed.'
