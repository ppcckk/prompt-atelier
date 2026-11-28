#!/usr/bin/env bash
set -euo pipefail

# Build Linux artifacts on a Linux machine.
# Requirements: Node 22+, npm, and the usual Electron build dependencies
# (libgtk-3, libnss3, libasound2, libx11-xcb, libxss, rpm for rpm target).
#
# Usage:
#   ./release-kit/linux/build-linux.sh
#
# The script intentionally leaves signing to the release owner.

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

export CSC_IDENTITY_AUTO_DISCOVERY=false
export ELECTRON_BUILDER_BINARIES_MIRROR="${ELECTRON_BUILDER_BINARIES_MIRROR:-https://npmmirror.com/mirrors/electron-builder-binaries/}"

npm ci
npx electron-builder --linux AppImage deb rpm --x64

echo "WROTE: $ROOT/dist"
ls -lh "$ROOT/dist" | sed -n '1,40p'
