[CmdletBinding()]
param(
    [ValidateSet('Install', 'Upgrade', 'Uninstall')] [string] $Action = 'Install',
    [string] $DesktopExe,
    [string] $DshHome = $(if ($env:DSH_HOME) { $env:DSH_HOME } else { Join-Path $env:USERPROFILE '.dsh' }),
    [string] $Package
)

function Get-ThreadMapDesktop([string] $Path) {
    if (!$Path) { return }
    $file = Get-Item -LiteralPath ([Environment]::ExpandEnvironmentVariables($Path)) -ErrorAction SilentlyContinue
    if ($file -isnot [IO.FileInfo] -or $file.Name -ne 'DeepSeek Harness.exe') { return }
    $launcher = Join-Path $file.DirectoryName 'resources/runtime/cli/bin/dsh.cmd'
    if (!(Test-Path -LiteralPath $launcher -PathType Leaf) -or !$file.VersionInfo.FileVersion) { return }
    [pscustomobject]@{ Path = $file.FullName; Version = $file.VersionInfo.FileVersion.Trim(); Launcher = $launcher }
}

function Get-ThreadMapDesktopCandidates {
    $uninstallKeys = @(
        'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*',
        'HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*',
        'HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*'
    )
    foreach ($entry in (Get-ItemProperty -Path $uninstallKeys -ErrorAction SilentlyContinue)) {
        if ($entry.DisplayName -notmatch '^DeepSeek Harness(?:\b|$)') { continue }
        if ($entry.InstallLocation) { Join-Path $entry.InstallLocation.Trim('"') 'DeepSeek Harness.exe' }
        foreach ($value in @($entry.DisplayIcon, $entry.UninstallString)) {
            if ($value -match '^\s*"?(.+?\.exe)(?:"|,|\s|$)') {
                $directory = Split-Path -Parent $Matches[1]
                if ($directory) { Join-Path $directory 'DeepSeek Harness.exe' }
            }
        }
    }

    $appPath = 'Software\Microsoft\Windows\CurrentVersion\App Paths\DeepSeek Harness.exe'
    foreach ($hive in @('HKCU:', 'HKLM:')) {
        $key = Get-Item -LiteralPath (Join-Path $hive $appPath) -ErrorAction SilentlyContinue
        if ($key) { $key.GetValue('') }
    }
    $roots = @((Join-Path $env:LOCALAPPDATA 'Programs'), $env:ProgramFiles, ${env:ProgramFiles(x86)})
    foreach ($root in $roots) {
        if (!$root) { continue }
        foreach ($directory in @('DeepSeek Harness', 'DeepSeekHarness', 'DSH Desktop', 'DSHDesktop')) {
            Join-Path (Join-Path $root $directory) 'DeepSeek Harness.exe'
        }
    }

    $shortcutFolders = 'Programs', 'CommonPrograms', 'DesktopDirectory', 'CommonDesktopDirectory'
    try { $shell = New-Object -ComObject WScript.Shell } catch { return }
    foreach ($folder in $shortcutFolders) {
        $directory = [Environment]::GetFolderPath($folder)
        if (!$directory) { continue }
        foreach ($shortcut in (Get-ChildItem -LiteralPath $directory -File -Recurse -Filter '*DeepSeek*.lnk' -ErrorAction SilentlyContinue)) {
            $shell.CreateShortcut($shortcut.FullName).TargetPath
        }
    }
}

function Find-ThreadMapDesktop([string] $Path) {
    if ($Path) {
        $desktop = Get-ThreadMapDesktop $Path
        if (!$desktop) { throw "Expected DeepSeek Harness.exe with its bundled DSH CLI at '$Path'." }
        return $desktop
    }

    $running = @(Get-Process -Name 'DeepSeek Harness' -ErrorAction SilentlyContinue | ForEach-Object {
        Get-ThreadMapDesktop $_.Path
    } | Sort-Object Path -Unique)
    if ($running.Count -eq 1) { return $running[0] }

    $found = @(@($running) + @(Get-ThreadMapDesktopCandidates | ForEach-Object { Get-ThreadMapDesktop $_ }) |
        Sort-Object Path -Unique)
    if ($found.Count -eq 1) { return $found[0] }
    if ($found.Count -eq 0) { throw 'DSH Desktop was not found. Pass -DesktopExe with the full path to DeepSeek Harness.exe.' }
    $paths = $found | ForEach-Object { "$($_.Version)  $($_.Path)" }
    throw ("Multiple DSH Desktop installations found. Select one with -DesktopExe.`n" + ($paths -join "`n"))
}

