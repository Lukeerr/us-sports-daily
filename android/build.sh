#!/bin/sh
# 打包安卓 App：sh android/build.sh，结果是 android/us-sports-daily.apk
# 需要 Ubuntu 软件包 aapt、apksigner、zipalign、dalvik-exchange、libandroid-23-java 和 JDK。
# 签名文件不放进仓库：KEYSTORE 指向它，KEYPASS_FILE 指向存密码的文件。更新 App 必须一直用同一个签名。
set -e
cd "$(dirname "$0")/.."
: "${KEYSTORE:?请先设置 KEYSTORE}" "${KEYPASS_FILE:?请先设置 KEYPASS_FILE}"
JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
OUT=$(mktemp -d); trap 'rm -rf "$OUT"' EXIT
mkdir -p "$OUT/assets" "$OUT/gen" "$OUT/classes"
# 只带手机版用到的文件，清单从 m.html 里读
for f in m.html m.css m.webmanifest icon-192.png icon-512.png $(grep -o 'src="[a-z]*\.js"' classic-red/m.html | cut -d'"' -f2); do cp "classic-red/$f" "$OUT/assets/"; done
aapt package -f -M android/AndroidManifest.xml -S android/res -A "$OUT/assets" -I "$JAR" -J "$OUT/gen" -F "$OUT/app.apk"
javac -nowarn -encoding UTF-8 -source 8 -target 8 -bootclasspath "$JAR" -d "$OUT/classes" $(find android/src "$OUT/gen" -name '*.java')
dalvik-exchange --dex --min-sdk-version=26 --output="$OUT/classes.dex" "$OUT/classes"
(cd "$OUT" && aapt add app.apk classes.dex >/dev/null)
zipalign -f 4 "$OUT/app.apk" "$OUT/aligned.apk"
apksigner sign --ks "$KEYSTORE" --ks-pass "file:$KEYPASS_FILE" --out android/us-sports-daily.apk "$OUT/aligned.apk"
apksigner verify android/us-sports-daily.apk
rm -f android/us-sports-daily.apk.idsig
echo "已生成 android/us-sports-daily.apk"
