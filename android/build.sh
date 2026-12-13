#!/usr/bin/env bash
# 无 Gradle 的 Android 手工构建脚本
# 依赖：JDK 8+、Android SDK（platforms/android-34、build-tools/34.0.0）、zip
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
SDK="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-$HOME/Android/Sdk}}"
BT="$SDK/build-tools/34.0.0"
JAR="$SDK/platforms/android-34/android.jar"
OUT="$ROOT/build"
APK="$OUT/dongzhou-lieguozhi.apk"

for f in "$BT/aapt2" "$BT/d8" "$BT/zipalign" "$BT/apksigner" "$JAR"; do
  [ -e "$f" ] || { echo "缺少构建组件：$f"; exit 1; }
done

rm -rf "$OUT"
mkdir -p "$OUT/compiled" "$OUT/gen" "$OUT/classes" "$OUT/dex" "$ROOT/assets"
cp "$ROOT/../game/index.html" "$ROOT/../game/style.css" \
   "$ROOT/../game/data.js" "$ROOT/../game/game.js" "$ROOT/assets/"

"$BT/aapt2" compile --dir "$ROOT/res" -o "$OUT/compiled/res.zip"
"$BT/aapt2" link -o "$OUT/base.apk" -I "$JAR" \
  --manifest "$ROOT/AndroidManifest.xml" -A "$ROOT/assets" \
  --java "$OUT/gen" "$OUT/compiled/res.zip"

javac -source 8 -target 8 -bootclasspath "$JAR" -d "$OUT/classes" \
  "$OUT/gen/com/qoder/dongzhou/R.java" \
  "$ROOT/src/com/qoder/dongzhou/MainActivity.java"

"$BT/d8" --lib "$JAR" --min-api 21 --output "$OUT/dex" \
  "$OUT/classes/com/qoder/dongzhou/"*.class

(cd "$OUT/dex" && zip -q -j ../base.apk classes.dex)
"$BT/zipalign" -f 4 "$OUT/base.apk" "$OUT/aligned.apk"

KS="$ROOT/debug.keystore"
if [ ! -f "$KS" ]; then
  keytool -genkeypair -keystore "$KS" -storepass android -keypass android \
    -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Android Debug, O=Android, C=US" -noprompt
fi

"$BT/apksigner" sign --ks "$KS" --ks-pass pass:android --key-pass pass:android \
  --out "$APK" "$OUT/aligned.apk"
"$BT/apksigner" verify "$APK"
echo "构建完成：$APK"
