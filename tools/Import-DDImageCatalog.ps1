param(
    [Parameter(Mandatory = $true)]
    [string]$SourcePath,

    [Parameter(Mandatory = $true)]
    [string]$DestinationPath
)

$entries = foreach ($line in Get-Content -LiteralPath $SourcePath -Encoding UTF8) {
    if ($line -match '^(?<address>[0-9A-Fa-f]{8})//DDImage\*\s*//"(?<name>[^"]+)"') {
        [PSCustomObject]@{
            Address = "0x$($matches.address.ToUpperInvariant())"
            Name = $matches.name
        }
    }
}

if (-not $entries) {
    throw "No DDImage entries were found in $SourcePath"
}

$moduleLines = @(
    '// Generated from 全局变量.txt. Do not edit individual entries by hand.',
    '// This catalog intentionally contains only values explicitly marked DDImage*.',
    'export const ddImageCatalog = Object.freeze(['
)

foreach ($entry in $entries) {
    $moduleLines += "  Object.freeze({ address: '$($entry.Address)', name: '$($entry.Name)' }),"
}

$moduleLines += @(
    ']);',
    '',
    'export function findDDImage(query) {',
    '  const normalized = String(query ?? "").trim().toUpperCase();',
    '  return ddImageCatalog.find((entry) => entry.address === normalized || entry.name === normalized) ?? null;',
    '}',
    '',
    'export function searchDDImages(query) {',
    '  const normalized = String(query ?? "").trim().toUpperCase();',
    '  return normalized ? ddImageCatalog.filter((entry) => entry.address.includes(normalized) || entry.name.includes(normalized)) : ddImageCatalog;',
    '}'
)

$destinationDirectory = Split-Path -Parent $DestinationPath
New-Item -ItemType Directory -Path $destinationDirectory -Force | Out-Null
Set-Content -LiteralPath $DestinationPath -Value $moduleLines -Encoding UTF8
Write-Output "Imported $($entries.Count) DDImage mappings into $DestinationPath"
