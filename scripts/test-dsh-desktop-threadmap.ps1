[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)] [string] $DesktopExe,
    [Parameter(Mandatory = $true)] [string] $Zip,
    [Parameter(Mandatory = $true)] [string] $PlaywrightModule
)

$ErrorActionPreference = 'Stop'
$desktop = (Get-Item -LiteralPath $DesktopExe).FullName
$archive = (Get-Item -LiteralPath $Zip).FullName
$scratch = Join-Path ([IO.Path]::GetTempPath()) ('threadmap-smoke-' + [guid]::NewGuid().ToString('N'))
$homeForTest = Join-Path $scratch 'home'
$profile = Join-Path $homeForTest 'profiles/desktop/package.json'
$data = Join-Path $scratch 'user data'
$setup = Join-Path $PSScriptRoot 'threadmap-desktop.ps1'

$savedHome = $env:DSH_HOME
$savedTelemetry = $env:DSH_TELEMETRY_DISABLED
$savedOffline = $env:npm_config_offline
try {
    $env:DSH_HOME = $homeForTest
    $env:DSH_TELEMETRY_DISABLED = '1'
    $env:npm_config_offline = 'true'
    & node (Join-Path $PSScriptRoot 'init-dsh-desktop-test-profile.mjs') $desktop $data (Resolve-Path -LiteralPath $PlaywrightModule).Path
    if ($LASTEXITCODE -ne 0) { throw "Desktop profile initialization failed ($LASTEXITCODE)" }
    foreach ($operation in @('Install', 'Upgrade')) {
        & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $setup $operation -DesktopExe $desktop -DshHome $homeForTest -Package $archive
        if ($LASTEXITCODE -ne 0) { throw "ThreadMap $operation failed ($LASTEXITCODE)" }
        $manifest = Get-Content -LiteralPath $profile -Raw -Encoding UTF8 | ConvertFrom-Json
        if ($manifest.dependencies.'dsh-threadmap' -notlike 'link:*') { throw "Expected ThreadMap in the Desktop profile after $operation" }
    }
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $setup Uninstall -DesktopExe $desktop -DshHome $homeForTest
    if ($LASTEXITCODE -ne 0) { throw "ThreadMap removal failed ($LASTEXITCODE)" }
    $manifest = Get-Content -LiteralPath $profile -Raw -Encoding UTF8 | ConvertFrom-Json
    if ($manifest.dependencies.'dsh-threadmap') { throw 'Uninstall left ThreadMap registered in the Desktop profile' }
    Write-Output 'ThreadMap installation, upgrade, Profile validation and removal passed'
    Write-Output "Test DSH Home: $homeForTest"
} finally {
    $env:DSH_HOME = $savedHome
    $env:DSH_TELEMETRY_DISABLED = $savedTelemetry
    $env:npm_config_offline = $savedOffline
}
