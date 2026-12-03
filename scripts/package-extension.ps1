$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$source = Join-Path $root "extension"
$release = Join-Path $root "release"
$output = Join-Path $release "persona-atlas-extension.zip"
New-Item -ItemType Directory -Force -Path $release | Out-Null
if (Test-Path -LiteralPath $output) {
  Remove-Item -LiteralPath $output -Force
}
Compress-Archive -Path (Join-Path $source "*") -DestinationPath $output -CompressionLevel Optimal
Write-Output $output
