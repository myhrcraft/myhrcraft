# Runs HRCraft on this computer only. Nothing here touches AWS or any online database.
#
#   npm run local         start the local database and the site at http://localhost:3000
#   npm run local:reset   wipe the local test data and start again from clean sample data
#   npm run local:stop    stop the local database
#
# The database lives in .localdb in this folder. It uses the Postgres program already installed on
# this computer, and runs as its own private copy on port 5544, separate from your Postgres service.

param(
  [switch]$Reset,
  [switch]$Stop
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$pgBin = Get-ChildItem "C:\Program Files\PostgreSQL" -Directory -ErrorAction SilentlyContinue |
  Sort-Object { [int]$_.Name } -Descending |
  Select-Object -First 1 |
  ForEach-Object { Join-Path $_.FullName "bin" }
if (-not $pgBin) { throw "PostgreSQL was not found in C:\Program Files\PostgreSQL. Install it, then run this again." }

$data = Join-Path $root ".localdb\data"
$log = Join-Path $root ".localdb\postgres.log"
$env:PGPASSWORD = "hrcraft"
$env:UI_PREVIEW = "false"

function Test-DbRunning {
  & "$pgBin\pg_isready.exe" -h localhost -p 5544 -q
  return $LASTEXITCODE -eq 0
}

if ($Stop) {
  if (Test-DbRunning) { & "$pgBin\pg_ctl.exe" -D $data -m fast -w stop }
  Write-Host "Local database stopped."
  return
}

# Safety check: this script only ever works against the local copy.
if (-not (Test-Path ".env")) { Copy-Item ".env.example" ".env" }
$dbLine = Select-String -Path ".env" -Pattern '^DATABASE_URL=' | Select-Object -First 1
if (-not $dbLine -or $dbLine.Line -notmatch '@localhost:5544/') {
  throw "DATABASE_URL in .env does not point at localhost:5544. Refusing to run so online data cannot be changed."
}

if (-not (Test-Path $data)) {
  Write-Host "Creating the local database (first run only)..."
  New-Item -ItemType Directory -Force (Split-Path $data) | Out-Null
  $pwFile = Join-Path $root ".localdb\pw.tmp"
  [IO.File]::WriteAllText($pwFile, "hrcraft")
  & "$pgBin\initdb.exe" -D $data -U hrcraft --pwfile=$pwFile -A scram-sha-256 -E UTF8 --locale=C
  Remove-Item $pwFile
  if ($LASTEXITCODE -ne 0) { throw "Could not create the local database." }
}

if (-not (Test-DbRunning)) {
  # Not piped: Postgres inherits the pipe and keeps it open, so a pipeline here would never finish.
  & "$pgBin\pg_ctl.exe" -D $data -o "-p 5544" -l $log -w start
  if ($LASTEXITCODE -ne 0) { throw "The local database did not start. See $log" }
}

if ($Reset) {
  Write-Host "Removing the old test data..."
  & "$pgBin\dropdb.exe" -h localhost -p 5544 -U hrcraft --if-exists hrcraft
  if (Test-Path "uploads") { Remove-Item -Recurse -Force "uploads\*" }
}

& "$pgBin\psql.exe" -h localhost -p 5544 -U hrcraft -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname = 'hrcraft'" | Tee-Object -Variable exists | Out-Null
if (-not $exists) { & "$pgBin\createdb.exe" -h localhost -p 5544 -U hrcraft hrcraft }

npx prisma generate
if ($LASTEXITCODE -ne 0) { throw "prisma generate failed." }
npx prisma migrate deploy
if ($LASTEXITCODE -ne 0) { throw "Database setup failed." }
npm run db:seed
if ($LASTEXITCODE -ne 0) { throw "Loading the sample data failed." }

Write-Host ""
Write-Host "Ready at http://localhost:3000 (test logins are in docs/LOCAL-TESTING.md). Press Ctrl+C to stop the site."
Write-Host ""
npm run dev
