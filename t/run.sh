set -x
adb shell settings put global hide_error_dialogs 1
adb install t/app.apk
sleep 20; adb shell input keyevent 4; adb logcat -c
adb shell am start -W -n io.github.lukeerr.usdaily/.MainActivity
S=$(adb shell wm size | grep -oE '[0-9]+x[0-9]+' | tail -1); W=${S%x*}; H=${S#*x}
p(){ adb exec-out screencap -p > t/$1.png; }
sleep 20; p 1-home
adb shell input tap $((W/3)) $((H/5)); sleep 6; p 2-open
adb shell input tap $((W/3)) $((H*95/100)); sleep 2; adb shell input text good; sleep 2; p 3-type
adb shell input keyevent 4; sleep 2; adb shell input keyevent 4; sleep 3; p 4-back
adb shell input tap $((W*3/8)) $((H*94/100)); sleep 5; p 5-dock
adb shell cmd uimode night yes; sleep 10; p 6-dark
for i in 1 2 3; do adb shell input keyevent 4; sleep 2; done; adb shell dumpsys activity activities | grep -i topResumed | head -3 > t/6-exit.txt
adb logcat -d | grep -iE 'AndroidRuntime|FATAL|chromium:' | tail -40 > t/log.txt || true
