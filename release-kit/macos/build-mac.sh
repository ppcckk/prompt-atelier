#!/usr/bin/env bash
set -euo pipefail

# Build macOS artifacts on a Mac.
# Requirements: macOS 13+, Xcode command line tools, Node 22+, Apple Developer account.
#
# Developer ID build (DMG + ZIP):
#   CSC_LINK=/path/to/developer-id.p12 CSC_KEY_PASSWORD=... \
#   APPLE_ID=... APPLE_APP_SPECIFIC_PASSWORD=... APPLE_TEAM_ID=... \
#   ./release-kit/macos/build-mac.sh
#
# Mac App Store build (requires provisioning profile + MAS certificates):
#   MAS=1 ./release-kit/macos/build-mac.sh

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

if [[ "$(uname -s)" != "Darwin" ]]; then
  echo "ERROR: macOS build must run on macOS." >&2
  exit 1
fi

npm ci

if [[ "${MAS:-0}" == "1" ]]; then
  npx electron-builder --mac mas --x64 --arm64
  echo "WROTE: dist/mas"
else
  npx electron-builder --mac dmg zip --x64 --arm64
  echo "WROTE: dist"
fi

# Optional notarization for Developer ID builds.
if [[ "${MAS:-0}" != "1" && -n "${APPLE_ID:-}" && -n "${APPLE_TEAM_ID:-}" ]]; then
  for f in dist/*.dmg; do
    [[ -e "$f" ]] || continue
    xcrun notarytool submit "$f" \
      --apple-id "$APPLE_ID" \
      --team-id "$APPLE_TEAM_ID" \
      --password "$APPLE_APP_SPECIFIC_PASSWORD" \
      --wait
    xcrun stapler staple "$f"
  done
fi

ls -lh dist | sed -n '1,40p'
