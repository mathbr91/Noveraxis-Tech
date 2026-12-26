#!/usr/bin/env bash
# Gera dist/masmcar-simulador-<versão>.apk a partir da calculadora.
# Uso: tools/build-apk.sh [versão] [código]    ex.: tools/build-apk.sh 1.0.1 2   (o código tem de subir em cada versão)
# Requer (Ubuntu): apt-get install aapt apksigner dalvik-exchange zipalign android-sdk-platform-23, JDK 17+ e Node.
# Assinatura: MASM_KEYSTORE e MASM_KEYPASS_FILE. Sem a mesma chave o Android recusa atualizar a app instalada.
set -euo pipefail
export JAVA_TOOL_OPTIONS="${JAVA_TOOL_OPTIONS:-}"
VERSAO=${1:-1.0.0}; CODIGO=${2:-1}; R=$(cd "$(dirname "$0")/.." && pwd); A=$R/android
: "${MASM_KEYSTORE:?defina o caminho da chave de assinatura}" "${MASM_KEYPASS_FILE:?defina o ficheiro com a palavra-passe}"
FW_V=15-robolectric-12650502; FW=${ANDROID_JAR:-${XDG_CACHE_HOME:-$HOME/.cache}/masmcar/android-all-$FW_V.jar}
[ -f "$FW" ] || { mkdir -p "$(dirname "$FW")"; curl -fSL -o "$FW.tmp" "https://repo1.maven.org/maven2/org/robolectric/android-all/$FW_V/android-all-$FW_V.jar"; mv "$FW.tmp" "$FW"; }
# O aapt do Ubuntu não lê os recursos comprimidos das plataformas recentes; a 23 tem os temas usados. O código compila contra a 35.
RES=${ANDROID_RES_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; mkdir -p "$T"/{gen,cls,assets}
node "$R/tools/build.mjs" financiamento
# Tipos de letra locais em vez do Google Fonts: a app funciona sem Internet
node - "$R/dist/noveraxis-financiamento.html" "$T/assets/index.html" <<'JS'
const fs = require('fs'), [, , de, para] = process.argv; let h = fs.readFileSync(de, 'utf8');
const f = n => `@font-face{font-family:${n};src:url(${n.toLowerCase()}.woff2) format("woff2");font-weight:300 900;font-display:block}`;
const novo = h.replace(/<link rel="stylesheet" href="https:\/\/fonts[^>]+>/, `<style>${f('Figtree')}${f('Outfit')}</style>`);
if (novo === h || /(src|href)="https?:/.test(novo)) throw new Error('a página ainda depende da Internet');
fs.writeFileSync(para, novo);
JS
cp "$A"/fontes/* "$T/assets/"
aapt package -f -m -J "$T/gen" -M "$A/AndroidManifest.xml" -S "$A/res" -A "$T/assets" -I "$RES" -F "$T/a.apk" \
  --min-sdk-version 26 --target-sdk-version 35 --version-name "$VERSAO" --version-code "$CODIGO"
javac -Xlint:-options -encoding UTF-8 --release 8 -cp "$FW" -d "$T/cls" $(find "$A/src" "$T/gen" -name '*.java')
dalvik-exchange --dex --min-sdk-version=26 --output="$T/classes.dex" "$T/cls"
(cd "$T" && aapt add a.apk classes.dex >/dev/null)
zipalign -f -p 4 "$T/a.apk" "$T/b.apk"
OUT=$R/dist/masmcar-simulador-$VERSAO.apk
apksigner sign --ks "$MASM_KEYSTORE" --ks-pass "file:$MASM_KEYPASS_FILE" --min-sdk-version 26 --out "$OUT" "$T/b.apk"
rm -f "$OUT.idsig"; apksigner verify --verbose "$OUT" | grep -E 'Verifies|v[23] scheme'; ls -l "$OUT"
