param(
  [switch]$InitOnly,
  [switch]$Stop
)

$ErrorActionPreference = "Stop"

$mysqlBase = "C:\Program Files\MySQL\MySQL Server 8.4"
$mysqldExe = Join-Path $mysqlBase "bin\mysqld.exe"
$mysqlExe = Join-Path $mysqlBase "bin\mysql.exe"
$mysqlAdminExe = Join-Path $mysqlBase "bin\mysqladmin.exe"

if (-not (Test-Path $mysqldExe)) {
  Write-Error "MySQL Server 8.4 not found at $mysqlBase. Install it with: winget install Oracle.MySQL"
  exit 1
}

$appDataRoot = Join-Path $env:LOCALAPPDATA "NexaHR"
$dataDir = Join-Path $appDataRoot "mysql-data"
$iniPath = Join-Path $appDataRoot "my.ini"
$logPath = Join-Path $appDataRoot "mysql-error.log"

if ($Stop) {
  $procs = Get-Process -Name "mysqld" -ErrorAction SilentlyContinue
  if ($procs) {
    $procs | Stop-Process -Force
    Write-Output "Stopped local mysqld process."
  } else {
    Write-Output "No mysqld process is running."
  }
  exit 0
}

New-Item -ItemType Directory -Force -Path $appDataRoot | Out-Null

$baseSlash = $mysqlBase -replace "\\", "/"
$dataSlash = $dataDir -replace "\\", "/"
$logSlash = $logPath -replace "\\", "/"

$iniContent = @"
[mysqld]
basedir=$baseSlash
datadir=$dataSlash
port=3306
bind-address=127.0.0.1
character-set-server=utf8mb4
collation-server=utf8mb4_unicode_ci
log-error=$logSlash
"@

Set-Content -Path $iniPath -Value $iniContent -Encoding ASCII

if (-not (Test-Path (Join-Path $dataDir "mysql"))) {
  New-Item -ItemType Directory -Force -Path $dataDir | Out-Null
  Write-Output "Initializing MySQL 8.4 data directory at $dataDir..."
  & $mysqldExe "--defaults-file=$iniPath" "--initialize-insecure" "--console"
  if ($LASTEXITCODE -ne 0) {
    Write-Error "mysqld --initialize-insecure failed with exit code $LASTEXITCODE"
    exit $LASTEXITCODE
  }
}

if ($InitOnly) {
  Write-Output "MySQL data directory initialized."
  exit 0
}

$listening = Get-NetTCPConnection -LocalPort 3306 -State Listen -ErrorAction SilentlyContinue
if (-not $listening) {
  Write-Output "Starting MySQL 8.4 server on 127.0.0.1:3306..."
  Start-Process -FilePath $mysqldExe -ArgumentList "--defaults-file=$iniPath" -WindowStyle Hidden
  for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep -Milliseconds 500
    $listening = Get-NetTCPConnection -LocalPort 3306 -State Listen -ErrorAction SilentlyContinue
    if ($listening) { break }
  }
  if (-not $listening) {
    Write-Error "MySQL failed to listen on port 3306. Check $logPath"
    exit 1
  }
} else {
  Write-Output "MySQL is already listening on port 3306."
}

Write-Output "MySQL 8.4 is ready on 127.0.0.1:3306."