function Get-ThreadMapReleaseVersion([string] $Version) {
    if ($Version -notmatch '^(?<core>\d+\.\d+\.\d+)(?:-(?<stage>alpha|beta|rc)\.(?<number>\d+))?$') { return }
    $parts = $Matches
    $stage = if ($parts.stage) { @{ alpha = 0; beta = 1; rc = 2 }[$parts.stage] } else { 3 }
    [pscustomobject]@{ Core = [version]$parts.core; Stage = $stage; Number = [long]$parts.number }
}

function Compare-ThreadMapReleaseVersion($Left, $Right) {
    $result = $Left.Core.CompareTo($Right.Core)
    if ($result -ne 0) { return $result }
    if ($Left.Stage -ne $Right.Stage) { return $Left.Stage.CompareTo($Right.Stage) }
    $Left.Number.CompareTo($Right.Number)
}

function Select-ThreadMapRelease($Releases, [string] $DesktopVersion, [string] $Repository) {
    $best = $null
    foreach ($release in $Releases) {
        if ($release.draft -or $release.tag_name -notlike 'threadmap-v*') { continue }
        $versionText = $release.tag_name.Substring('threadmap-v'.Length)
        $version = Get-ThreadMapReleaseVersion $versionText
        if (!$version) { continue }
        $name = "dsh-threadmap-$versionText-desktop-$DesktopVersion-windows.zip"
        $asset = $release.assets | Where-Object name -CEQ $name | Select-Object -First 1
        if (!$asset) { continue }
        $url = "https://github.com/$Repository/releases/download/$($release.tag_name)/$name"
        if ($asset.browser_download_url -cne $url) { continue }
        if (!$best -or (Compare-ThreadMapReleaseVersion $version $best.Version) -gt 0) {
            $best = [pscustomobject]@{
                Asset = $asset; Tag = $release.tag_name; Version = $version; VersionText = $versionText; Repository = $Repository
            }
        }
    }
    $best
}

function Get-ThreadMapPublicRelease([string] $DesktopVersion) {
    $headers = @{ Accept = 'application/vnd.github+json'; 'X-GitHub-Api-Version' = '2022-11-28' }
    $best = $null
    foreach ($repository in @('MrmoLabs/dsh-threadmap', 'MrmoLabs/dsh-workbench')) {
        try {
            $releases = Invoke-RestMethod -Uri "https://api.github.com/repos/$repository/releases?per_page=100" -Headers $headers -TimeoutSec 30
        } catch {
            if ([int]$_.Exception.Response.StatusCode -eq 404) { continue }
            throw
        }
        $match = Select-ThreadMapRelease $releases $DesktopVersion $repository
        if ($match -and (!$best -or (Compare-ThreadMapReleaseVersion $match.Version $best.Version) -gt 0)) {
            $best = $match
        }
    }
    $best
}

function Get-ThreadMapProfileSpec([string] $Manifest) {
    if (Test-Path -LiteralPath $Manifest -PathType Leaf) {
        (Get-Content -LiteralPath $Manifest -Raw -Encoding UTF8 | ConvertFrom-Json).dependencies.'dsh-threadmap'
    }
}

function Test-ThreadMapInstalledAdapter([string] $InstalledPackage, $Desktop) {
    $runtime = ([uri](Join-Path (Split-Path -Parent $Desktop.Path) 'resources/app.asar')).AbsoluteUri
    foreach ($module in @('ui-conversation', 'ui-workspace')) {
        $directory = Join-Path $InstalledPackage "desktop-overrides/$module"
        $manifest = Join-Path $directory 'package.json'
        $entry = Join-Path $directory 'lib/index.js'
        $client = Join-Path $directory 'lib/client.js'
        if (!(Test-Path -LiteralPath $manifest -PathType Leaf) -or !(Test-Path -LiteralPath $entry -PathType Leaf) -or
            !(Test-Path -LiteralPath $client -PathType Leaf)) { return $false }
        if ((Get-Content -LiteralPath $manifest -Raw -Encoding UTF8 | ConvertFrom-Json).version -cne $Desktop.Version) { return $false }
        if (!(Get-Content -LiteralPath $entry -Raw -Encoding UTF8).Contains("$runtime/")) { return $false }
    }
    return $true
}

