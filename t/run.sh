set -x
adb install t/app.apk
adb logcat -c
adb shell am start -W -n io.github.lukeerr.usdaily/.MainActivity
sleep 25; adb exec-out screencap -p > t/1-home.png
adb shell wm size; S=$(adb shell wm size | grep -oE '[0-9]+x[0-9]+' | tail -1); W=${S%x*}; H=${S#*x}
adb shell input tap $((W/3)) $((H/3)); sleep 8; adb exec-out screencap -p > t/2-open.png
adb shell input keyevent 4; sleep 3; adb exec-out screencap -p > t/3-back.png
adb shell input tap $((W*3/8)) $((H-H/12)); sleep 6; adb exec-out screencap -p > t/4-dock.png
adb shell cmd uimode night yes; sleep 12; adb exec-out screencap -p > t/5-dark.png
adb shell input keyevent 4; sleep 2; adb shell input keyevent 4; sleep 2; adb shell dumpsys activity activities | grep -i resumed | head -3 > t/6-exit.txt
adb logcat -d | grep -iE 'AndroidRuntime|usdaily|chromium' | tail -60 > t/log.txt || true
