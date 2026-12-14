[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)] [string] $DesktopExe,
    [Parameter(Mandatory = $true)] [string] $Zip
)

$ErrorActionPreference = 'Stop'
$desktop = (Get-Item -LiteralPath $DesktopExe).FullName
$archive = (Get-Item -LiteralPath $Zip).FullName
$scratch = Join-Path ([IO.Path]::GetTempPath()) ('threadmap-smoke-' + [guid]::NewGuid().ToString('N'))
$homeForTest = Join-Path $scratch 'home'
$profile = Join-Path $homeForTest 'profiles/desktop/package.json'
$data = Join-Path $scratch 'user data'
$package = Join-Path $scratch 'plugin zip'
$expected = ((Get-Content -LiteralPath "$archive.sha256" -Raw).Split(' '))[0]
if ((Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash -ne $expected) { throw 'Unexpected ThreadMap ZIP checksum' }
Expand-Archive -LiteralPath $archive -DestinationPath $package

$savedHome = $env:DSH_HOME
$savedTelemetry = $env:DSH_TELEMETRY_DISABLED
$savedOffline = $env:npm_config_offline
try {
    $env:DSH_HOME = $homeForTest
    $env:DSH_TELEMETRY_DISABLED = '1'
    $env:npm_config_offline = 'true'
    $app = Start-Process -FilePath $desktop -ArgumentList ('--user-data-dir="' + $data + '"') -WindowStyle Hidden -PassThru
    try {
        $deadline = [DateTime]::UtcNow.AddSeconds(60)
        while (-not (Test-Path -LiteralPath $profile -PathType Leaf)) {
            if ($app.HasExited -or [DateTime]::UtcNow -ge $deadline) { throw 'Desktop did not initialize the test profile' }
            Start-Sleep -Milliseconds 250
        }
    } finally {
        if (-not $app.HasExited) {
            $null = & taskkill.exe /PID $app.Id /T /F
            $app.WaitForExit(10000) | Out-Null
        }
    }
    $installer = Join-Path $package 'install-dsh-desktop-threadmap.ps1'
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $installer -DesktopExe $desktop -DshHome $homeForTest
    if ($LASTEXITCODE -ne 0) { throw "ThreadMap installation failed ($LASTEXITCODE)" }
    $manifest = Get-Content -LiteralPath $profile -Raw -Encoding UTF8 | ConvertFrom-Json
    if ($manifest.dependencies.'dsh-threadmap' -notlike 'link:*') { throw 'Expected ThreadMap in the initialized Desktop profile' }
    $launcher = Join-Path (Split-Path -Parent $desktop) 'resources/runtime/cli/bin/dsh.cmd'
    & $launcher plugin --profile desktop remove dsh-threadmap
    if ($LASTEXITCODE -ne 0) { throw "ThreadMap removal failed ($LASTEXITCODE)" }
    Write-Output 'ThreadMap installation, Profile validation and removal passed'
} finally {
    $env:DSH_HOME = $savedHome
    $env:DSH_TELEMETRY_DISABLED = $savedTelemetry
    $env:npm_config_offline = $savedOffline
}
