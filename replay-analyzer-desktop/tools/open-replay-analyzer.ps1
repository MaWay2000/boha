[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$dashboard = Join-Path $PSScriptRoot 'replay-analyzer-gui.ps1'
$dataDirectory = Join-Path $env:LOCALAPPDATA 'BohaReplayAnalyzer'
$showRequest = Join-Path $dataDirectory 'show-dashboard.request'
$powershell = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$session = (Get-Process -Id $PID).SessionId
$mutex = [Threading.Mutex]::new($false, 'Local\BohaReplayAnalyzerOpen')
$ownsMutex = $false
try {
    try {
        $ownsMutex = $mutex.WaitOne(5000)
    } catch [Threading.AbandonedMutexException] {
        $ownsMutex = $true
    }
    if (!$ownsMutex) { return }

    # The dashboard handles this request on its own UI thread, even when hidden.
    [void] [IO.Directory]::CreateDirectory($dataDirectory)
    $running = Get-Process -Name powershell -ErrorAction SilentlyContinue |
        Where-Object { $_.SessionId -eq $session -and $_.MainWindowTitle -eq 'Boha Replay Analyzer' } |
        Select-Object -First 1
    if (!$running) {
        $filter = "Name='powershell.exe' AND SessionId=" + $session
        $running = Get-CimInstance Win32_Process -Filter $filter |
            Where-Object { $_.CommandLine -like ('*' + $dashboard + '*') } |
            Select-Object -First 1
    }
    if ($running) {
        [IO.File]::WriteAllText($showRequest, '')
        return
    }

    Start-Process -FilePath $powershell -WindowStyle Hidden -WorkingDirectory $PSScriptRoot `
        -ArgumentList ('-NoProfile -Sta -ExecutionPolicy Bypass -WindowStyle Hidden -File "' + $dashboard + '"')
} finally {
    if ($ownsMutex) { $mutex.ReleaseMutex() }
    $mutex.Dispose()
}
