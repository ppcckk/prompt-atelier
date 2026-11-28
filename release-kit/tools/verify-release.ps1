#requires -Version 5.1
<#
Verify the local Windows release: signatures, SHA-256, and packaged smoke test.

Usage:
  powershell -NoProfile -ExecutionPolicy Bypass -File release-kit\tools\verify-release.ps1
  powershell -NoProfile -ExecutionPolicy Bypass -File release-kit\tools\verify-release.ps1 -AllowUnsigned

-AllowUnsigned is for pre-sign QA only. It reports NotSigned as a warning
instead of a failure; it does not make the build publishable.
#>
[CmdletBinding()]
param(
  [switch]$AllowUnsigned,
  [switch]$SkipSmoke
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
Set-Location $root

$failed = $false
$targets = @(
  (Join-Path $root 'dist\win-unpacked\PromptAtelier.exe'),
  (Join-Path $root 'dist\PromptAtelier-Setup-1.2.1-x64.exe'),
  (Join-Path $root 'dist\PromptAtelier-Portable-1.2.1-x64.exe')
)

Write-Host '== Authenticode ==' -ForegroundColor Cyan
foreach ($file in $targets) {
  if (-not (Test-Path -LiteralPath $file)) {
    Write-Host ("MISSING {0}" -f $file) -ForegroundColor Red
    $failed = $true
    continue
  }
  $sig = Get-AuthenticodeSignature -LiteralPath $file
  $leaf = Split-Path $file -Leaf
  if ($sig.Status -eq 'Valid') {
    Write-Host ("OK      {0}  {1}" -f $leaf, $sig.SignerCertificate.Subject) -ForegroundColor Green
  } elseif ($AllowUnsigned) {
    Write-Host ("WARN    {0}  {1} (pre-sign QA)" -f $leaf, $sig.Status) -ForegroundColor Yellow
  } else {
    Write-Host ("FAIL    {0}  {1}" -f $leaf, $sig.Status) -ForegroundColor Red
    $failed = $true
  }
}

Write-Host ''
Write-Host '== SHA-256 ==' -ForegroundColor Cyan
$hashFile = Join-Path $root 'dist\SHA256SUMS.txt'
if (-not (Test-Path -LiteralPath $hashFile)) {
  Write-Host 'MISSING dist\SHA256SUMS.txt' -ForegroundColor Red
  $failed = $true
} else {
  foreach ($line in Get-Content -LiteralPath $hashFile -Encoding ASCII) {
    if ($line -notmatch '^([0-9a-fA-F]{64})\s+(.+)$') { continue }
    $expected = $Matches[1].ToLowerInvariant()
    $name = $Matches[2].Trim()
    $candidate = Join-Path $root (Join-Path 'dist' $name)
    if (-not (Test-Path -LiteralPath $candidate)) {
      $candidate = Join-Path $root ('dist\' + $name)
    }
    if (-not (Test-Path -LiteralPath $candidate)) {
      Write-Host ("MISSING {0}" -f $name) -ForegroundColor Red
      $failed = $true
      continue
    }
    $actual = (Get-FileHash -LiteralPath $candidate -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($actual -eq $expected) {
      Write-Host ("OK      {0}" -f $name) -ForegroundColor Green
    } else {
      Write-Host ("FAIL    {0}`n  expected {1}`n  actual   {2}" -f $name, $expected, $actual) -ForegroundColor Red
      $failed = $true
    }
  }
}

if (-not $SkipSmoke) {
  Write-Host ''
  Write-Host '== Packaged smoke ==' -ForegroundColor Cyan
  $exe = Join-Path $root 'dist\win-unpacked\PromptAtelier.exe'
  if (-not (Test-Path -LiteralPath $exe)) {
    Write-Host 'MISSING win-unpacked\PromptAtelier.exe' -ForegroundColor Red
    $failed = $true
  } else {
    Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue
    $smokeFile = Join-Path $env:TEMP 'prompt-atelier-smoke.json'
    Remove-Item -LiteralPath $smokeFile -ErrorAction SilentlyContinue
    $p = Start-Process -FilePath $exe -ArgumentList '--smoke-test' -Wait -PassThru -NoNewWindow
    if ($p.ExitCode -ne 0) {
      Write-Host ("FAIL    smoke exit code {0}" -f $p.ExitCode) -ForegroundColor Red
      $failed = $true
    } elseif (-not (Test-Path -LiteralPath $smokeFile)) {
      Write-Host 'FAIL    smoke JSON not written' -ForegroundColor Red
      $failed = $true
    } else {
      $json = Get-Content -LiteralPath $smokeFile -Raw | ConvertFrom-Json
      if ($json.ok -eq $true) {
        Write-Host ("OK      smoke version={0} packaged={1}" -f $json.version, $json.packaged) -ForegroundColor Green
      } else {
        Write-Host 'FAIL    smoke returned ok=false' -ForegroundColor Red
        $failed = $true
      }
    }
  }
}

Write-Host ''
if ($failed) {
  Write-Host 'RESULT: FAIL' -ForegroundColor Red
  exit 1
}
Write-Host 'RESULT: PASS' -ForegroundColor Green
exit 0
