#!/usr/bin/env bash
# Opens every door of the app on an empty phone with no internet, and looks that nothing falls over.
set -euo pipefail
app=io.github.jeelnandaniya8.swasthi
out=${1:-seen}
mkdir -p "$out"
# Nothing here may wait for ever.
adb() { timeout 60 "$(type -P adb)" "$@" < /dev/null; }
timeout 120 "$(type -P adb)" wait-for-device
timeout 240 "$(type -P adb)" shell 'while [ "$(getprop sys.boot_completed)" != 1 ]; do sleep 2; done'
# A phone that says it has started may still be waking its parts. Ask until they answer.
for try in 1 2 3 4 5 6; do
  adb shell 'svc wifi disable && svc data disable && settings put global window_animation_scale 0' && adb shell pm path android && break
  [ "$try" -lt 6 ] || { echo 'The phone never finished waking'; exit 1; }
  sleep 10
done
adb install -r app/build/outputs/apk/release/app-release.apk
adb logcat -c
look() { echo "- $1"; sleep 6; adb exec-out screencap -p > "$out/$1.png"; adb shell dumpsys activity activities | grep -i 'topResumedActivity' || true; }
# Android asks where to put the day. Say yes, the way a finger would. A phone that has only just started may need a second try.
add=
for try in 1 2 3; do
  adb shell "am start -a android.intent.action.VIEW -d swasthi://day -p $app --es key WzEsMV0.abcdefghijkl_mnop-qrstuv"; look home-screen
  adb shell uiautomator dump /sdcard/seen.xml >/dev/null
  add=$(adb shell cat /sdcard/seen.xml | tr '>' '\n' | grep -iE 'text="(add|add automatically|add to home screen)"' | grep -oE '\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+\]' | head -1 | tr -c '0-9' ' ' || true)
  if [ -n "$add" ]; then break; fi
  echo "not asked on try $try"; sleep 10
done
[ -n "$add" ] || { echo 'Android never asked where to put the day'; adb logcat -d | grep -iE 'AddItem|ShortcutService|AndroidRuntime' | tail -40 || true; exit 1; }
read -r a b c d <<< "$add"; adb shell input tap $(((a + c) / 2)) $(((b + d) / 2)); sleep 4
adb shell input keyevent HOME; look placed
# A slow phone may take a while to hear about its new widget. It is asked for up to a minute and a half.
for try in $(seq 18); do
  jobs=$(adb shell dumpsys jobscheduler)
  if [[ $jobs == *"$app/.DayJob"* ]]; then break; fi
  sleep 5
done
[[ $jobs == *"$app/.DayJob"* ]] || { echo 'The day was never asked for'; exit 1; }
# A new thing is often put on the next page, and a slow phone may draw it late. Both pages are looked at, more than once.
home=
for try in 1 2 3 4; do
  adb shell uiautomator dump /sdcard/seen.xml >/dev/null && home=$(adb shell cat /sdcard/seen.xml)
  if [[ $home == *'Say it, and Swasthi keeps it.'* ]]; then break; fi
  if [ $((try % 2)) = 1 ]; then adb shell input swipe 900 1100 150 1100 200; else adb shell input keyevent HOME; fi
  look "page-$try"
done
[[ $home == *'Say it, and Swasthi keeps it.'* ]] || { echo 'The day is not on the home screen'; grep -oE 'text="[^"]+"' <<< "$home" | head -12; adb shell dumpsys appwidget | sed -n '/^Widgets/,/^Hosts/p' | head -20; exit 1; }
adb shell "am start -a android.intent.action.PROCESS_TEXT -t text/plain -n $app/.GiveActivity --es android.intent.extra.PROCESS_TEXT milk"; look words
adb shell "am start -a android.intent.action.ASSIST -n $app/.SpeakActivity"; look speak
adb shell input keyevent HOME
adb shell "am start -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n $app/.OpenActivity"; look open
adb shell "am start -a android.intent.action.VIEW -d swasthi://away -p $app"; sleep 2
adb logcat -d -b crash > "$out/crash.txt"
if grep -q "$app" "$out/crash.txt"; then cat "$out/crash.txt"; exit 1; fi
echo 'PASS: every door of the app opens on an empty phone'
