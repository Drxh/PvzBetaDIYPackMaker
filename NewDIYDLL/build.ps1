param(
    [string]$BuildDirectory = '',
    [string]$OutputDirectory = ''
)
$ErrorActionPreference = 'Stop'

# Build with the public interface snapshots shipped in this directory.
$project = $PSScriptRoot
if (-not $BuildDirectory) {
    $BuildDirectory = Join-Path $project 'bin\obj'
}
$gxx = 'C:\MinGW\bin\g++.exe'
$windres = 'C:\MinGW\bin\windres.exe'

New-Item -ItemType Directory -Force -Path $buildDirectory | Out-Null
$resourceObject = Join-Path $buildDirectory 'new_diy_dll_resource.o'
if (-not $OutputDirectory) {
    $OutputDirectory = Join-Path $project 'bin'
}
$output = Join-Path $outputDirectory 'NewDIYDLL.dll'
New-Item -ItemType Directory -Force -Path $outputDirectory | Out-Null

& $windres (Join-Path $project 'resources\new_diy_dll.rc') -O coff -o $resourceObject
if ($LASTEXITCODE -ne 0) { throw 'resource compilation failed' }

& $gxx -std=c++17 -O2 -m32 -shared -static-libgcc -static-libstdc++ `
    '-I' (Join-Path $project 'include') `
    (Join-Path $project 'src\new_diy_dll.cpp') $resourceObject `
    '-Wl,--subsystem,windows' -o $output
if ($LASTEXITCODE -ne 0) { throw 'DLL compilation failed' }

Write-Host "Build succeeded: $output"
