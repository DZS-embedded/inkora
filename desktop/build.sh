#!/usr/bin/env bash
# 构建 Inkora.app（macOS 13+，需要 Xcode Command Line Tools）
# 用法：
#   ./build.sh            只构建到 desktop/build/Inkora.app
#   ./build.sh --install  构建并安装到 /Applications/Inkora.app
set -euo pipefail

cd "$(dirname "$0")"
APP_NAME="Inkora"
BUILD_DIR="build"
APP="$BUILD_DIR/$APP_NAME.app"

rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"

echo "Compiling Inkora.swift ..."
xcrun swiftc -O Inkora.swift -o "$APP/Contents/MacOS/Inkora"
cp Info.plist "$APP/Contents/Info.plist"
cp AppIcon.icns "$APP/Contents/Resources/AppIcon.icns"

codesign --force --sign - "$APP" >/dev/null
codesign --verify --deep --strict "$APP"
echo "Built: $PWD/$APP"

if [[ "${1:-}" == "--install" ]]; then
  DEST="/Applications/$APP_NAME.app"
  osascript -e "tell application \"$APP_NAME\" to quit" >/dev/null 2>&1 || true
  sleep 1
  rm -rf "$DEST"
  cp -R "$APP" "$DEST"
  codesign --force --sign - "$DEST" >/dev/null
  codesign --verify --deep --strict "$DEST"
  LSREG="/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister"
  "$LSREG" -f "$DEST" >/dev/null 2>&1 || true
  touch "$DEST"
  echo "Installed: $DEST"
  echo "提示：默认前端目录是 ~/apps/inkora-demo；若仓库在其他位置，可设置环境变量 INKORA_APP_DIR 指向 app/ 目录。"
fi
