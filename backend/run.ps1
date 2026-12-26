$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$python = Join-Path $root '.venv\Scripts\python.exe'
if (-not (Test-Path $python)) {
    throw "Missing virtualenv at $python. Create it with Python 3.12 first."
}
Set-Location (Join-Path $root 'backend')
& $python -m uvicorn app.main:app --host 127.0.0.1 --port 5000 --reload
