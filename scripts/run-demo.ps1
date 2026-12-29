<#
  Starts the whole MODANO demo: Firebase emulators, server and website.

  .\start-demo.cmd            start, keeping the accounts and pictures from last time
  .\start-demo.cmd -Fresh     start again with clean demo data
  .\start-demo.cmd -Rebuild   rebuild the website even if nothing changed

  .\start-demo.cmd -Stop     save and stop from another window

  Keep this window open. Press Ctrl+C here once to stop everything and save.
#>
param([switch]$Fresh, [switch]$Rebuild, [switch]$NoBrowser, [switch]$Stop)
$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot
$host.UI.RawUI.WindowTitle = "MODANO - keep this window open"
$python = Join-Path $root ".venv\Scripts\python.exe"
$state = Join-Path $root ".demo"
$data = Join-Path $state "data"
$logs = Join-Path $state "logs"
# A long temp path makes Java use normal connections; short socket files fail on some PCs.
$temp = Join-Path $state "temporary-files-for-the-firebase-emulators-kept-in-a-long-path-on-purpose"
New-Item -ItemType Directory -Force $logs, $temp | Out-Null
$stopFile = Join-Path $state "stop"
$started = @()
if ($Stop) { New-Item -ItemType File -Force $stopFile | Out-Null; Write-Host "Asked the demo to save and stop."; exit }
Remove-Item $stopFile -ErrorAction SilentlyContinue

