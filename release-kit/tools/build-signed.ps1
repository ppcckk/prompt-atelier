#requires -Version 5.1
<#
LEGACY PFX PATH ONLY. Public CAs no longer issue new OV/EV code-signing
private keys as PFX files. Use build-token.ps1 for a hardware token or
cloud HSM. This script is for a private CA / legacy certificate only.

Usage:
  powershell -NoProfile -ExecutionPolicy Bypass -File release-kit\tools\build-signed.ps1 `
    -PfxPath C:\certs\prompt-atelier-legacy.pfx `
    -PfxPassword "********" -LegacyPfx

Notes:
- This script rebuilds dist\ and overwrites the unsigned artifacts.
- It never prints the certificate password.
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)]
  [string]$PfxPath,

  [string]$PfxPassword,

  [switch]$LegacyPfx

)

if (-not $LegacyPfx) {
  throw 'Public OV/EV keys are token/HSM-backed. Use release-kit\tools\build-token.ps1, or pass -LegacyPfx for a private/legacy PFX.'
}

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
Set-Location $root

if (-not (Test-Path -LiteralPath $PfxPath)) {
  throw "Certificate file not found: $PfxPath"
}

$resolvedPfx = (Resolve-Path -LiteralPath $PfxPath).Path
if (-not $PfxPassword) {
  $secure = Read-Host 'Certificate password' -AsSecureString
  $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try { $PfxPassword = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }
}
$env:CSC_LINK = $resolvedPfx
$env:CSC_KEY_PASSWORD = $PfxPassword
$env:CSC_IDENTITY_AUTO_DISCOVERY = 'true'
$env:ELECTRON_BUILDER_BINARIES_MIRROR = 'https://npmmirror.com/mirrors/electron-builder-binaries/'
Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue

$builder = Join-Path $root 'node_modules\.bin\electron-builder.cmd'
if (-not (Test-Path -LiteralPath $builder)) {
  throw "electron-builder not found. Run npm install first."
}

Write-Host 'Building and signing Windows artifacts...' -ForegroundColor Cyan
& $builder --win nsis portable
if ($LASTEXITCODE -ne 0) {
  throw "electron-builder failed with exit code $LASTEXITCODE"
}

$targets = @(
  (Join-Path $root 'dist\win-unpacked\PromptAtelier.exe'),
  (Join-Path $root 'dist\PromptAtelier-Setup-1.2.1-x64.exe'),
  (Join-Path $root 'dist\PromptAtelier-Portable-1.2.1-x64.exe')
)

$signatureFailed = $false
foreach ($file in $targets) {
  if (-not (Test-Path -LiteralPath $file)) {
    throw "Missing build output: $file"
  }
  $sig = Get-AuthenticodeSignature -LiteralPath $file
  Write-Host ("{0}: {1}" -f (Split-Path $file -Leaf), $sig.Status)
  if ($sig.Status -ne 'Valid') {
    $signatureFailed = $true
  }
}

if ($signatureFailed) {
  throw 'One or more artifacts are not Valid. Check the certificate, timestamp URL, and electron-builder signing log.'
}

# Refresh hashes after signing. Signing changes the binaries, so the old hashes are invalid.
$files = @(
  'dist\PromptAtelier-Setup-1.2.1-x64.exe',
  'dist\PromptAtelier-Portable-1.2.1-x64.exe',
  'dist\win-unpacked\PromptAtelier.exe'
)
$lines = foreach ($rel in $files) {
  $full = Join-Path $root $rel
  $hash = (Get-FileHash -LiteralPath $full -Algorithm SHA256).Hash.ToLowerInvariant()
  '{0}  {1}' -f $hash, $rel
}
$lines | Set-Content -LiteralPath (Join-Path $root 'dist\SHA256SUMS.txt') -Encoding ASCII

foreach ($rel in @('release-kit\site\downloads\SHA256SUMS-1.2.1.txt', 'release-kit\site-deploy\downloads\SHA256SUMS-1.2.1.txt')) {
  $dst = Join-Path $root $rel
  if (Test-Path -LiteralPath $dst) {
    Copy-Item -LiteralPath (Join-Path $root 'dist\SHA256SUMS.txt') -Destination $dst -Force
  }
}

Write-Host ''
Write-Host 'Signed build complete.' -ForegroundColor Green
Write-Host 'Next steps:' -ForegroundColor Cyan
Write-Host '  1. Run release-kit\tools\verify-release.ps1'
Write-Host '  2. Run release-kit\tools\refresh-outgoing.ps1'
Write-Host '  3. Deploy release-kit\site-deploy to Cloudflare Pages'
Write-Host '  4. Upload the signed Setup/Portable to GitHub Releases or object storage'
Write-Host '  5. Submit the installer URL and privacy/support URLs to Microsoft Store'
Write-Host ''
Write-Host 'Current hashes:' -ForegroundColor Cyan
$lines | Write-Host