function Invoke-ThreadMapUninstall($Desktop, [string] $HomePath, [string] $Profile) {
    $manifest = Join-Path $Profile 'package.json'
    if (!(Test-Path -LiteralPath $manifest -PathType Leaf)) {
        Write-Output 'ThreadMap is already uninstalled from this Desktop profile.'
        return
    }
    $localPackages = Join-Path $HomePath 'local-packages'
    $null = [IO.Directory]::CreateDirectory($localPackages)
    $lock = [IO.File]::Open((Join-Path $localPackages '.threadmap-install.lock'), 'OpenOrCreate', 'ReadWrite', 'None')
    $savedHome = $env:DSH_HOME
    try {
        $previous = Get-ThreadMapProfileSpec $manifest
        if (!$previous) { Write-Output 'ThreadMap is already uninstalled from this Desktop profile.'; return }

        $files = @('package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml', 'cordis.patch.yml')
        $backup = Join-Path $localPackages ('dsh-threadmap-uninstall-backup-' + [guid]::NewGuid().ToString('N'))
        $null = [IO.Directory]::CreateDirectory($backup)
        foreach ($name in $files) {
            $file = Join-Path $Profile $name
            if (Test-Path -LiteralPath $file -PathType Leaf) { Copy-Item -LiteralPath $file -Destination $backup }
        }
        $env:DSH_HOME = $HomePath
        try {
            & $Desktop.Launcher plugin --profile desktop remove dsh-threadmap
            if ($LASTEXITCODE -ne 0 -or (Get-ThreadMapProfileSpec $manifest)) { throw 'DSH Desktop could not remove ThreadMap.' }
        } catch {
            $failure = $_
            try {
                & $Desktop.Launcher plugin --profile desktop add $previous
                if ($LASTEXITCODE -ne 0) { throw 'DSH Desktop could not restore the previous plugin.' }
            } finally {
                foreach ($name in $files) {
                    $saved = Join-Path $backup $name
                    $file = Join-Path $Profile $name
                    if (Test-Path -LiteralPath $saved -PathType Leaf) { Copy-Item -LiteralPath $saved -Destination $file -Force }
                    elseif (Test-Path -LiteralPath $file -PathType Leaf) { Remove-Item -LiteralPath $file -Force }
                }
                Write-Output "Profile backup: $backup"
            }
            throw $failure
        }
        Write-Output 'ThreadMap was uninstalled. Its conversation data remains in DSH Home.'
        Write-Output "Profile backup: $backup"
    } finally {
        $env:DSH_HOME = $savedHome
        $lock.Dispose()
    }
}

