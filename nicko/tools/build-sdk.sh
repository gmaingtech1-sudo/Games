#!/usr/bin/env bash
# Rebuilds js/vendor/anthropic-sdk.js, the official Anthropic TypeScript SDK
# bundled into one browser script that sets window.Anthropic.
#
# NICKO runs straight from static files (and inside the Android app with no
# network for its own files), so the SDK is vendored rather than fetched.
# Needs Node.js and npm. Pass a version to pin it: tools/build-sdk.sh 1.18.0
set -euo pipefail
cd "$(dirname "$0")/.."

VERSION="${1:-latest}"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

(
  cd "$WORK"
  npm init -y >/dev/null
  npm install --silent "@anthropic-ai/sdk@$VERSION" esbuild >/dev/null
  printf "import Anthropic from '@anthropic-ai/sdk';\nwindow.Anthropic = Anthropic;\n" > entry.js
  npx esbuild entry.js --bundle --format=iife --minify --target=es2022 --outfile=anthropic-sdk.js
)

cp "$WORK/anthropic-sdk.js" js/vendor/anthropic-sdk.js
cp "$WORK/node_modules/@anthropic-ai/sdk/LICENSE" js/vendor/anthropic-sdk.LICENSE
echo "Bundled @anthropic-ai/sdk $(grep -m1 '"version"' "$WORK/node_modules/@anthropic-ai/sdk/package.json" | cut -d'"' -f4)"
