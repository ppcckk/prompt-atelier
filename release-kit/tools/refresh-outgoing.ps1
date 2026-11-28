#requires -Version 5.1
<#
Refresh release-kit\outgoing from dist\ after a signed build.
Refuses to copy NotSigned artifacts unless -AllowUnsigned is passed (pre-sign packaging only).
#>
[CmdletBinding()]
param([switch]$AllowUnsigned)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
Set-Location $root

$setup = Join-Path $root 'dist\PromptAtelier-Setup-1.2.1-x64.exe'
$portable = Join-Path $root 'dist\PromptAtelier-Portable-1.2.1-x64.exe'
$out = Join-Path $root 'release-kit\outgoing'

foreach ($file in @($setup, $portable)) {
  if (-not (Test-Path -LiteralPath $file)) { throw "Missing: $file" }
  $sig = Get-AuthenticodeSignature -LiteralPath $file
  if ($sig.Status -ne 'Valid' -and -not $AllowUnsigned) {
    throw "$file is $($sig.Status). Sign it first, or pass -AllowUnsigned for a pre-sign package."
  }
}

New-Item -ItemType Directory -Force -Path $out | Out-Null
foreach ($file in @($setup, $portable)) {
  $dst = Join-Path $out (Split-Path $file -Leaf)
  if (Test-Path -LiteralPath $dst) { Remove-Item -LiteralPath $dst -Force }
  New-Item -ItemType HardLink -Path $dst -Target $file | Out-Null
}
$hashLines = foreach ($file in @($setup, $portable)) {
  $h = (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash.ToLowerInvariant()
  '{0}  {1}' -f $h, (Split-Path $file -Leaf)
}
$hashLines | Set-Content -LiteralPath (Join-Path $out 'SHA256SUMS.txt') -Encoding ASCII
Write-Host "Refreshed $out" -ForegroundColor Green
Get-ChildItem -LiteralPath $out | Select-Object Name, Length | Format-Table
