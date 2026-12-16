$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "load-env.ps1")

$backendDir = Join-Path $PSScriptRoot "..\backend"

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
    Write-Error "MONGODB_URI is not set. Copy .env.example to .env and add your MongoDB Atlas connection string."
}
if (-not $env:JWT_SECRET) {
    Write-Error "JWT_SECRET is not set. Copy .env.example to .env first."
}
if (-not $env:ADMIN_PASSWORD) {
    Write-Error "ADMIN_PASSWORD is not set. Copy .env.example to .env first."
}

Write-Host "Starting RaveOS backend on Java 17..."
Set-Location $backendDir
& $mvn spring-boot:run
