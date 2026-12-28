param(
    [string] $ManifestUrl = '',
    [string] $ArchiveUrl = '',
    [string] $LocalManifestPath,
    [string] $LocalArchivePath,
    [string] $InstallRoot = (Join-Path $env:LOCALAPPDATA 'Programs\BohaReplayAnalyzer'),
    [string] $DataRoot = (Join-Path $env:LOCALAPPDATA 'BohaReplayAnalyzer'),
    [string] $CurrentVersion = '0.0.0',
    [switch] $CheckOnly,
    [switch] $Apply,
    [int] $WaitForProcessId = 0,
    [switch] $NoLaunch,
    [switch] $AllowTestRoot
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem

function ConvertTo-Version([string] $Value) {
    $match = [regex]::Match($Value, '^(\d+)\.(\d+)\.(\d+)(?:\.(\d+))?$')
    if (-not $match.Success) { throw "Invalid release version: $Value" }
    return [version]::new([int] $match.Groups[1].Value, [int] $match.Groups[2].Value, [int] $match.Groups[3].Value, $(if ($match.Groups[4].Success) { [int] $match.Groups[4].Value } else { 0 }))
}

function Read-ReleaseManifest {
    if (-not [string]::IsNullOrWhiteSpace($LocalManifestPath)) {
        return Get-Content -LiteralPath $LocalManifestPath -Raw | ConvertFrom-Json
    }
    if (-not $ManifestUrl.StartsWith('https://', [StringComparison]::OrdinalIgnoreCase)) { throw 'The update manifest URL must use HTTPS.' }
    return Invoke-RestMethod -Uri $ManifestUrl -TimeoutSec 30
}

function Assert-ReleaseManifest([object] $Manifest) {
    if ([int] $Manifest.schemaVersion -ne 1) { throw 'Unsupported release manifest schema.' }
    [void] (ConvertTo-Version ([string] $Manifest.version))
    if ([string] $Manifest.sha256 -notmatch '^[a-fA-F0-9]{64}$') { throw 'Release manifest SHA-256 is invalid.' }
    if ([int64] $Manifest.bytes -lt 1) { throw 'Release manifest size is invalid.' }
    if (-not [string]::IsNullOrWhiteSpace([string] $Manifest.packageManifestSha256) -and [string] $Manifest.packageManifestSha256 -notmatch '^[a-fA-F0-9]{64}$') {
        throw 'Package-manifest SHA-256 is invalid.'
    }
}

function Test-SafeRelativePath([string] $Path) {
    $normalized = $Path.Replace('\', '/')
    if ([string]::IsNullOrWhiteSpace($normalized) -or $normalized.StartsWith('/') -or $normalized -match '^[A-Za-z]:' -or $normalized.Split('/') -contains '..') { return $false }
    return $true
}

function Test-PackageFiles([string] $PackageRoot, [object] $PackageManifest) {
    if ([int] $PackageManifest.schemaVersion -ne 1) { throw 'Unsupported package manifest schema.' }
    $expected = [Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
    foreach ($file in @($PackageManifest.files)) {
        $relative = ([string] $file.path).Replace('\', '/')
        if (-not (Test-SafeRelativePath $relative) -or -not $expected.Add($relative)) { throw "Unsafe or duplicate package path: $relative" }
        $path = Join-Path $PackageRoot $relative
        if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { throw "Package file is missing: $relative" }
        $item = Get-Item -LiteralPath $path
        if ($item.Length -ne [int64] $file.bytes) { throw "Package file size mismatch: $relative" }
        $hash = (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant()
        if ($hash -ne ([string] $file.sha256).ToLowerInvariant()) { throw "Package file hash mismatch: $relative" }
    }
    $actual = @(Get-ChildItem -LiteralPath $PackageRoot -Recurse -File | ForEach-Object {
        $_.FullName.Substring($PackageRoot.Length).TrimStart('\', '/').Replace('\', '/')
    } | Where-Object { $_ -ne 'package-manifest.json' })
    foreach ($relative in $actual) { if (-not $expected.Contains($relative)) { throw "Unexpected package file: $relative" } }
    if ($actual.Count -ne $expected.Count) { throw 'Package manifest file count does not match the package.' }
}

function Test-StagedRuntime([string] $PackageRoot) {
    if (Test-Path -LiteralPath (Join-Path $InstallRoot 'tools\replay-virus-scan.mjs')) {
        foreach ($name in @('replay-virus-scan.mjs','replay-worker.mjs','analyze-replay-outcome.mjs','replay-mods.mjs')) {
            $candidate = Join-Path $PackageRoot ('tools\' + $name)
            if (-not (Test-Path -LiteralPath $candidate)) { throw 'This update is missing the required replay virus scanner.' }
            $source = Get-Content -LiteralPath $candidate -Raw
            if ($name -ne 'replay-virus-scan.mjs' -and (-not $source.Contains('./replay-virus-scan.mjs') -or -not $source.Contains('scanReplayFile('))) {
                throw "This update would remove virus scanning from $name."
            }
        }
    }
    $guiPath = Join-Path $PackageRoot 'tools\replay-analyzer-gui.ps1'
    $parseErrors = $null
    [void] [Management.Automation.Language.Parser]::ParseFile($guiPath, [ref] $null, [ref] $parseErrors)
    if (@($parseErrors).Count -gt 0) { throw 'The staged Analyzer GUI failed PowerShell syntax validation.' }
    $node = Join-Path $PackageRoot 'runtime\node.exe'
    foreach ($name in @('replay-worker.mjs','statistics-store.mjs','analyze-replay-outcome.mjs')) {
        & $node --check (Join-Path $PackageRoot ('tools\' + $name)) 2>&1 | Out-Null
        if ($LASTEXITCODE -ne 0) { throw "The staged $name failed Node.js syntax validation." }
    }
    $scanner = Join-Path $PackageRoot 'tools\replay-virus-scan.mjs'
    if (Test-Path -LiteralPath $scanner) {
        & $node --check $scanner 2>&1 | Out-Null
        if ($LASTEXITCODE -ne 0) { throw 'The staged virus scanner failed Node.js syntax validation.' }
    }
}

$manifest = Read-ReleaseManifest
Assert-ReleaseManifest $manifest
$available = (ConvertTo-Version ([string] $manifest.version)) -gt (ConvertTo-Version $CurrentVersion)
if ($CheckOnly -or -not $Apply) {
    [ordered]@{ available = $available; currentVersion = $CurrentVersion; version = [string] $manifest.version; bytes = [int64] $manifest.bytes; sha256 = ([string] $manifest.sha256).ToLowerInvariant() } | ConvertTo-Json -Compress
    exit 0
}
if (-not $available) { throw 'The published release is not newer than the installed version.' }

if ($WaitForProcessId -gt 0) {
    $deadline = [DateTime]::UtcNow.AddSeconds(60)
    while ($null -ne (Get-Process -Id $WaitForProcessId -ErrorAction SilentlyContinue) -and [DateTime]::UtcNow -lt $deadline) { Start-Sleep -Milliseconds 250 }
    if ($null -ne (Get-Process -Id $WaitForProcessId -ErrorAction SilentlyContinue)) { throw 'The Analyzer did not close before the update timeout.' }
}

$resolvedInstallRoot = [IO.Path]::GetFullPath($InstallRoot).TrimEnd('\')
$resolvedDataRoot = [IO.Path]::GetFullPath($DataRoot).TrimEnd('\')
$allowedInstallParent = [IO.Path]::GetFullPath((Join-Path $env:LOCALAPPDATA 'Programs')).TrimEnd('\') + '\'
if (-not $AllowTestRoot -and -not ($resolvedInstallRoot + '\').StartsWith($allowedInstallParent, [StringComparison]::OrdinalIgnoreCase)) {
    throw 'Install root is outside Local AppData Programs.'
}
if ($resolvedInstallRoot -eq $resolvedDataRoot -or ($resolvedDataRoot + '\').StartsWith(($resolvedInstallRoot + '\'), [StringComparison]::OrdinalIgnoreCase)) {
    throw 'Data root must remain outside the install root.'
}

$updatesRoot = Join-Path $resolvedDataRoot 'updates'
$rollbackRoot = Join-Path $resolvedDataRoot 'update-rollback'
$operationId = [DateTime]::UtcNow.ToString('yyyyMMdd-HHmmss') + '-' + [guid]::NewGuid().ToString('N').Substring(0, 8)
$stagingRoot = Join-Path $updatesRoot ('stage-' + $operationId)
$extractRoot = Join-Path $stagingRoot 'extracted'
$archivePath = Join-Path $stagingRoot 'release.zip'
$nextRoot = Join-Path (Split-Path -Parent $resolvedInstallRoot) ('.BohaReplayAnalyzer-next-' + $operationId)
$rollbackPath = Join-Path $rollbackRoot ('previous-' + $operationId)
$swapped = $false
New-Item -ItemType Directory -Path $extractRoot, $rollbackRoot -Force | Out-Null

try {
    if (-not [string]::IsNullOrWhiteSpace($LocalArchivePath)) {
        Copy-Item -LiteralPath $LocalArchivePath -Destination $archivePath -Force
    } else {
        if (-not $ArchiveUrl.StartsWith('https://', [StringComparison]::OrdinalIgnoreCase)) { throw 'The update archive URL must use HTTPS.' }
        Invoke-WebRequest -Uri $ArchiveUrl -OutFile $archivePath -TimeoutSec 120
    }
    $archiveItem = Get-Item -LiteralPath $archivePath
    if ($archiveItem.Length -ne [int64] $manifest.bytes) { throw 'Downloaded update size does not match the release manifest.' }
    $archiveHash = (Get-FileHash -LiteralPath $archivePath -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($archiveHash -ne ([string] $manifest.sha256).ToLowerInvariant()) { throw 'Downloaded update failed SHA-256 verification.' }

    $zip = [IO.Compression.ZipFile]::OpenRead($archivePath)
    try {
        foreach ($entry in $zip.Entries) { if (-not (Test-SafeRelativePath $entry.FullName)) { throw "Unsafe ZIP entry: $($entry.FullName)" } }
    } finally { $zip.Dispose() }
    [IO.Compression.ZipFile]::ExtractToDirectory($archivePath, $extractRoot)
    $packageDirectories = @(Get-ChildItem -LiteralPath $extractRoot -Directory)
    if ($packageDirectories.Count -ne 1) { throw 'The update ZIP must contain exactly one package directory.' }
    $packageRoot = $packageDirectories[0].FullName
    $packageManifestPath = Join-Path $packageRoot 'package-manifest.json'
    if (-not (Test-Path -LiteralPath $packageManifestPath -PathType Leaf)) { throw 'The internal package manifest is missing.' }
    if (-not [string]::IsNullOrWhiteSpace([string] $manifest.packageManifestSha256)) {
        $internalHash = (Get-FileHash -LiteralPath $packageManifestPath -Algorithm SHA256).Hash.ToLowerInvariant()
        if ($internalHash -ne ([string] $manifest.packageManifestSha256).ToLowerInvariant()) { throw 'Internal package manifest hash does not match the release manifest.' }
    }
    $packageManifest = Get-Content -LiteralPath $packageManifestPath -Raw | ConvertFrom-Json
    if ([string] $packageManifest.version -ne [string] $manifest.version) { throw 'Internal and external package versions do not match.' }
    Test-PackageFiles $packageRoot $packageManifest
    Test-StagedRuntime $packageRoot

    New-Item -ItemType Directory -Path $nextRoot -Force | Out-Null
    Copy-Item -Path (Join-Path $packageRoot '*') -Destination $nextRoot -Recurse -Force
    Test-PackageFiles $nextRoot $packageManifest
    Test-StagedRuntime $nextRoot

    if (Test-Path -LiteralPath $resolvedInstallRoot) { Move-Item -LiteralPath $resolvedInstallRoot -Destination $rollbackPath }
    Move-Item -LiteralPath $nextRoot -Destination $resolvedInstallRoot
    $swapped = $true
    $installedManifest = Get-Content -LiteralPath (Join-Path $resolvedInstallRoot 'package-manifest.json') -Raw | ConvertFrom-Json
    Test-PackageFiles $resolvedInstallRoot $installedManifest
    Test-StagedRuntime $resolvedInstallRoot

    $result = [ordered]@{ status = 'installed'; version = [string] $manifest.version; installedAt = [DateTime]::UtcNow.ToString('o'); rollback = $rollbackPath }
    $result | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath (Join-Path $resolvedDataRoot 'software-update-result.json') -Encoding UTF8
    @(Get-ChildItem -LiteralPath $rollbackRoot -Directory | Sort-Object LastWriteTimeUtc -Descending | Select-Object -Skip 2) | ForEach-Object { Remove-Item -LiteralPath $_.FullName -Recurse -Force }
    if (-not $NoLaunch) {
        $powershell = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
        $gui = Join-Path $resolvedInstallRoot 'tools\replay-analyzer-gui.ps1'
        Start-Process -FilePath $powershell -ArgumentList @('-NoProfile','-ExecutionPolicy','Bypass','-File',$gui) -WorkingDirectory (Split-Path -Parent $gui)
    }
    $result | ConvertTo-Json -Compress
} catch {
    $failure = $_.Exception.Message
    if ($swapped -and (Test-Path -LiteralPath $rollbackPath)) {
        if (Test-Path -LiteralPath $resolvedInstallRoot) { Remove-Item -LiteralPath $resolvedInstallRoot -Recurse -Force }
        Move-Item -LiteralPath $rollbackPath -Destination $resolvedInstallRoot
    } elseif (-not (Test-Path -LiteralPath $resolvedInstallRoot) -and (Test-Path -LiteralPath $rollbackPath)) {
        Move-Item -LiteralPath $rollbackPath -Destination $resolvedInstallRoot
    }
    [ordered]@{ status = 'failed'; version = [string] $manifest.version; failedAt = [DateTime]::UtcNow.ToString('o'); error = $failure; rolledBack = (Test-Path -LiteralPath $resolvedInstallRoot) } |
        ConvertTo-Json -Depth 5 | Set-Content -LiteralPath (Join-Path $resolvedDataRoot 'software-update-result.json') -Encoding UTF8
    throw
} finally {
    if (Test-Path -LiteralPath $nextRoot) { Remove-Item -LiteralPath $nextRoot -Recurse -Force -ErrorAction SilentlyContinue }
    if (Test-Path -LiteralPath $stagingRoot) { Remove-Item -LiteralPath $stagingRoot -Recurse -Force -ErrorAction SilentlyContinue }
}
