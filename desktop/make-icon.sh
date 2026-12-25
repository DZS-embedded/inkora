#!/usr/bin/env bash
# 由 AppIcon.svg 重新生成 AppIcon.icns（需要 rsvg-convert：brew install librsvg）
set -euo pipefail

cd "$(dirname "$0")"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

ICONSET="$TMP/AppIcon.iconset"
mkdir -p "$ICONSET"
rsvg-convert -w 1024 -h 1024 AppIcon.svg -o "$TMP/master.png"

for spec in \
  "16:icon_16x16.png" \
  "32:icon_16x16@2x.png" \
  "32:icon_32x32.png" \
  "64:icon_32x32@2x.png" \
  "128:icon_128x128.png" \
  "256:icon_128x128@2x.png" \
  "256:icon_256x256.png" \
  "512:icon_256x256@2x.png" \
  "512:icon_512x512.png"; do
  size="${spec%%:*}"
  name="${spec#*:}"
  sips -z "$size" "$size" "$TMP/master.png" --out "$ICONSET/$name" >/dev/null
done
cp "$TMP/master.png" "$ICONSET/icon_512x512@2x.png"

iconutil -c icns "$ICONSET" -o AppIcon.icns
echo "Generated: $PWD/AppIcon.icns"
