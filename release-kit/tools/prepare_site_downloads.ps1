# Copy final installers into the static site's downloads folder.
# Use this when the hardlinks are not preserved (zip, cloud sync, different volume).
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$dist = Join-Path (Split-Path -Parent $root) "dist"
$dl = Join-Path $root "downloads"
New-Item -ItemType Directory -Force -Path $dl | Out-Null

Copy-Item (Join-Path $dist "PromptAtelier-Setup-1.2.1-x64.exe") $dl -Force
Copy-Item (Join-Path $dist "PromptAtelier-Portable-1.2.1-x64.exe") $dl -Force
Copy-Item (Join-Path $dist "SHA256SUMS.txt") $dl -Force
Write-Host "Copied installers to $dl"