function Test-Port($port) {
  $client = New-Object Net.Sockets.TcpClient
  try { $client.Connect("127.0.0.1", $port); return $true } catch { return $false } finally { $client.Dispose() }
}
function Wait-Port($port, $name, $process, $seconds = 120) {
  for ($i = 0; $i -lt $seconds * 2; $i++) {
    if (Test-Port $port) { return }
    if ($process.HasExited) { break }
    Start-Sleep -Milliseconds 500
  }
  throw "$name did not start. Look in $logs."
}
function Start-Part($name, $exe, $arguments, $folder) {
  $p = Start-Process $exe -ArgumentList $arguments -WorkingDirectory $folder -PassThru -WindowStyle Hidden `
    -RedirectStandardOutput (Join-Path $logs "$name.log") -RedirectStandardError (Join-Path $logs "$name-errors.log")
  $null = $p.Handle
  $script:started += $p
  return $p
}
# Runs a tool without treating its normal progress messages as failures.
function Invoke-Tool($name, $exe, $arguments, $folder) {
  $p = Start-Part $name $exe $arguments $folder
  $p.WaitForExit()
  if ($p.ExitCode -ne 0) { throw "$name failed. Look in $logs." }
}

# Double-clicking twice should show the app, not an error.
$busy = @(3000, 5000, 8080, 9099, 9199 | Where-Object { Test-Port $_ })
if ($busy.Count -eq 5) {
  Write-Host "MODANO is already running. Opening it in your browser." -ForegroundColor Green
  if (-not $NoBrowser) { Start-Process "http://localhost:3000/sign-in" }
  exit
}
if ($busy) {
  Write-Host "MODANO cannot start yet, because another program is using port $($busy -join ', ')." -ForegroundColor Red
  Write-Host "If you have just closed MODANO, wait 10 seconds and try again. Otherwise restart the computer."
  exit 1
}
$missing = @()
if (-not (Test-Path $python)) { $missing += "the server's Python folder (.venv)" }
if (-not (Test-Path (Join-Path $root "frontend\node_modules"))) { $missing += "the website's parts (frontend\node_modules)" }
foreach ($tool in "node", "java") { if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) { $missing += $tool } }
if ($missing) {
  Write-Host "MODANO is not set up on this computer. Missing: $($missing -join ', ')." -ForegroundColor Red
  exit 1
}

try {
  $env:TMP = $temp; $env:TEMP = $temp
  $env:FIREBASE_EMULATOR = "true"
  # Picture links stay valid for a whole day of demos.
  $env:MEDIA_URL_TTL_SECONDS = "43200"

  if ($Fresh -and (Test-Path $data)) {
    Move-Item $data "$data-before-$(Get-Date -Format yyyyMMdd-HHmmss)"
  }
  $import = if (Test-Path (Join-Path $data "firebase-export-metadata.json")) { "--import=.demo/data" } else { "" }

  Write-Host "1/4 Starting the database..."
  $emulators = Start-Part "emulators" "cmd.exe" "/c npx --yes firebase-tools@14.27.0 emulators:start --project demo-modano --only auth,firestore,storage $import" $root
  9099, 8080, 9199 | ForEach-Object { Wait-Port $_ "The database" $emulators 180 }

  Write-Host "2/4 Adding demo pieces..."
  Invoke-Tool "seed" $python "scripts/seed_demo.py" (Join-Path $root "backend")

  Write-Host "3/4 Starting the server..."
  function Start-Server { Start-Part "server" $python "-m uvicorn app.main:app --host 127.0.0.1 --port 5000" (Join-Path $root "backend") }
  function Start-Website { Start-Part "website" "cmd.exe" "/c npm run start" (Join-Path $root "frontend") }
  $server = Start-Server
  Wait-Port 5000 "The server" $server 60

  $site = Join-Path $root "frontend"
  $built = Get-Item (Join-Path $site ".next\BUILD_ID") -ErrorAction SilentlyContinue
  $changed = Get-ChildItem (Join-Path $site "src"), (Join-Path $site "public"), (Join-Path $site "next.config.ts") -Recurse -File |
    Where-Object { $built -and $_.LastWriteTime -gt $built.LastWriteTime } | Select-Object -First 1
  if ($Rebuild -or -not $built -or $changed) {
    Write-Host "    Building the website (about a minute)..."
    Invoke-Tool "build" "cmd.exe" "/c npm run build" $site
  }
  Write-Host "4/4 Starting the website..."
  $web = Start-Website
  Wait-Port 3000 "The website" $web 60

  Write-Host ""
  Write-Host "MODANO is ready at http://localhost:3000" -ForegroundColor Green
  Write-Host "Sign in with ayesha@modano.com and DemoPassword123! (demo account, this PC only)"
  Write-Host "Keep this window open. Press Ctrl+C to stop and save."
  if (-not $NoBrowser) { Start-Process "http://localhost:3000/sign-in" }

  $restarts = 0
  while (-not (Test-Path $stopFile)) {
    if ($emulators.HasExited) { throw "The database stopped. Look in $logs, then start again." }
    # A crash in the middle of a demo should cost seconds, not the whole demo.
    if (($server.HasExited -or $web.HasExited) -and $restarts -ge 10) {
      throw "A part of the demo keeps stopping. Look in $logs, then start again."
    }
    if ($server.HasExited) {
      $restarts++
      Copy-Item (Join-Path $logs "server-errors.log") (Join-Path $logs "server-crash-$restarts.log")
      Write-Host "The server stopped. Starting it again..."
      $server = Start-Server
    }
    if ($web.HasExited) {
      $restarts++
      Write-Host "The website stopped. Starting it again..."
      $web = Start-Website
    }
    Start-Sleep -Seconds 2
  }
}
catch {
  Write-Host ""
  Write-Host "MODANO could not start or had to stop:" -ForegroundColor Red
  Write-Host "  $($_.Exception.Message)"
  Write-Host "Send Claude a screenshot of this window."
  $failed = $true
}
finally {
  if (Test-Port 8080) {
    Write-Host "Saving demo data..."
    Push-Location $root
    cmd.exe /c "npx --yes firebase-tools@14.27.0 emulators:export .demo/data --project demo-modano --force > .demo\logs\save.log 2>&1"
    if ($LASTEXITCODE -eq 0) { Write-Host "Saved." } else { Write-Host "Could not save. Look in $logs\save.log" }
    Pop-Location
  }
  foreach ($part in $started) {
    if (-not $part.HasExited) { cmd.exe /c "taskkill /PID $($part.Id) /T /F >nul 2>&1" }
  }
}
if ($failed) { exit 1 }