function Invoke-ThreadMapDesktopSetup([string] $Operation, [string] $ExePath, [string] $ProfileHome, [string] $LocalZip) {
    if ($env:OS -ne 'Windows_NT') { throw 'ThreadMap Desktop setup requires Windows.' }
    if ($Operation -eq 'Uninstall' -and $LocalZip) { throw '-Package applies to Install and Upgrade.' }
    $desktop = Find-ThreadMapDesktop $ExePath
    Write-Output "DSH Desktop $($desktop.Version) at $($desktop.Path)"
    if (Get-Process -Name 'DeepSeek Harness' -ErrorAction SilentlyContinue | Where-Object Path -EQ $desktop.Path) {
        throw 'Fully quit DSH Desktop from the app menu and run the command again.'
    }

    $homePath = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($ProfileHome)
    $profile = Join-Path $homePath 'profiles/desktop'
    if ($Operation -eq 'Uninstall') {
        Invoke-ThreadMapUninstall $desktop $homePath $profile
        return
    }
    $manifest = Join-Path $profile 'package.json'
    if (!(Test-Path -LiteralPath $manifest -PathType Leaf)) {
        throw "Open DSH Desktop once with DSH_HOME set to '$homePath', fully quit it, and run this command again."
    }
    $installedPackage = Join-Path $profile 'node_modules/dsh-threadmap'
    $installedManifest = Join-Path $installedPackage 'package.json'
    $current = $null
    if ((Get-ThreadMapProfileSpec $manifest) -and (Test-Path -LiteralPath $installedManifest -PathType Leaf)) {
        $installed = Get-Content -LiteralPath $installedManifest -Raw -Encoding UTF8 | ConvertFrom-Json
        $current = Get-ThreadMapReleaseVersion $installed.version
    }

    $temp = (Get-Item -LiteralPath ([IO.Path]::GetTempPath())).FullName
    $scratch = Join-Path $temp ('dsh-threadmap-' + [guid]::NewGuid().ToString('N'))
    $null = [IO.Directory]::CreateDirectory($scratch)
    $release = $null
    try {
        if ($LocalZip) {
            $zip = (Get-Item -LiteralPath $LocalZip).FullName
            $checksum = [regex]::Match((Get-Content -LiteralPath "$zip.sha256" -Raw), '^\s*([\da-fA-F]{64})\b')
            if (!$checksum.Success) { throw 'Invalid SHA-256 file for the local ZIP.' }
            $digest = $checksum.Groups[1].Value
        } else {
            $release = Get-ThreadMapPublicRelease $desktop.Version
            if (!$release) { throw "No public ThreadMap ZIP for DSH Desktop $($desktop.Version). Pass -Package with a matching locally built ZIP and its SHA-256 file." }
            if ($current) {
                $comparison = Compare-ThreadMapReleaseVersion $current $release.Version
                if ($comparison -gt 0) { throw "ThreadMap $($installed.version) is newer than $($release.VersionText)." }
                if ($Operation -eq 'Upgrade' -and $comparison -eq 0 -and (Test-ThreadMapInstalledAdapter $installedPackage $desktop)) {
                    Write-Output "ThreadMap $($installed.version) is already up to date for DSH Desktop $($desktop.Version)."
                    return
                }
            }
            $asset = $release.Asset
            $expectedUrl = "https://github.com/$($release.Repository)/releases/download/$($release.Tag)/$($asset.name)"
            if ($asset.browser_download_url -cne $expectedUrl -or $asset.digest -notmatch '^sha256:([\da-fA-F]{64})$') {
                throw 'GitHub did not report a verified SHA-256 for the expected ThreadMap release asset.'
            }
            $digest = $Matches[1]
            $zip = Join-Path $scratch $asset.name
            Write-Output "Downloading ThreadMap $($release.VersionText) for DSH Desktop $($desktop.Version)."
            Invoke-WebRequest -Uri $expectedUrl -OutFile $zip -UseBasicParsing -TimeoutSec 90
        }
        if ((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ne $digest) { throw 'ThreadMap ZIP SHA-256 verification failed.' }
        $bundle = Join-Path $scratch 'bundle'
        Expand-Archive -LiteralPath $zip -DestinationPath $bundle
        $metadata = Get-Content -LiteralPath (Join-Path $bundle 'overlay/release.json') -Raw -Encoding UTF8 | ConvertFrom-Json
        if ($metadata.name -cne 'dsh-threadmap' -or $metadata.desktopVersion -cne $desktop.Version -or
            ($release -and $metadata.version -cne $release.VersionText)) { throw 'The ZIP manifest does not match the selected Desktop or ThreadMap release.' }

        $incoming = Get-ThreadMapReleaseVersion $metadata.version
        if ($current -and $incoming -and (Compare-ThreadMapReleaseVersion $current $incoming) -gt 0) {
            throw "ThreadMap $($installed.version) is newer than $($metadata.version)."
        }

        & powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $bundle 'install-dsh-desktop-threadmap.ps1') `
            -DesktopExe $desktop.Path -DshHome $homePath
        if ($LASTEXITCODE -ne 0) { throw "ThreadMap $Operation failed ($LASTEXITCODE)." }
        Write-Output "ThreadMap $($metadata.version) is ready. Reopen DSH Desktop and choose ThreadMap in the right sidebar."
    } finally {
        $resolved = (Resolve-Path -LiteralPath $scratch).ProviderPath
        if ((Split-Path -Parent $resolved) -eq $temp) { Remove-Item -LiteralPath $resolved -Recurse -Force }
    }
}

if ($MyInvocation.InvocationName -ne '.') {
    $ErrorActionPreference = 'Stop'
    Invoke-ThreadMapDesktopSetup $Action $DesktopExe $DshHome $Package
}
