param(
    [switch] $NoLaunch,
    [switch] $StartWithWindows,
    [switch] $SkipShortcuts,
    [string] $InstallRoot,
    [string] $DataRoot
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

$sourceRoot = Split-Path -Parent $PSScriptRoot
$installRoot = if ($InstallRoot) { [IO.Path]::GetFullPath($InstallRoot) } else { Join-Path $env:LOCALAPPDATA 'Programs\BohaReplayAnalyzer' }
$dataRoot = if ($DataRoot) { [IO.Path]::GetFullPath($DataRoot) } else { Join-Path $env:LOCALAPPDATA 'BohaReplayAnalyzer' }
$configPath = Join-Path $dataRoot 'worker.json'
$settingsPath = Join-Path $dataRoot 'interface-settings.json'
$defaultServerUrl = 'http://127.0.0.1:8787/wzstats/api/v1/worker'
$legacyServerUrl = ''

function Read-JsonFile([string] $Path) {
    if (-not (Test-Path -LiteralPath $Path)) { return $null }
    try { return Get-Content -LiteralPath $Path -Raw | ConvertFrom-Json } catch { return $null }
}

function Find-WarzoneExecutable {
    $known = @(
        (Join-Path $env:ProgramFiles 'Warzone 2100\warzone2100.exe'),
        (Join-Path ${env:ProgramFiles(x86)} 'Warzone 2100\warzone2100.exe'),
        (Join-Path $env:LOCALAPPDATA 'Programs\Warzone 2100\warzone2100.exe')
    )
    foreach ($path in $known) { if ($path -and (Test-Path -LiteralPath $path)) { return $path } }
    return ''
}

function Show-SetupDialog([object] $ExistingConfig) {
    $form = New-Object System.Windows.Forms.Form
    $form.Text = 'Install Boha Replay Analyzer'
    $form.StartPosition = 'CenterScreen'
    $form.FormBorderStyle = 'FixedDialog'
    $form.MaximizeBox = $false
    $form.MinimizeBox = $false
    $form.ClientSize = New-Object System.Drawing.Size(650, 330)
    $form.Font = New-Object System.Drawing.Font('Segoe UI', 10)

    $description = New-Object System.Windows.Forms.Label
    $description.Text = 'Enter the worker access token supplied by the server owner and select your Warzone 2100 executable.'
    $description.Location = New-Object System.Drawing.Point(20, 15)
    $description.Size = New-Object System.Drawing.Size(610, 42)
    $form.Controls.Add($description)

    $urlLabel = New-Object System.Windows.Forms.Label
    $urlLabel.Text = 'Worker server URL'
    $urlLabel.Location = New-Object System.Drawing.Point(20, 65)
    $urlLabel.Size = New-Object System.Drawing.Size(200, 22)
    $form.Controls.Add($urlLabel)
    $url = New-Object System.Windows.Forms.TextBox
    $url.Text = if ($ExistingConfig.baseUrl) { [string] $ExistingConfig.baseUrl } else { $defaultServerUrl }
    $url.Location = New-Object System.Drawing.Point(20, 90)
    $url.Size = New-Object System.Drawing.Size(610, 26)
    $form.Controls.Add($url)

    $tokenLabel = New-Object System.Windows.Forms.Label
    $tokenLabel.Text = 'Worker token'
    $tokenLabel.Location = New-Object System.Drawing.Point(20, 125)
    $tokenLabel.Size = New-Object System.Drawing.Size(200, 22)
    $form.Controls.Add($tokenLabel)
    $token = New-Object System.Windows.Forms.TextBox
    $token.Text = [string] $ExistingConfig.token
    $token.UseSystemPasswordChar = $true
    $token.Location = New-Object System.Drawing.Point(20, 150)
    $token.Size = New-Object System.Drawing.Size(610, 26)
    $form.Controls.Add($token)

    $warzoneLabel = New-Object System.Windows.Forms.Label
    $warzoneLabel.Text = 'Warzone 2100 executable'
    $warzoneLabel.Location = New-Object System.Drawing.Point(20, 185)
    $warzoneLabel.Size = New-Object System.Drawing.Size(220, 22)
    $form.Controls.Add($warzoneLabel)
    $warzone = New-Object System.Windows.Forms.TextBox
    $warzone.Text = if ($ExistingConfig.warzonePath) { [string] $ExistingConfig.warzonePath } else { Find-WarzoneExecutable }
    $warzone.Location = New-Object System.Drawing.Point(20, 210)
    $warzone.Size = New-Object System.Drawing.Size(520, 26)
    $form.Controls.Add($warzone)
    $browse = New-Object System.Windows.Forms.Button
    $browse.Text = 'Browse...'
    $browse.Location = New-Object System.Drawing.Point(548, 208)
    $browse.Size = New-Object System.Drawing.Size(82, 30)
    $browse.Add_Click({
        $picker = New-Object System.Windows.Forms.OpenFileDialog
        $picker.Filter = 'Warzone 2100 (warzone2100.exe)|warzone2100.exe'
        if ($picker.ShowDialog($form) -eq 'OK') { $warzone.Text = $picker.FileName }
        $picker.Dispose()
    }.GetNewClosure())
    $form.Controls.Add($browse)

    $status = New-Object System.Windows.Forms.Label
    $status.Location = New-Object System.Drawing.Point(20, 246)
    $status.Size = New-Object System.Drawing.Size(420, 40)
    $status.ForeColor = [System.Drawing.Color]::Firebrick
    $form.Controls.Add($status)

    $install = New-Object System.Windows.Forms.Button
    $install.Text = 'Install'
    $install.Location = New-Object System.Drawing.Point(445, 273)
    $install.Size = New-Object System.Drawing.Size(88, 36)
    $form.Controls.Add($install)
    $cancel = New-Object System.Windows.Forms.Button
    $cancel.Text = 'Cancel'
    $cancel.Location = New-Object System.Drawing.Point(542, 273)
    $cancel.Size = New-Object System.Drawing.Size(88, 36)
    $cancel.DialogResult = 'Cancel'
    $form.Controls.Add($cancel)

    $form.AcceptButton = $install
    $form.CancelButton = $cancel
    $install.Add_Click({
        try {
            $serverUri = $null
            $normalizedUrl = $url.Text.Trim().TrimEnd('/')
            $urlIsValid = [Uri]::TryCreate($normalizedUrl, [UriKind]::Absolute, [ref] $serverUri)
            $validLocalHttp = $urlIsValid -and $serverUri.Scheme -eq 'http' -and $serverUri.Host -in @('127.0.0.1', 'localhost', '::1')
            if (-not $urlIsValid -or ($serverUri.Scheme -ne 'https' -and -not $validLocalHttp)) {
                throw 'The worker server URL must use HTTPS, except for a local loopback server.'
            }
            if (-not [string]::IsNullOrWhiteSpace($serverUri.UserInfo) -or -not [string]::IsNullOrWhiteSpace($serverUri.Query) -or -not [string]::IsNullOrWhiteSpace($serverUri.Fragment)) { throw 'Do not put credentials, a query, or a fragment in the server URL.' }
            if ([string]::IsNullOrWhiteSpace($token.Text)) { throw 'Enter the worker token.' }
            $resolvedWarzone = [IO.Path]::GetFullPath($warzone.Text.Trim())
            if (-not (Test-Path -LiteralPath $resolvedWarzone -PathType Leaf) -or [IO.Path]::GetFileName($resolvedWarzone) -ine 'warzone2100.exe') {
                throw 'Select a valid warzone2100.exe file.'
            }
            $productVersion = [Diagnostics.FileVersionInfo]::GetVersionInfo($resolvedWarzone).ProductVersion
            if ($productVersion -notmatch '^\d+\.\d+\.\d+(?:[-+].*)?$') {
                throw 'The selected executable does not report a supported Warzone version.'
            }
            $form.Tag = [pscustomobject]@{
                baseUrl = $normalizedUrl
                token = $token.Text.Trim()
                warzonePath = $resolvedWarzone
                gameVersion = [string] $productVersion
            }
            $form.DialogResult = 'OK'
            $form.Close()
        } catch { $status.Text = $_.Exception.Message }
    }.GetNewClosure())

    if ($form.ShowDialog() -ne 'OK') { $form.Dispose(); return $null }
    $result = $form.Tag
    $form.Dispose()
    return $result
}

$sourceNode = Join-Path $sourceRoot 'runtime\node.exe'
if (-not (Test-Path -LiteralPath $sourceNode)) {
    $sourceNode = (Get-Command node -ErrorAction Stop).Source
}
$nodeVersion = (& $sourceNode --version).Trim()
if ($nodeVersion -notmatch '^v(\d+)\.' -or [int] $Matches[1] -lt 24) { throw 'Install Node.js 24 or newer before running setup.' }
$existingConfig = Read-JsonFile $configPath
if ($null -eq $existingConfig) { $existingConfig = [pscustomobject]@{} }
$setup = Show-SetupDialog $existingConfig
if ($null -eq $setup) { exit 2 }

New-Item -ItemType Directory -Path $installRoot -Force | Out-Null
foreach ($directory in @('tools', 'analyzer-mod')) {
    Copy-Item -LiteralPath (Join-Path $sourceRoot $directory) -Destination $installRoot -Recurse -Force
}
$runtimeRoot = Join-Path $installRoot 'runtime'
New-Item -ItemType Directory -Path $runtimeRoot -Force | Out-Null
if ([IO.Path]::GetFullPath($sourceNode) -ine [IO.Path]::GetFullPath((Join-Path $runtimeRoot 'node.exe'))) {
    Copy-Item -LiteralPath $sourceNode -Destination (Join-Path $runtimeRoot 'node.exe') -Force
}
foreach ($notice in @('LICENSE', 'README.md', 'SECURITY.md')) {
    Copy-Item -LiteralPath (Join-Path $sourceRoot $notice) -Destination $installRoot -Force
}
New-Item -ItemType Directory -Path $dataRoot -Force | Out-Null

$config = [ordered]@{
    baseUrl = $setup.baseUrl
    token = $setup.token
    warzonePath = $setup.warzonePath
    pollSeconds = 300
}
$configJson = $config | ConvertTo-Json
[IO.File]::WriteAllText($configPath, $configJson, (New-Object Text.UTF8Encoding($false)))

$settings = [ordered]@{
    automaticEnabled = $false
    priority = 'Below normal'
    pollSeconds = 300
    retrySeconds = 30
    maxPendingAttempts = 5
    workerCount = 2
    pendingSort = 'shortest'
    gameVersions = [ordered]@{
        $setup.gameVersion = [ordered]@{ enabled = $true; path = $setup.warzonePath }
    }
}
$settingsJson = $settings | ConvertTo-Json -Depth 10
[IO.File]::WriteAllText($settingsPath, $settingsJson, (New-Object Text.UTF8Encoding($false)))

$powershell = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$guiPath = Join-Path $installRoot 'tools\replay-analyzer-gui.ps1'
$launcherPath = Join-Path $installRoot 'tools\open-replay-analyzer.ps1'
if (-not $SkipShortcuts) {
    $shell = New-Object -ComObject WScript.Shell
    $desktopShortcut = $shell.CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) 'Analyzer1.lnk'))
    $desktopShortcut.TargetPath = $powershell
    $desktopShortcut.Arguments = '-NoProfile -Sta -ExecutionPolicy Bypass -WindowStyle Hidden -File "' + $launcherPath + '"'
    $desktopShortcut.WorkingDirectory = Split-Path -Parent $launcherPath
    $desktopShortcut.Description = 'Open or restore the Boha Replay Analyzer dashboard.'
    $desktopShortcut.IconLocation = (Join-Path $env:SystemRoot 'System32\shell32.dll') + ',238'
    $desktopShortcut.Save()

    if ($StartWithWindows) {
    $startupShortcut = $shell.CreateShortcut((Join-Path ([Environment]::GetFolderPath('Startup')) 'Boha Replay Analyzer.lnk'))
    $startupShortcut.TargetPath = $powershell
    $startupShortcut.Arguments = '-NoProfile -Sta -ExecutionPolicy Bypass -WindowStyle Hidden -File "' + $guiPath + '" -StartHidden'
    $startupShortcut.WorkingDirectory = Split-Path -Parent $guiPath
    $startupShortcut.Description = 'Start the Boha Replay Analyzer silently with Windows.'
    $startupShortcut.IconLocation = (Join-Path $env:SystemRoot 'System32\shell32.dll') + ',238'
    $startupShortcut.Save()
    }
}

if (-not $NoLaunch) {
    Start-Process -FilePath $powershell -ArgumentList @('-NoProfile', '-Sta', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-File', ('"' + $guiPath + '"'))
}

Write-Output "Boha Replay Analyzer installed to $installRoot. Automatic processing is off until you enable it in the dashboard."
