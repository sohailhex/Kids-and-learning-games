set -e
cd "$(dirname "$0")"
JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
rm -rf out && mkdir -p out/classes
javac -nowarn --release 8 -cp $JAR -d out/classes src/com/kids/littlestars/*.java 2>&1 | grep -v JAVA_OPTIONS || true
dalvik-exchange --dex --output=out/classes.dex out/classes 2>&1 | grep -v JAVA_OPTIONS || true
aapt package -f -M AndroidManifest.xml -S res -A assets -I $JAR -F out/u.apk
(cd out && aapt add u.apk classes.dex >/dev/null)
zipalign -f -p 4 out/u.apk out/a.apk
[ -f release.keystore ] || keytool -genkeypair -keystore release.keystore -storepass littlestars -keypass littlestars -alias k -keyalg RSA -keysize 2048 -validity 10000 -dname CN=LittleStars >/dev/null 2>&1
apksigner sign --ks release.keystore --ks-pass pass:littlestars --out out/LittleStars.apk out/a.apk
apksigner verify --verbose out/LittleStars.apk | grep -E 'Verifie|v[123] '
