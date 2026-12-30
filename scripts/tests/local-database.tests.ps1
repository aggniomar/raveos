# Run with: powershell -File scripts/tests/local-database.tests.ps1
$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "..\local-database.ps1")

$cases = @(
    @{ Uri = "mongodb://localhost:27017/raveos_dev"; Local = $true }
    @{ Uri = "mongodb://127.0.0.1:27017"; Local = $true }
    @{ Uri = "mongodb://[::1]:27017/raveos_dev"; Local = $true }
    @{ Uri = "mongodb://user:pass@localhost:27017/raveos_dev?authSource=admin"; Local = $true }
    @{ Uri = "mongodb+srv://user:pass@cluster.example.net/raveos"; Local = $false }
    @{ Uri = "mongodb+srv://localhost/raveos"; Local = $false }
    @{ Uri = "mongodb://db.example.net:27017/raveos"; Local = $false }
    @{ Uri = "mongodb://localhost:27017,db.example.net:27017/raveos"; Local = $false }
    @{ Uri = "mongodb://localhost:secret@db.example.net/raveos"; Local = $false }
    @{ Uri = "mongodb://localhost.example.net/raveos"; Local = $false }
    @{ Uri = ""; Local = $false }
)

$failed = 0
foreach ($case in $cases) {
    $actual = Test-LocalMongoUri $case.Uri
    if ($actual -ne $case.Local) {
        $failed++
        Write-Host "FAIL '$($case.Uri)': expected $($case.Local), got $actual"
    }
}

# A new settings file must be local, complete, and different every time.
$dir = Join-Path ([IO.Path]::GetTempPath()) ([Guid]::NewGuid())
New-Item -ItemType Directory $dir | Out-Null
try {
    $first = Join-Path $dir "first"
    $second = Join-Path $dir "second"
    New-LocalSettingsFile $first
    New-LocalSettingsFile $second
    $text = Get-Content $first -Raw
    if ($text -notmatch "(?m)^MONGODB_URI=mongodb://localhost:27018\r?$") { $failed++; Write-Host "FAIL new settings are not local" }
    if ($text -notmatch "(?m)^SEED_DEMO_DATA=false\r?$") { $failed++; Write-Host "FAIL demo data is not off" }
    if ($text -notmatch "(?m)^JWT_SECRET=\S{32,}\r?$") { $failed++; Write-Host "FAIL JWT secret is too short" }
    if ($text -eq (Get-Content $second -Raw)) { $failed++; Write-Host "FAIL secrets are not random" }
} finally {
    Remove-Item $dir -Recurse -Force
}

if ($failed -gt 0) { Write-Host "$failed failed"; exit 1 }
Write-Host "All local database checks passed"
