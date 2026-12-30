# Starts the API on the local Docker database, with the settings in .env.local.
# -Live uses .env and can write to the live database.
param([switch]$Live)

$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "local-database.ps1")

$rootDir = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$backendDir = Join-Path $rootDir "backend"
$envFile = Join-Path $rootDir $(if ($Live) { ".env" } else { ".env.local" })

if (-not $Live -and -not (Test-Path $envFile)) {
    New-LocalSettingsFile $envFile
    Write-Host "Created .env.local. The local admin email and password are in that file."
}

# Spring reads these before the settings file, so a leftover value could change the database.
Get-ChildItem Env: | Where-Object { $_.Name -like "SPRING_*" } | ForEach-Object { Remove-Item "Env:$($_.Name)" }
. (Join-Path $PSScriptRoot "load-env.ps1") -EnvFile $envFile

# Java: JAVA_HOME if set, otherwise java on PATH.
if ($env:JAVA_HOME) {
    if (-not (Test-Path (Join-Path $env:JAVA_HOME "bin\java.exe"))) {
        Write-Error "JAVA_HOME is set to '$env:JAVA_HOME' but bin\java.exe was not found there."
    }
    $env:Path = "$env:JAVA_HOME\bin;" + $env:Path
} elseif (-not (Get-Command java -ErrorAction SilentlyContinue)) {
    Write-Error "Java 17 not found. Install a JDK 17 and set JAVA_HOME or add java to PATH."
}

# Maven: wrapper in backend\, then mvn on PATH, then MAVEN_HOME\bin.
$mvnwPath = Join-Path $backendDir "mvnw.cmd"
if (Test-Path $mvnwPath) {
    $mvn = (Resolve-Path $mvnwPath).Path
} elseif (Get-Command mvn -ErrorAction SilentlyContinue) {
    $mvn = "mvn"
} elseif ($env:MAVEN_HOME -and (Test-Path (Join-Path $env:MAVEN_HOME "bin\mvn.cmd"))) {
    $mvn = Join-Path $env:MAVEN_HOME "bin\mvn.cmd"
} else {
    Write-Error "Maven not found. Expected backend\mvnw.cmd, mvn on PATH, or MAVEN_HOME pointing to a Maven install."
}

if (-not $env:MONGODB_URI) {
    Write-Error "MONGODB_URI is not set. Check $envFile."
}
if (-not $env:JWT_SECRET) {
    Write-Error "JWT_SECRET is not set. Check $envFile."
}
if (-not $env:ADMIN_PASSWORD) {
    Write-Error "ADMIN_PASSWORD is not set. Check $envFile."
}

if ($Live) {
    Write-Warning "Using .env: this run can write to the live database."
} elseif (-not (Test-LocalMongoUri $env:MONGODB_URI)) {
    Write-Error "Refused: MONGODB_URI in .env.local is not a database on this PC."
} else {
    docker compose -f (Join-Path $rootDir "compose.yaml") up -d --wait
    if ($LASTEXITCODE -ne 0) { Write-Error "The local database did not start. Is Docker Desktop running?" }
}

Write-Host "Starting RaveOS backend on Java 17..."
Set-Location $backendDir
& $mvn spring-boot:run
