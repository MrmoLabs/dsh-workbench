[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)] [string] $DesktopExe,
    [string] $Overlay,
    [string] $DshHome = $(if ($env:DSH_HOME) { $env:DSH_HOME } else { Join-Path $env:USERPROFILE '.dsh' })
)

$ErrorActionPreference = 'Stop'
$exe = Get-Item -LiteralPath $DesktopExe
$release = $exe.VersionInfo.FileVersion
if ($release -notin @('0.2.2-rc.5', '0.3.0-rc.1', '0.3.0-rc.2', '0.3.0-rc.3', '0.3.0-rc.4')) {
    throw "DSH Desktop $release has no matching ThreadMap adapter."
}
if (Get-Process -Name $exe.BaseName -ErrorAction SilentlyContinue | Where-Object Path -EQ $exe.FullName) {
    throw 'Quit DSH Desktop from the Application menu before installing ThreadMap.'
}

$homePath = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($DshHome)
$profile = Join-Path $homePath 'profiles/desktop'
$manifest = Join-Path $profile 'package.json'
if (-not (Test-Path -LiteralPath $manifest -PathType Leaf)) {
    throw "Open DSH Desktop once with DSH_HOME set to '$homePath', then fully quit it and run this installer again."
}
$resources = Join-Path $exe.DirectoryName 'resources'
$launcher = Join-Path $resources 'runtime/cli/bin/dsh.cmd'
$asar = Join-Path $resources 'app.asar'
$helper = Join-Path $PSScriptRoot 'dsh-rc5-desktop-package.mjs'
if (-not $Overlay) { $Overlay = Join-Path $PSScriptRoot 'overlay' }
$overlayPath = (Resolve-Path -LiteralPath $Overlay).Path
$stamp = (Get-Date -Format 'yyyyMMdd-HHmmss-fff') + '-' + [guid]::NewGuid().ToString('N').Substring(0, 8)
$localPackages = Join-Path $homePath 'local-packages'
$package = Join-Path $localPackages "dsh-threadmap-desktop-$release-$stamp"
$backup = Join-Path $localPackages "dsh-threadmap-profile-backup-$stamp"
$profileFiles = @('package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml', 'cordis.patch.yml')

function Get-CurrentThreadMap {
    if (Test-Path -LiteralPath $manifest -PathType Leaf) {
        (Get-Content -LiteralPath $manifest -Raw -Encoding UTF8 | ConvertFrom-Json).dependencies.'dsh-threadmap'
    }
}

function Invoke-PackageTool([string] $operation, [string] $source) {
    $stdout = Join-Path $backup "$operation.out"
    $stderr = Join-Path $backup "$operation.err"
    $arguments = @($helper, $operation, $asar, $source, $package) | ForEach-Object { '"' + $_ + '"' }
    $previousNodeMode = $env:ELECTRON_RUN_AS_NODE
    try {
        $env:ELECTRON_RUN_AS_NODE = '1'
        $process = Start-Process -FilePath $exe.FullName -ArgumentList $arguments -WindowStyle Hidden -Wait -PassThru `
            -RedirectStandardOutput $stdout -RedirectStandardError $stderr
    } finally {
        $env:ELECTRON_RUN_AS_NODE = $previousNodeMode
    }
    Get-Content -LiteralPath $stdout -Encoding UTF8
    if ($process.ExitCode -ne 0) { throw "ThreadMap $operation failed. See $stderr." }
}

function Invoke-DesktopPlugin([string] $operation, [string] $argument) {
    & $launcher plugin --profile desktop $operation $argument
    if ($LASTEXITCODE -ne 0) { throw "DSH Desktop plugin $operation failed ($LASTEXITCODE)." }
}

$previousHome = $env:DSH_HOME
$null = [IO.Directory]::CreateDirectory($localPackages)
$installLock = [IO.File]::Open((Join-Path $localPackages '.threadmap-install.lock'), 'OpenOrCreate', 'ReadWrite', 'None')
try {
    $env:DSH_HOME = $homePath
    $previous = Get-CurrentThreadMap
    $null = [IO.Directory]::CreateDirectory($backup)
    foreach ($name in $profileFiles) {
        $file = Join-Path $profile $name
        if (Test-Path -LiteralPath $file -PathType Leaf) { Copy-Item -LiteralPath $file -Destination $backup }
    }
    Invoke-PackageTool stage $overlayPath
    try {
        Invoke-DesktopPlugin add ('link:' + $package.Replace('\', '/'))
        Invoke-PackageTool check $profile
    } catch {
        $installError = $_
        try {
            try {
                if ($previous) {
                    Invoke-DesktopPlugin add $previous
                } elseif (Get-CurrentThreadMap) {
                    Invoke-DesktopPlugin remove 'dsh-threadmap'
                }
            } finally {
                foreach ($name in $profileFiles) {
                    $saved = Join-Path $backup $name
                    $file = Join-Path $profile $name
                    if (Test-Path -LiteralPath $saved -PathType Leaf) {
                        Copy-Item -LiteralPath $saved -Destination $file -Force
                    } elseif (Test-Path -LiteralPath $file -PathType Leaf) {
                        Remove-Item -LiteralPath $file -Force
                    }
                }
            }
        } catch {
            throw "ThreadMap installation failed: $installError. Rollback failed: $_. Profile backup: $backup"
        }
        throw "ThreadMap installation failed and the previous profile was restored: $installError"
    }
    Write-Output "Package: $package"
    Write-Output "Profile backup: $backup"
} finally {
    $env:DSH_HOME = $previousHome
    $installLock.Dispose()
}
