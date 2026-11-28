#requires -Version 5.1
<#
Build Prompt Atelier with a hardware-token / cloud-HSM code-signing certificate.

Why this script exists:
  Since June 2023, public CAs issue OV/EV code-signing keys only on
  FIPS 140-2 Level 2 (or CC EAL4+) hardware tokens or cloud HSMs.
  There is normally no PFX private-key file. This script signs the app
  executable BEFORE packaging, then signs the installers.

Usage:
  powershell -NoProfile -ExecutionPolicy Bypass -File `
    release-kit\tools\build-token.ps1 `
    -Thumbprint 0123456789ABCDEF0123456789ABCDEF01234567

The certificate must be in Cert:\CurrentUser\My and have a private key.
A token PIN prompt may appear during signtool.
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)]
  [string]$Thumbprint,

  [string]$TimestampUrl = 'http://timestamp.digicert.com'
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
Set-Location $root

$normalized = ($Thumbprint -replace '\s', '').ToUpperInvariant()
$certPath = "Cert:\CurrentUser\My\$normalized"
if (-not (Test-Path -LiteralPath $certPath)) {
  throw "Certificate not found in CurrentUser\My: $normalized"
}
$cert = Get-Item -LiteralPath $certPath
if (-not $cert.HasPrivateKey) {
  throw "Certificate has no private key. If this is a cloud HSM, use the vendor's signing client/tool instead."
}
Write-Host ("Certificate: {0}" -f $cert.Subject)
Write-Host ("Expires:     {0}" -f $cert.NotAfter)

function Find-SignTool {
  $cmd = Get-Command signtool.exe -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  $kits = @(
    (Join-Path ${env:ProgramFiles(x86)} 'Windows Kits\10\bin'),
    (Join-Path $env:ProgramFiles 'Windows Kits\10\bin')
  ) | Where-Object { $_ -and (Test-Path -LiteralPath $_) }
  foreach ($kit in $kits) {
    $found = Get-ChildItem -LiteralPath $kit -Recurse -Filter signtool.exe -ErrorAction SilentlyContinue |
      Where-Object { $_.FullName -match '\\x64\\signtool\.exe$' } |
      Sort-Object FullName -Descending |
      Select-Object -First 1
    if ($found) { return $found.FullName }
  }
  throw 'signtool.exe not found. Install the Windows SDK signing tools.'
}

$signtool = Find-SignTool
Write-Host ("signtool:    {0}" -f $signtool)

function Sign-One {
  param([string]$File)
  if (-not (Test-Path -LiteralPath $File)) {
    throw "Missing file: $File"
  }
  Write-Host ("Signing {0}" -f (Split-Path $File -Leaf)) -ForegroundColor Cyan
  & $signtool sign /fd SHA256 /td SHA256 /tr $TimestampUrl /sha1 $normalized $File
  if ($LASTEXITCODE -ne 0) {
    throw "signtool failed for $File (exit $LASTEXITCODE)"
  }
}

function Assert-Valid {
  param([string]$File)
  $sig = Get-AuthenticodeSignature -LiteralPath $File
  Write-Host ("{0}: {1}" -f (Split-Path $File -Leaf), $sig.Status)
  if ($sig.Status -ne 'Valid') {
    throw "Signature is not Valid: $File"
  }
}

$env:ELECTRON_BUILDER_BINARIES_MIRROR = 'https://npmmirror.com/mirrors/electron-builder-binaries/'
Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue

$builder = Join-Path $root 'node_modules\.bin\electron-builder.cmd'
if (-not (Test-Path -LiteralPath $builder)) {
  throw 'electron-builder not found. Run npm install first.'
}

Write-Host 'Building unpacked app (unsigned)...' -ForegroundColor Cyan
& $builder --win dir
if ($LASTEXITCODE -ne 0) { throw "electron-builder --win dir failed ($LASTEXITCODE)" }

$appExe = Join-Path $root 'dist\win-unpacked\PromptAtelier.exe'
Sign-One $appExe
Assert-Valid $appExe

Write-Host 'Packaging installers from the signed app...' -ForegroundColor Cyan
& $builder --win nsis portable --prepackaged (Join-Path $root 'dist\win-unpacked')
if ($LASTEXITCODE -ne 0) { throw "electron-builder packaging failed ($LASTEXITCODE)" }

$setup = Join-Path $root 'dist\PromptAtelier-Setup-1.2.1-x64.exe'
$portable = Join-Path $root 'dist\PromptAtelier-Portable-1.2.1-x64.exe'
Sign-One $setup
Sign-One $portable
Assert-Valid $setup
Assert-Valid $portable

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
Write-Host 'Next:'
Write-Host '  1. Run release-kit\tools\verify-release.ps1 (without -AllowUnsigned)'
Write-Host '  2. Run release-kit\tools\refresh-outgoing.ps1 -AllowSigned'
Write-Host '  3. Upload the new Setup/Portable to GitHub Releases'
Write-Host '  4. Update the site checksum and submit to stores'
Write-Host ''
$lines | Write-Host
