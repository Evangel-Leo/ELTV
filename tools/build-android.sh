#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
sdk=${ANDROID_SDK_ROOT:?Set ANDROID_SDK_ROOT}
build_tools=${MAJOR_BUILD_TOOLS:-"$sdk/build-tools/35.0.0"}
platform=${MAJOR_ANDROID_JAR:-"$sdk/platforms/android-35/android.jar"}
out=${1:-"$PWD/out/ELTV.apk"}
out=$(realpath -m "$out")
mkdir -p "$(dirname "$out")" build/classes build/dex build/eltv-v3-assets
cp app/{index.html,style.css,icon.svg,bundled.js,data.js,sync.js,sync-config.js,wikipedia.js,bo3-results.js,providers.js,live-score.js,analysis.js,match-context.js,logos.js,covers.js,rules.js,engine.js,ui.js} build/eltv-v3-assets/
node - <<'JS'
const fs=require('node:fs');
const {endpoint}=require('./app/data.js');
const config={ELTV_DEFAULT_FEED:process.env.ELTV_FEED_URL,ELTV_LIVE_FEED:process.env.ELTV_LIVE_FEED_URL};
fs.writeFileSync('build/eltv-v3-assets/sync-config.js', Object.entries(config).map(([key,url])=>
  'window.'+key+' = '+JSON.stringify(url?endpoint(url):'')+';\n').join(''));
JS
cp -r app/{logos,covers} build/eltv-v3-assets/
if command -v esbuild >/dev/null; then
  esbuild app/{engine,data,sync,wikipedia,bo3-results,providers,live-score,analysis,ui}.js --target=chrome74 --outdir=build/eltv-v3-assets
fi

"$build_tools/aapt2" compile --dir android/res -o build/resources.zip
"$build_tools/aapt2" link -I "$platform" --manifest android/AndroidManifest.xml \
  -A build/eltv-v3-assets -o build/base.apk build/resources.zip
if command -v javac >/dev/null; then
  javac -source 8 -target 8 -classpath "$platform" -d build/classes android/MainActivity.java
else
  java -jar "${MAJOR_ECJ_JAR:?Install the JDK or set MAJOR_ECJ_JAR}" -8 -proc:none \
    -cp "$platform" -d build/classes android/MainActivity.java
fi
"$build_tools/d8" --lib "$platform" --min-api 26 --output build/dex \
  "$(find build/classes -name 'MainActivity.class' -print -quit)" \
  build/classes/com/majorlab/simulator/MainActivity\$*.class
(cd build/dex && zip -q ../base.apk classes.dex)
"$build_tools/zipalign" -f 4 build/base.apk build/aligned.apk
key=${MAJOR_SIGNING_KEY:-"$PWD/build/local-signing.jks"}
if [[ ! -e "$key" ]]; then
  keytool -genkeypair -keystore "$key" -storepass android -keypass android -alias majorlab \
    -dname 'CN=Major Lab' -keyalg RSA -keysize 2048 -validity 10000
fi
"$build_tools/apksigner" sign --ks "$key" --ks-key-alias majorlab --ks-pass pass:android \
  --key-pass pass:android --v4-signing-enabled false --out "$out" build/aligned.apk
"$build_tools/apksigner" verify --verbose "$out"
