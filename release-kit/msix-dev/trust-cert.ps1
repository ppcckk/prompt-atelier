$ErrorActionPreference = 'Stop'
$cer = Join-Path $PSScriptRoot 'PromptAtelier-Test.cer'
if (-not (Test-Path -LiteralPath $cer)) { throw "Missing certificate: $cer" }
certutil -addstore -f TrustedPeople $cer
certutil -addstore -f Root $cer
Write-Host 'TrustedPeople and Root updated for Prompt Atelier Test.'
