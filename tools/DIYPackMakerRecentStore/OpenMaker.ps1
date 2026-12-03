$ErrorActionPreference = 'Stop'
$bridgePath = Join-Path $PSScriptRoot 'bin\DIYPackMakerRecentStore.exe'
$pagePath = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..\index.html'))

function Test-RecentStore {
    try {
        $payload = Invoke-RestMethod -Uri 'http://127.0.0.1:31283/projects' -TimeoutSec 2
        return $payload.version -eq 1 -and $null -ne $payload.entries
    } catch { return $false }
}

if (-not (Test-RecentStore)) {
    if (-not (Test-Path -LiteralPath $bridgePath)) {
        & (Join-Path $PSScriptRoot 'build.cmd')
        if ($LASTEXITCODE -ne 0) { throw 'Recent-project cache build failed. Install the .NET 8 SDK and try again.' }
    }
    Start-Process -FilePath $bridgePath -WindowStyle Hidden
    $ready = $false
    for ($attempt = 0; $attempt -lt 10; $attempt++) {
        if (Test-RecentStore) { $ready = $true; break }
        Start-Sleep -Milliseconds 300
    }
    if (-not $ready) { throw 'Recent-project cache did not start. Check port 31283 and the .NET 8 runtime.' }
}
# Open only after the cache is available. Reuse it across browser restarts.
Start-Process -FilePath $pagePath
