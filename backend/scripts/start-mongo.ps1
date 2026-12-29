# Starts a persistent local MongoDB instance using either an installed mongod
# or the cached MongoDB 8.2.6 binary in %USERPROFILE%\.cache\mongodb-binaries.
$ErrorActionPreference = "Stop"

$listening = Get-NetTCPConnection -LocalPort 27017 -State Listen -ErrorAction SilentlyContinue
if ($listening) {
    Write-Host "MongoDB is already listening on 127.0.0.1:27017"
    exit 0
}

$mongodPath = (Get-Command mongod -ErrorAction SilentlyContinue).Source
if (-not $mongodPath) {
    $cached = Get-ChildItem "$env:USERPROFILE\.cache\mongodb-binaries" -Filter "mongod*.exe" -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if ($cached) {
        $mongodPath = $cached.FullName
    }
}

if (-not $mongodPath) {
    Write-Error "mongod executable not found. Install MongoDB Community Server (winget install MongoDB.Server) or update MONGODB_URI in backend/.env."
    exit 1
}

$dataDir = Join-Path $PSScriptRoot "..\.mongodb-data"
if (-not (Test-Path $dataDir)) {
    New-Item -ItemType Directory -Path $dataDir -Force | Out-Null
}

Write-Host "Starting MongoDB from: $mongodPath"
Write-Host "Persistent data dir:   $dataDir"
& $mongodPath --dbpath $dataDir --bind_ip 127.0.0.1 --port 27017
