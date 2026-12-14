#!/usr/bin/env bash
# Builds the RarevoAtt web app (PWA) from the Flutter employee app, so both have the same screens and features.
# Usage: ./build.sh [mobile-ref]     (default: the branch or tag in MOBILE_REF)
# Output: dist/app/  (served at https://<domain>/app/)
set -euo pipefail
cd "$(dirname "$0")"
REF="${1:-$(tr -d '[:space:]' < MOBILE_REF)}"
SRC="${MOBILE_SRC:-https://github.com/rarevo-dev/rarevoatt-mobile.git}"

rm -rf build dist && mkdir -p build dist
git clone --quiet --depth 1 --branch "$REF" "$SRC" build/src
cd build/src
COMMIT="$(git rev-parse --short HEAD)"

flutter create --platforms web --project-name rarevoatt --org com.rarevo . >/dev/null
cp -r ../../web/. web/
flutter pub get >/dev/null
# Same-origin API (empty API_URL), no Google CDN (works offline and without third-party hosts), our own service worker.
flutter build web --release --base-href /app/ --pwa-strategy=none --no-web-resources-cdn

BUILD="${COMMIT}-$(date +%Y%m%d%H%M%S)"
# Files the service worker saves on the phone at install (skwasm is unused by this JavaScript build).
PRECACHE="$(cd build/web && find . -type f ! -name sw.js ! -path './skwasm*' ! -path './canvaskit/skwasm*' ! -name '*.map' ! -name '*.symbols' | sed 's|^\./||' | sort | sed 's/.*/"&"/' | paste -sd, -)"
sed -i "s|__PRECACHE__|[${PRECACHE}]|" build/web/sw.js
sed -i "s/__BUILD__/${BUILD}/g" build/web/sw.js build/web/index.html
cp -r build/web ../../dist/app
echo "$BUILD" > ../../dist/app/version.txt
echo "Built web app $BUILD from rarevoatt-mobile@$REF"
