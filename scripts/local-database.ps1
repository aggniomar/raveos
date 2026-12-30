# True only when every host in the connection string is this PC.
function Test-LocalMongoUri([string]$Uri) {
    if ($Uri -notmatch '^mongodb://([^/?]+)') { return $false }
    $authority = $Matches[1]
    $hostList = $authority.Substring($authority.LastIndexOf('@') + 1)
    foreach ($entry in $hostList.Split(',')) {
        if ($entry -notmatch '^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$') { return $false }
    }
    return $true
}

function New-RandomSecret([int]$Bytes) {
    $buffer = New-Object byte[] $Bytes
    $generator = [Security.Cryptography.RandomNumberGenerator]::Create()
    try { $generator.GetBytes($buffer) } finally { $generator.Dispose() }
    return [BitConverter]::ToString($buffer).Replace('-', '').ToLowerInvariant()
}

# Development settings: local database, random secrets, no demo data.
function New-LocalSettingsFile([string]$Path) {
    @(
        "# Local development only. Created by scripts/start-backend.ps1. Never commit."
        "MONGODB_URI=mongodb://localhost:27018"
        "MONGODB_DATABASE=raveos_dev"
        "JWT_SECRET=$(New-RandomSecret 32)"
        "JWT_EXPIRATION=86400000"
        "ADMIN_EMAIL=admin@raveos.local"
        "ADMIN_PASSWORD=$(New-RandomSecret 12)"
        "MANAGER_EMAIL="
        "MANAGER_PASSWORD="
        "STAFF_EMAIL="
        "STAFF_PASSWORD="
        "CORS_ORIGINS=http://localhost:5173"
        "SEED_DEMO_DATA=false"
    ) | Set-Content -Path $Path -Encoding ASCII
}
