param([switch] $SmokeTest, [switch] $StartHidden)

$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.Net.Http
Add-Type -AssemblyName System.Windows.Forms.DataVisualization
Add-Type -AssemblyName System.IO.Compression.FileSystem

$script:taskName = 'Boha Replay Analyzer'
$script:workerPath = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot 'replay-worker.mjs')).Path
$script:analyzerPath = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot 'analyze-replay-outcome.mjs')).Path
$script:analyzerVersion = ([regex]::Match(
    (Get-Content -LiteralPath $script:analyzerPath -Raw),
    "ANALYZER_VERSION\s*=\s*'([^']+)'"
)).Groups[1].Value
$script:appVersion = '3.6.27'
$script:versionChangeLog = @"
Version 3.6.27
- Separate verified Last Refuge results from unresolved replays in daily statistics.

Version 3.6.26
- Moves Restart analyzer into the top header beside the version badge.

Version 3.6.25
- Adds a safe Restart analyzer button to the main dashboard.
- Defers restart while a replay is actively being analyzed.

Version 3.6.24
- Supports the separately configured private Arc telemetry engine for exact combat, repairs, applied gifts and power changes.
- Checks the native executable checksum and keeps other engine profiles on their configured binaries.
- Falls back to the configured engine if native telemetry playback fails.

Version 3.6.23
- Records Arc construction, research, destruction, ownership and value/balance samples using existing event subscriptions.
- Keeps original mod callbacks and existing Battlefield positions unchanged; unaudited script layouts retain partial coverage.

Version 3.6.22
- Records Arc Mod Battlefield positions through a namespaced read-only observer.
- Preserves the original rules entry point and mod callbacks, including Survival and Tower Defense scripts.
- Startup cleanup preserves active replay runs from other analyzer instances and tools.

Version 3.6.21
- Adds a separate Arc Mod row to the desktop replay counters and combined total.
- Shows unresolved Arc results as Unknown and supports short Arc replay analysis.

Version 3.6.20
- Processes WaveHoster replays in the normal analyzer queue, including verified mods and Tower Defense outcomes.
- Collects event telemetry for unmodded WaveHoster PvP using analyzer core 3.4.4.
- Includes the event hook required for verified construction, research and ownership coverage.
- Packages the mod verification and Tower Defense helpers required by the updated core.

Version 3.6.19
- Packages the replay telemetry module required by analyzer core 3.4.0.
- Records the real analyzer core version while using the compatible 3.3.1 server result contract.

Version 3.6.18
- Queue inspection now shows the engine evidence stored with each result instead of recalculating an engine from the replay source label.
- New results record the selected engine profile, executable product version, and executable SHA-256 for exact historical identification.
- Fixes empty compatibility patterns incorrectly displaying every non-exact replay version as engine 4.6.2.

Version 3.6.17
- Exports a sanitized ZIP report with JSON plus CSVs for daily statistics, error groups, failures, queue items, missing archives, and service summary.
- Redacts and scans for the configured worker token, and includes a SHA-256 manifest for every report file.

Version 3.6.16
- Adds opt-out desktop notifications for new dead-letter items, collector/storage warnings, stuck jobs, and archive-recovery failures.
- Persists notification markers so unchanged conditions are not repeated after refreshes or application restarts.

Version 3.6.15
- Automatically checks the published release manifest and highlights the version badge when a verified update is available.
- Applies updates through a staged, per-file verified package with a last-known-good install rollback; worker tokens and settings stay outside the install tree.

Version 3.6.14
- Adds a built-in, local-only Diagnostics report for API, queue, collector, storage, database, compatibility, files, processes, and recent errors.
- Reports only whether a worker token is configured and redacts token-like values from diagnostic text before display, copy, or export.

Version 3.6.13
- Adds verified ZIP backup and restore for Analyzer settings and persistent statistics.
- Uses SQLite snapshot/integrity checks, SHA-256 manifests, safe extraction, and pre-restore safety copies; secrets are excluded.

Version 3.6.12
- Adds proactive replay-storage free-space and writability checks to the normal status heartbeat.
- Shows a main-dashboard warning before the configured reserve is reached and logs each changed warning once.

Version 3.6.11
- Separates source replay labels from executable profiles through a validated compatibility map.
- Maps every positive Retropaganda JB revision to the single JB-compatible engine and shows the resolved profile in Queue inspection.

Version 3.6.10
- Adds Collector controls with live health, last result, Run now, Pause, Resume, and Refresh.
- The supervised collector checks cooperative control requests every five seconds without unsafe process termination.

Version 3.6.9
- Detects analyzer heartbeats stale for three minutes and terminates the complete stuck process tree.
- Releases the server claim and records a bounded retry/dead-letter attempt before restarting the worker.

Version 3.6.8
- Adds a fast read-only Queue inspector for pending, claimed, cooldown, retryable, dead-letter, ignored, excluded, and done states.
- Shows worker claims, attempts, replay identity, version, duration, and timestamps with state filters.

Version 3.6.7
- Groups failures by stable cause codes instead of volatile message wording.
- Adds an Error groups drill-down with category, code, count, and latest raw error.

Version 3.6.6
- Adds statistics date presets, custom ranges, previous/next navigation, and category toggles.
- Adds live reload and CSV export for the currently filtered persistent history.

Version 3.6.5
- Adds archive storage policy settings for automatic/on-demand mode, batch size, interval, and free-space reserve.
- Enforces the configured reserve before starting archive downloads.

Version 3.6.4
- Automatically restores a bounded batch of missing replay archives every ten minutes in automatic mode.
- Verifies WZrp headers and stored SHA-256 values, with persistent cooldown and quarantine states.

Version 3.6.3
- Adds an Archive health window with stored-file, missing-file, size, disk, and source-status checks.
- Lists missing archive records and whether the original source can restore each replay.

Version 3.6.2
- Treats terminal failures as a visible dead-letter queue with replay-level evidence.
- Adds safe Retry selected and Ignore selected actions without changing every failed replay.

Version 3.6.1
- Adds replay-level failure details with map, version, attempts, state, timestamp, and server evidence.
- Keeps Retry failed and Move to ignored available from the detailed failure window.

Version 3.6.0
- Stores Analyzer activity in a persistent SQLite database that survives log rotation and deletion.
- Imports existing rotated-log history automatically and retains log parsing as a safe fallback.

Version 3.5.3
- Reads current and rotated worker logs so the Statistics chart includes older activity.
- Retains twelve rotated logs instead of overwriting the only history file.

Version 3.5.2
- Stops unavailable archived replay downloads from blocking the worker queue indefinitely.
- Preserves newly downloaded replay files for reliable future reanalysis.

Version 3.5.1
- Keeps Retropaganda JB2-JB19 source labels in statistics without adding them as separate replay-engine settings.

Version 3.5.0
- Attributes progress to each replay's original Retropaganda JB version while keeping engine compatibility separate.

Version 3.4.99
- Collapses 4.7.0-jb version rows into a clickable plus/minus summary in the dashboard footer.

Version 3.4.98
- Shows collector delay/error health in the dashboard and Statistics window instead of silently reporting Idle.

Version 3.4.97
- Adds a Statistics window with a daily Done versus Not done chart and retry/error details from the worker log.

Version 3.4.96
- Removes the retired Unit backfill action from the analyzer dashboard.

Version 3.4.95
- Gives Analyzer status and Automatic mode separate fixed-width columns so long status text cannot overlap.

Version 3.4.94
- Stops changed upstream replay files before analysis and records a clear replay-identity failure.
- Preserves pending-result retry attempts instead of overwriting them in an endless analyze/upload loop.

Version 3.4.93
- Makes every footer status mutually exclusive, displays Incomplete replays, and includes download retries in Total.
- Fixes modern Pending counts and makes the bottom Total include every displayed version.

Version 3.4.92
- Counts Done as successfully analyzed replay results, including draws; excluded, 404, and ignored replays remain separate.

Version 3.4.91
- Shows replay downloads queued after a 404 retry under Pending until the files are downloaded or return 404 again.

Version 3.4.90
- Makes the 404 replay totals clickable and adds a confirmation to retry unavailable downloads.

Version 3.4.89
- Keeps only one automatic worker polling when the queue is empty or temporarily unreachable.
- Restores the configured worker count as soon as pending or active replay work is detected.
- Explains connection-level fetch failures in plain language with the next retry time.

Version 3.4.88
- Translates temporary worker-server failures into concise human-readable Recent Activity messages.
- Shows retry timing normally and says when the worker is restarting automatically after the third failure.

Version 3.4.87
- Keeps replay statistics visible when automatic mode or unit backfill is changed.
- Moves mode and action confirmations into Recent Activity instead of replacing the statistics footer.

Version 3.4.86
- Leaves Bohan imports to the dedicated local collector instead of blocking the replay API from the analyzer window.
- The local collector checks Bohan every 15 minutes while keeping replay workers and statistics responsive.

Version 3.4.85
- Restarts automatic workers after three consecutive HTTP 503 responses.
- Counts only enabled replay-engine versions in the combined Total row.
- Keeps cached statistics and logs temporary server failures without opening a blocking popup.

Version 3.4.84
- Moves the analyzer worker from the retired hosted database to the local MariaDB API.
- Allows unencrypted worker traffic only on the local loopback interface.
- Uses a stable native replay stream to prevent concurrent download crashes.
- Includes the replay network decoder required by the analyzer.
- Recovers stale local job claims after an interrupted worker exits.

Version 3.4.83
- Shows failed replay jobs only under Failed instead of duplicating them under Pending.
- Adds a Move failed to ignored action to the Failed replays dialog.

Version 3.4.82
- Runs failed-replay retry in the background so the dashboard remains responsive.
- Reports retry completion from the UI timer and stops an unfinished retry when the app closes.

Version 3.4.81
- Falls back to local worker history when the server retry endpoint is temporarily unavailable.
- Adds time limits to worker API requests so Retry cannot wait forever.

Version 3.4.80
- Fixes Retry failed replays when worker.json contains a UTF-8 byte-order mark.
- Writes worker configuration as BOM-free UTF-8 for Node.js compatibility.

Version 3.4.79
- Applies hidden startup only once so restoring Analyzer1 cannot hide the dashboard again.

Version 3.4.78
- Uses the normal WinForms application loop so the dashboard can hide and restore without ending the process.

Version 3.4.77
- Restores the already-running hidden dashboard without calling Show twice and stopping the PowerShell pipeline.

Version 3.4.76
- Keeps the background dashboard message loop alive by minimizing it invisibly instead of hiding the modal form.

Version 3.4.75
- Keeps the analyzer dashboard truly hidden when Windows starts it in background mode.
- Makes Analyzer1 signal the running dashboard to restore itself without leaving a helper process behind.

Version 3.4.74
- Adds a reliable Analyzer1 launcher that restores the existing dashboard or starts one hidden and brings only the dashboard forward.
- Keeps Windows autostart silent while allowing the desktop shortcut to show the same running analyzer.

Version 3.4.73
- Prevents multiple local workers from analyzing the same replay when a legacy server returns a duplicate job.
- Makes server-side replay claims atomic so concurrent workers cannot overwrite an existing claim.

Version 3.4.72
- Fixes the portable runtime path and forces the dashboard to the foreground when launched from a shortcut.
- Uses a visible direct PowerShell shortcut on systems where Windows Script Host is blocked.

Version 3.4.71
- Supports the bundled portable Node.js runtime used by the downloadable installer.
- Repairs stale duplicate queue state when connected to an older worker server.

Version 3.4.70
- Adds a Server settings window for editing and testing the worker server URL and token.

Version 3.4.69
- Downloads an exact missing replay map from the official map database and retries once.

Version 3.4.68
- Refreshes queue statistics automatically after an analyzed replay result is accepted.

Version 3.4.67
- Displays completion percentages with two decimals and a leading zero below 10 percent.

Version 3.4.66
- Extends the main status, progress, activity and footer controls across the full available window width.

Version 3.4.65
- Automatically adds detected Bohan replay versions to Settings so their executable can be configured and enabled.

Version 3.4.64
- Automatically adds newly detected Bohan replay versions to the queue footer and Refresh summary.

Version 3.4.63
- Adds 404 and Ignored replay counts to every version row and counts both as Done.
- Includes the imported 4.7.0-jb1 queue row so the combined Total matches Bohan's source inventory.

Version 3.4.62
- Checks the live Bohan replay feed at startup instead of relying only on the cached GitHub manifest.
- Imports the historical Bohan backlog in batches and reports available, imported and remaining replay totals.

Version 3.4.61
- Counts excluded replays as Done in both the displayed count and completion percentage.

Version 3.4.60
- Sets the default analyzer window size to the current 1244 x 816 layout.

Version 3.4.59
- Renames Completed queue statistics to Done.
- Adds the exact total replay count to every version row and the combined Total row.

Version 3.4.58
- Removes cooldown counts from the queue footer.
- Shows the percentage of total replays represented by Completed for each version and Total.

Version 3.4.57
- Adds Warzone 2100 4.6.2 as a separately configurable replay engine.
- Shows 4.6.2 queue statistics and includes them in the Total row.

Version 3.4.56
- Adds pending replay priority sorting by newest, oldest, shortest or longest game.

Version 3.4.55
- Colors successful server queue-statistics update activity lines green.

Version 3.4.54
- Removes the subtitle, Safe Processing summary and duplicated Last activity line.
- Compacts the dashboard around the remaining status and worker controls.

Version 3.4.53
- Colors successful Bohan check/completion activity lines green.
- Colors nonzero new, downloaded, parsed and added synchronization counts red.

Version 3.4.52
- Fixes RichTextBox newline offsets so enabled-version and failed-count colors select the correct characters.

Version 3.4.51
- Restores the Total label to the normal footer color.

Version 3.4.50
- Keeps Failed labels neutral and colors only nonzero failed counts red.

Version 3.4.49
- Adds a server-backed Replay ignore list window to Settings.
- Shows the exact replay filename, ID and message for Bohan synchronization errors.

Version 3.4.48
- Gives the Total label a bright summary color and displays Failed statistics in red.

Version 3.4.47
- Keeps every replay-statistics entry on one line and expands the footer with the window.

Version 3.4.46
- Adds an aligned Total row to the per-version replay statistics.
- Highlights replay-engine versions enabled in Settings in green.

Version 3.4.45
- Allows Microsoft Store WindowsApps aliases selected in Settings to remain enabled in the Node replay worker.

Version 3.4.44
- Allows pending replays with existing Bohan/source scores to receive full engine analysis.
- Shows an idle worker as Waiting for replay instead of Preparing.

Version 3.4.43
- Fixes Bohan synchronization failing because its background thread had no PowerShell runspace.

Version 3.4.42
- Checks Bohan for new replay games when the analyzer starts and every hour while it remains open.

Version 3.4.41
- Logs whether Refresh successfully received current queue statistics from the server or failed.

Version 3.4.40
- Keeps queue statistics sourced from the live server and reports Refresh errors instead of showing cached worker totals.

Version 3.4.39
- Renames Unknown replay totals to Crashed for games without a clear ending.

Version 3.4.38
- Waits for failed-job retry results, refreshes queue totals, and reports success or server errors.

Version 3.4.37
- Arranges worker settings in a compact two-row, two-column grid.

Version 3.4.36
- Compacts the Settings window by removing unused vertical space.

Version 3.4.35
- Removes the replay-engine helper text and closes the resulting layout gap.

Version 3.4.34
- Renames Cpu priority and aligns its selector on the same row.

Version 3.4.33
- Replaces the oversized version-history message with a compact scrollable window.

Version 3.4.32
- Moves the priority selector beside its heading and removes the CPU-time helper text.

Version 3.4.31
- Moves the priority selector beside its help text and removes the extra priority description.

Version 3.4.30
- Removes the redundant Retry failed jobs button from Settings.

Version 3.4.29
- Makes Failed totals clickable and adds a Retry failed confirmation popup.

Version 3.4.28
- Replaces verbose worker startup details in Recent Activity with compact replay match information.

Version 3.4.27
- Shortens and resizes the footer Refresh button to fit beside the version statistics.

Version 3.4.26
- Combines Analyze next replay and Pause into one Start/Pause control.

Version 3.4.25
- Removes the redundant main Refresh button while retaining Refresh stats.

Version 3.4.24
- Replaces Stop with Pause and prevents automatic mode from restarting a paused worker.

Version 3.4.23
- Aligns the per-version statistics into fixed-width columns for easier comparison.

Version 3.4.22
- Adds a dedicated Refresh stats button for the per-version queue totals.
- Keeps freshly requested totals instead of replacing them with an older worker snapshot.

Version 3.4.21
- Shows pending, cooldown, completed, unknown, draw, failed and excluded totals separately for each replay engine version.

Version 3.4.20
- Always shows the independent cooldown total for each replay engine version, including zero.

Version 3.4.19
- Shows per-version replay totals currently waiting on the six-hour retry cooldown.

Version 3.4.18
- Restores completed, unknown, failed and excluded totals below the version-specific pending lines.

Version 3.4.17
- Simplifies the footer to pending replay counts only.
- Shows separate pending totals for Warzone 4.6.3 and 4.7.0.

Version 3.4.16
- Adds separate Warzone 4.6.3 and 4.7.0 replay-engine settings.
- Only claims replays whose exact game version is enabled and configured.

Version 3.4.15
- Adds a dedicated Unit backfill action powered by the fast direct replay parser.
- Stops normal replay workers before unit backfill so Warzone is never launched for unit-only work.
- Keeps full replay analysis and unit-only historical backfill as separate workloads.

Version 3.4.14
- Integrated unit-design extraction into the normal replay analyzer.
- Unit favorites are now published with each completed replay result.
- Unit metadata uses the existing worker retry queue and replay download.

Version 3.4.13
- Labels short and missing-duration replay games as excluded.
- Shows the excluded replay total in queue status and footer details.

Version 3.4.12
- Excludes replay games shorter than three minutes from analyzer processing.
- Removes excluded short games from analyzer queue totals.

Version 3.4.11
- Processes eligible replay jobs from shortest game duration to longest.
- Leaves replays with missing duration metadata until after timed matches.

Version 3.4.10
- Prevents missing local analyzer files from being submitted as failed replays.
- Prioritizes retryable analyzer errors ahead of unresolved unknown results.

Version 3.4.9
- Prioritizes untouched replays ahead of failed analysis retries.
- Delays unknown and error retries for six hours.
- Restricts worker log rotation to worker 1.

Version 3.4.8
- Cleans obsolete progress and lock files for inactive workers.
- Writes timestamps to software update history entries.
- Rotates the worker activity log at 5 MB and keeps one backup.

Version 3.4.7
- Moves queue status and retry state out of large telemetry records.
- Prevents claims from succeeding before a failed queue-status response.
- Preserves worker progress details when a server request fails.
- Adds exponential retry backoff and contextual API error logging.

Version 3.4.6
- Removes blocking server polling from the interface timer.
- Prevents repeated failed status requests from locking the controls.
- Shows cached queue totals even while automatic mode is disabled.

Version 3.4.5
- Restores pending, completed, unknown and failed queue totals.
- Uses the latest queue snapshot available from any active worker.

Version 3.4.4
- Moved replay claims from large telemetry records to an indexed claim table.
- Releases claims immediately when worker results are accepted.
- Reduces database load during concurrent queue requests.

Version 3.4.3
- Replaced database row locking with a lightweight queue claim lock.
- Prevents shared-hosting MySQL disconnects during concurrent job requests.

Version 3.4.2
- Keeps the interface responsive while workers are active.
- Fixes expiring server claims that allowed duplicate replay assignments.
- Cleans up orphaned headless Warzone replay processes at startup.

Version 3.4.1
- Worker rows show match ID, map, processing phase and replay time.
- Worker rows show real runtime and estimated time remaining.

Version 3.4.0
- Configurable 1-4 concurrent replay workers.
- Two workers enabled by default.
- Separate worker progress, locks and pending-result storage.
- Atomic server-side replay claims prevent duplicate processing.

Version 3.3.0
- Exact droid and structure destruction events.
- Destroyed objects disappear at their real replay timestamp.
- Older tactical replay results remain compatible.

Version 3.2.0
- Droid components, weapons and structure definitions.
- Object direction data for real-model battlefield rendering.

Version 3.1.0
- Tactical unit and structure positions with health snapshots.
- 3-second 1v1 and 10-second multiplayer samples.

Version 3.0.0
- Initial replay-only outcomes and extended player statistics.
"@
$bundledNodePath = Join-Path (Split-Path -Parent $PSScriptRoot) 'runtime\node.exe'
$script:nodePath = if (Test-Path -LiteralPath $bundledNodePath) {
    (Resolve-Path -LiteralPath $bundledNodePath).Path
} else {
    (Get-Command node -ErrorAction Stop).Source
}
$script:dataDirectory = Join-Path $env:LOCALAPPDATA 'BohaReplayAnalyzer'
$script:localWorkerServerUrl = 'http://127.0.0.1:8787/wzstats/api/v1/worker'
$script:legacyWorkerServerUrl = ''
$script:logPath = Join-Path $script:dataDirectory 'worker.log'
$script:statisticsStorePath = Join-Path $PSScriptRoot 'statistics-store.mjs'
$script:compatibilityMapPath = Join-Path $PSScriptRoot 'version-compatibility.json'
$script:safeUpdaterPath = Join-Path $PSScriptRoot 'safe-update-replay-analyzer.ps1'
$script:updateManifestUrl = ''
$script:updateArchiveUrl = ''
$script:versionStatePath = Join-Path $script:dataDirectory 'software-version.json'
$script:updateLogPath = Join-Path $script:dataDirectory 'software-update.log'
$script:notificationStatePath = Join-Path $script:dataDirectory 'notification-state.json'
$script:trackedSoftwareFiles = @(
    @{ name = 'analyzer-core'; path = $script:analyzerPath },
    @{ name = 'worker-core'; path = $script:workerPath },
    @{ name = 'statistics-store'; path = $script:statisticsStorePath },
    @{ name = 'version-compatibility'; path = $script:compatibilityMapPath },
    @{ name = 'safe-updater'; path = $script:safeUpdaterPath },
    @{ name = 'gui'; path = $script:MyInvocation.MyCommand.Path }
)
$script:defaultPollSeconds = 300
$script:defaultRetrySeconds = 30
$script:defaultMaxPendingAttempts = 5
$script:defaultWorkerCount = 2
$script:defaultPendingSort = 'shortest'
$script:defaultArchiveMode = 'preserve'
$script:defaultArchiveBatchSize = 5
$script:defaultArchiveIntervalMinutes = 10
$script:defaultArchiveReserveGb = 20
$script:pendingSortOptions = [ordered]@{
    'Newest first' = 'newest'
    'Oldest first' = 'oldest'
    'Shortest first' = 'shortest'
    'Longest first' = 'longest'
}
$script:supportedGameVersions = @('4.6.2', '4.6.3', '4.7.0', '4.7.0-jb1')
$script:settingsPath = Join-Path $script:dataDirectory 'interface-settings.json'
$script:showRequestPath = Join-Path $script:dataDirectory 'show-dashboard.request'
$script:hiddenStartupPending = [bool] $StartHidden
$script:restartRequested = $false
$script:workerProcesses = @{}
$script:lastLogWriteUtc = [DateTime]::MinValue
$script:lastQueueCheckUtc = [DateTime]::MinValue
$script:lastAcceptedResultMarker = $null
$script:lastAutomaticCheckUtc = [DateTime]::MinValue
$script:lastStuckWatchdogUtc = [DateTime]::MinValue
$script:lastBohanSyncUtc = [DateTime]::MinValue
$script:bohanSyncInProgress = $false
$script:bohanSyncTask = $null
$script:bohanSyncRequest = $null
$script:bohanCollectorNoticeLogged = $false
$script:lastArchiveRecoveryUtc = [DateTime]::MinValue
$script:archiveRecoveryInProgress = $false
$script:archiveRecoveryTask = $null
$script:archiveRecoveryRequest = $null
$script:failedRetryProcess = $null
$script:failedRetryFailedBefore = 0
$script:failedRetryAction = 'retry'

function Update-SupportedGameVersions([string[]] $Versions) {
    # Queue/source version labels belong in statistics. They are not separate
    # executable configurations; all supported JB replays use the jb1 engine.
    $null = $Versions
}
$script:bohanSyncClient = New-Object System.Net.Http.HttpClient
$script:bohanSyncClient.Timeout = [TimeSpan]::FromMinutes(25)
$script:archiveRecoveryClient = New-Object System.Net.Http.HttpClient
$script:archiveRecoveryClient.Timeout = [TimeSpan]::FromMinutes(12)
$script:automaticEnabled = $false
$script:queueStatus = $null
$script:collectorStatus = $null
$script:storageStatus = $null
$script:lastCollectorHealthMarker = ''
$script:lastStorageWarningMarker = ''
$script:automaticWorkerTargetCount = 1
$script:updateCheckClient = New-Object System.Net.Http.HttpClient
$script:updateCheckClient.Timeout = [TimeSpan]::FromSeconds(30)
$script:updateCheckTask = $null
$script:lastUpdateCheckUtc = [DateTime]::MinValue
$script:availableSoftwareUpdate = $null
$script:lastUpdateNoticeVersion = ''
$script:notifyIcon = $null

function Remove-ObsoleteWorkerState {
    $configuredWorkerCount = $script:defaultWorkerCount
    if (Test-Path -LiteralPath $script:settingsPath) {
        try {
            $savedSettings = Get-Content -LiteralPath $script:settingsPath -Raw | ConvertFrom-Json
            $savedWorkerCount = [int] $savedSettings.workerCount
            if ($savedWorkerCount -ge 1 -and $savedWorkerCount -le 4) {
                $configuredWorkerCount = $savedWorkerCount
            }
        } catch {
            $configuredWorkerCount = $script:defaultWorkerCount
        }
    }

    $inactiveWorkerIds = @(($configuredWorkerCount + 1)..4 | Where-Object { $_ -gt $configuredWorkerCount -and $_ -le 4 })
    foreach ($workerId in $inactiveWorkerIds) {
        $lockPath = Join-Path $script:dataDirectory ("worker-{0}.lock" -f $workerId)
        $progressPath = Join-Path $script:dataDirectory ("progress-{0}.json" -f $workerId)
        $ownerIsRunning = $false
        if (Test-Path -LiteralPath $lockPath) {
            try {
                $ownerPid = [int] ((Get-Content -LiteralPath $lockPath -Raw | ConvertFrom-Json).pid)
                $ownerIsRunning = $null -ne (Get-Process -Id $ownerPid -ErrorAction SilentlyContinue)
            } catch {
                $ownerIsRunning = $false
            }
        }
        if (-not $ownerIsRunning) {
            Remove-Item -LiteralPath $lockPath -Force -ErrorAction SilentlyContinue
            Remove-Item -LiteralPath $progressPath -Force -ErrorAction SilentlyContinue
        }
    }

    $legacyLockPath = Join-Path $script:dataDirectory 'worker.lock'
    $legacyProgressPath = Join-Path $script:dataDirectory 'progress.json'
    $legacyOwnerIsRunning = $false
    if (Test-Path -LiteralPath $legacyLockPath) {
        try {
            $legacyOwnerPid = [int] ((Get-Content -LiteralPath $legacyLockPath -Raw | ConvertFrom-Json).pid)
            $legacyOwnerIsRunning = $null -ne (Get-Process -Id $legacyOwnerPid -ErrorAction SilentlyContinue)
        } catch {
            $legacyOwnerIsRunning = $false
        }
    }
    if (-not $legacyOwnerIsRunning) {
        Remove-Item -LiteralPath $legacyLockPath -Force -ErrorAction SilentlyContinue
        Remove-Item -LiteralPath $legacyProgressPath -Force -ErrorAction SilentlyContinue
    }
}

Remove-ObsoleteWorkerState

$script:priorityProfiles = @{
    'Low' = @{ TaskPriority = 10; ProcessPriority = 'Idle'; Description = 'Minimum CPU impact. Analysis takes longer.' }
    'Below normal' = @{ TaskPriority = 8; ProcessPriority = 'BelowNormal'; Description = 'Recommended. Keeps the computer responsive while analyzing.' }
    'Normal' = @{ TaskPriority = 5; ProcessPriority = 'Normal'; Description = 'Faster analysis, but it can make other applications less responsive.' }
    'High' = @{ TaskPriority = 1; ProcessPriority = 'High'; Description = 'Maximum analyzer performance. The computer may become difficult to use while processing.' }
}

function Get-AnalyzerTask {
    Get-ScheduledTask -TaskName $script:taskName -ErrorAction SilentlyContinue
}

function Get-WorkerRunning([int] $WorkerId) {
    if ($script:workerProcesses.ContainsKey($WorkerId)) {
        $workerProcess = $script:workerProcesses[$WorkerId]
        try {
            if (-not $workerProcess.HasExited) {
                return $true
            }
        } catch {
        }
        $script:workerProcesses.Remove($WorkerId)
    }
    return $false
}

function Get-RunningWorkerCount {
    $count = 0
    foreach ($workerId in 1..4) {
        if (Get-WorkerRunning $workerId) { $count++ }
    }
    return $count
}

function Test-WorkerProcessingReplay([int] $WorkerId) {
    if (-not (Get-WorkerRunning $WorkerId)) {
        return $false
    }
    $workerProgress = Read-AnalyzerProgress $WorkerId
    return $null -ne $workerProgress -and [string] $workerProgress.state -eq 'analyzing'
}

function Repair-StuckWorkers {
    if (([DateTime]::UtcNow - $script:lastStuckWatchdogUtc).TotalSeconds -lt 30) { return }
    $script:lastStuckWatchdogUtc = [DateTime]::UtcNow
    foreach ($workerId in 1..4) {
        if (-not (Get-WorkerRunning $workerId)) { continue }
        $progress = Read-AnalyzerProgress $workerId
        if ($null -eq $progress -or [string] $progress.state -ne 'analyzing' -or [int64] $progress.matchId -lt 1) { continue }
        try { $heartbeat = [DateTimeOffset]::Parse([string] $progress.updatedAt).ToUniversalTime() } catch { continue }
        $staleSeconds = ([DateTimeOffset]::UtcNow - $heartbeat).TotalSeconds
        if ($staleSeconds -lt 180) { continue }
        $matchId = [int64] $progress.matchId
        $serverRecorded = $false
        try {
            $config = Get-Content -LiteralPath (Join-Path $script:dataDirectory 'worker.json') -Raw | ConvertFrom-Json
            $headers = @{ Authorization = 'Bearer ' + [string] $config.token }
            $body = @{ matchId = $matchId; workerId = "worker-$workerId" } | ConvertTo-Json -Compress
            $response = Invoke-RestMethod -Method POST -Uri (([string] $config.baseUrl).TrimEnd('/') + '/stuck-job') -Headers $headers -ContentType 'application/json' -Body $body -TimeoutSec 15
            $serverRecorded = $true
            Write-AnalyzerActivity ('Stuck-job watchdog stopped match {0} on worker {1} after {2:N0} stale seconds. Attempt {3}; terminal: {4}.' -f $matchId, $workerId, $staleSeconds, [int] $response.attempts, [bool] $response.terminal)
            [void] (Publish-AnalyzerNotification -Key 'stuck-job' -Marker ("$matchId|$([int] $response.attempts)") -Title 'Stuck replay worker stopped' -Message ("Match $matchId on worker $workerId stopped after $([math]::Round($staleSeconds)) stale seconds. The retry state was recorded.") -NotifyOnInitial)
        } catch {
            Write-AnalyzerActivity ('Stuck-job watchdog could not update server state for match {0}: {1}' -f $matchId, $_.Exception.Message)
        }
        Stop-AppWorker -WorkerId $workerId
        if (-not $serverRecorded) {
            Write-AnalyzerActivity ("Worker $workerId process tree was still terminated; its server claim will expire automatically.")
        }
    }
}

function Get-EnabledPendingReplayCount {
    if ($null -eq $script:queueStatus) {
        return 0
    }
    $enabledVersions = Get-GameVersionSettings
    $pendingCount = 0
    foreach ($version in @(Get-QueueVersionNames $script:queueStatus)) {
        if (-not $enabledVersions.ContainsKey($version) -or -not [bool] $enabledVersions[$version].enabled) {
            continue
        }
        $pendingCount += [int] (Get-VersionStats $script:queueStatus $version).pending
    }
    return $pendingCount
}

function Get-AutomaticWorkerTargetCount([int] $ConfiguredWorkerCount) {
    if ($ConfiguredWorkerCount -le 1) {
        return 1
    }
    foreach ($workerId in 1..$ConfiguredWorkerCount) {
        if (Test-WorkerProcessingReplay $workerId) {
            return $ConfiguredWorkerCount
        }
    }
    if ((Get-EnabledPendingReplayCount) -gt 0) {
        return $ConfiguredWorkerCount
    }
    return 1
}

function Start-AutomaticWorkerIfNeeded {
    if (-not $script:automaticEnabled) {
        return
    }
    $workerSettings = Get-WorkerSettings
    $targetWorkerCount = Get-AutomaticWorkerTargetCount $workerSettings.workerCount
    $script:automaticWorkerTargetCount = $targetWorkerCount
    foreach ($workerId in 1..$targetWorkerCount) {
        if (-not (Get-WorkerRunning $workerId)) {
            Start-AppWorker -WorkerId $workerId
        }
    }
    foreach ($workerId in @($script:workerProcesses.Keys)) {
        if ([int] $workerId -gt $targetWorkerCount -and -not (Test-WorkerProcessingReplay ([int] $workerId))) {
            Stop-AppWorker -WorkerId ([int] $workerId)
        }
    }
}

function Get-InterfaceSettings {
    if (Test-Path -LiteralPath $script:settingsPath) {
        try {
            return Get-Content -LiteralPath $script:settingsPath -Raw | ConvertFrom-Json
        } catch {
        }
    }
    return $null
}

function Get-WorkerSettingInt {
    param(
        [object] $Settings,
        [string] $Name,
        [int] $Minimum,
        [int] $Maximum,
        [int] $Fallback
    )
    if ($null -eq $Settings -or -not (Get-Member -InputObject $Settings -Name $Name -MemberType Properties)) {
        return $Fallback
    }
    try {
        $value = [int] $Settings.$Name
    } catch {
        return $Fallback
    }
    if ($value -lt $Minimum -or $value -gt $Maximum) {
        return $Fallback
    }
    return $value
}

function Clamp-WorkerSettingInt {
    param(
        [object] $Value,
        [int] $Minimum,
        [int] $Maximum,
        [int] $Fallback
    )
    try {
        $parsed = [int] $Value
    } catch {
        return $Fallback
    }
    if ($parsed -lt $Minimum -or $parsed -gt $Maximum) {
        return $Fallback
    }
    return $parsed
}

function Get-WorkerSettings {
    $settings = Get-InterfaceSettings
    $pendingSort = [string] $settings.pendingSort
    if ($script:pendingSortOptions.Values -notcontains $pendingSort) {
        $pendingSort = $script:defaultPendingSort
    }
    return @{
        pollSeconds = Get-WorkerSettingInt -Settings $settings -Name 'pollSeconds' -Minimum 15 -Maximum 3600 -Fallback $script:defaultPollSeconds
        retrySeconds = Get-WorkerSettingInt -Settings $settings -Name 'retrySeconds' -Minimum 5 -Maximum 600 -Fallback $script:defaultRetrySeconds
        maxPendingAttempts = Get-WorkerSettingInt -Settings $settings -Name 'maxPendingAttempts' -Minimum 1 -Maximum 20 -Fallback $script:defaultMaxPendingAttempts
        workerCount = Get-WorkerSettingInt -Settings $settings -Name 'workerCount' -Minimum 1 -Maximum 4 -Fallback $script:defaultWorkerCount
        pendingSort = $pendingSort
    }
}

function Get-StoragePolicy {
    $settings = Get-InterfaceSettings
    $mode = [string] $settings.archiveMode
    if ($mode -notin @('preserve', 'on-demand')) { $mode = $script:defaultArchiveMode }
    return @{
        mode = $mode
        batchSize = Get-WorkerSettingInt -Settings $settings -Name 'archiveBatchSize' -Minimum 1 -Maximum 10 -Fallback $script:defaultArchiveBatchSize
        intervalMinutes = Get-WorkerSettingInt -Settings $settings -Name 'archiveIntervalMinutes' -Minimum 5 -Maximum 1440 -Fallback $script:defaultArchiveIntervalMinutes
        reserveGb = Get-WorkerSettingInt -Settings $settings -Name 'archiveReserveGb' -Minimum 1 -Maximum 500 -Fallback $script:defaultArchiveReserveGb
    }
}

function Get-NotificationsEnabled {
    $settings = Get-InterfaceSettings
    if ($null -ne $settings -and $null -ne $settings.PSObject.Properties['notificationsEnabled']) { return [bool] $settings.notificationsEnabled }
    return $true
}

function Read-NotificationState {
    if (Test-Path -LiteralPath $script:notificationStatePath) {
        try {
            $state = Get-Content -LiteralPath $script:notificationStatePath -Raw | ConvertFrom-Json
            if ($null -ne $state -and $null -ne $state.events) { return $state }
        } catch {
        }
    }
    return [pscustomobject]@{ schemaVersion = 1; events = [pscustomobject]@{} }
}

function Write-NotificationState([object] $State) {
    if (-not (Test-Path -LiteralPath $script:dataDirectory)) { New-Item -ItemType Directory -Path $script:dataDirectory -Force | Out-Null }
    $temporary = $script:notificationStatePath + '.tmp'
    try {
        [IO.File]::WriteAllText($temporary, ($State | ConvertTo-Json -Depth 8), (New-Object Text.UTF8Encoding($false)))
        Move-Item -LiteralPath $temporary -Destination $script:notificationStatePath -Force
    } finally { Remove-Item -LiteralPath $temporary -Force -ErrorAction SilentlyContinue }
}

function Set-NotificationObservation([string] $Key, [string] $Marker) {
    $state = Read-NotificationState
    $property = $state.events.PSObject.Properties[$Key]
    $previous = if ($null -ne $property) { $property.Value } else { $null }
    $entry = [pscustomobject]@{ marker = $Marker; observedAt = [DateTime]::UtcNow.ToString('o') }
    if ($null -ne $property) { $property.Value = $entry } else { $state.events | Add-Member -NotePropertyName $Key -NotePropertyValue $entry }
    Write-NotificationState $state
    return $previous
}

function Show-AnalyzerNotification([string] $Title, [string] $Message, [System.Windows.Forms.ToolTipIcon] $Icon = [System.Windows.Forms.ToolTipIcon]::Warning) {
    if (-not (Get-NotificationsEnabled) -or $null -eq $script:notifyIcon) { return $false }
    $safeTitle = if ($Title.Length -gt 63) { $Title.Substring(0, 63) } else { $Title }
    $safeMessage = if ($Message.Length -gt 255) { $Message.Substring(0, 252) + '...' } else { $Message }
    $script:notifyIcon.ShowBalloonTip(8000, $safeTitle, $safeMessage, $Icon)
    return $true
}

function Publish-AnalyzerNotification {
    param(
        [string] $Key,
        [string] $Marker,
        [string] $Title,
        [string] $Message,
        [switch] $NotifyOnInitial,
        [System.Windows.Forms.ToolTipIcon] $Icon = [System.Windows.Forms.ToolTipIcon]::Warning
    )
    $previous = Set-NotificationObservation -Key $Key -Marker $Marker
    if ($null -ne $previous -and [string] $previous.marker -eq $Marker) { return $false }
    if ($null -eq $previous -and -not $NotifyOnInitial) { return $false }
    return Show-AnalyzerNotification -Title $Title -Message $Message -Icon $Icon
}

function Observe-DeadLetterCount([int] $Count) {
    $previous = Set-NotificationObservation -Key 'dead-letter-count' -Marker ([string] $Count)
    if ($null -eq $previous) { return $false }
    $previousCount = 0
    [void] [int]::TryParse([string] $previous.marker, [ref] $previousCount)
    if ($Count -le $previousCount) { return $false }
    return Show-AnalyzerNotification -Title 'Replay moved to dead-letter' -Message ("Dead-letter replays increased from $previousCount to $Count. Open Queue or failed replay details to review them.")
}

function Get-CompatibleEngineProfile([string] $Version) {
    try {
        $map = Get-Content -LiteralPath $script:compatibilityMapPath -Raw | ConvertFrom-Json
        foreach ($profile in @($map.profiles)) {
            if (@($profile.exactVersions) -contains $Version) { return [string] $profile.id }
        }
        foreach ($profile in @($map.profiles)) {
            foreach ($pattern in @($profile.versionPatterns | Where-Object { -not [string]::IsNullOrWhiteSpace([string] $_) })) {
                if ($Version -match [string] $pattern) { return [string] $profile.id }
            }
        }
    } catch {
    }
    return 'unmapped'
}

function Get-QueueItemEngineLabel([object] $Item) {
    $profile = [string] $Item.engineProfile
    $executableVersion = [string] $Item.engineExecutableVersion
    $reportedVersion = [string] $Item.gameVersion
    if (-not [string]::IsNullOrWhiteSpace($profile)) {
        $version = if (-not [string]::IsNullOrWhiteSpace($executableVersion)) { $executableVersion } elseif ($reportedVersion -ne 'unknown') { $reportedVersion } else { '' }
        if ([string]::IsNullOrWhiteSpace($version) -or $version -eq $profile) { return $profile }
        return "$profile ($version)"
    }
    if ([string] $Item.state -eq 'done' -and -not [string]::IsNullOrWhiteSpace($reportedVersion) -and $reportedVersion -ne 'unknown') {
        return "$reportedVersion (legacy record)"
    }
    return 'Not analyzed'
}

function Get-GameVersionSettings {
    $settings = Get-InterfaceSettings
    $workerConfigPath = Join-Path $script:dataDirectory 'worker.json'
    $legacyWarzonePath = ''
    if (Test-Path -LiteralPath $workerConfigPath) {
        try {
            $legacyWarzonePath = [string] ((Get-Content -LiteralPath $workerConfigPath -Raw | ConvertFrom-Json).warzonePath)
        } catch {
        }
    }
    $hasSavedVersions = $null -ne $settings -and $null -ne $settings.gameVersions
    if ($hasSavedVersions) {
        Update-SupportedGameVersions @($settings.gameVersions.PSObject.Properties.Name)
    }
    $result = @{}
    foreach ($version in $script:supportedGameVersions) {
        $enabled = $false
        $path = ''
        if ($hasSavedVersions) {
            $property = $settings.gameVersions.PSObject.Properties[$version]
            if ($null -ne $property) {
                $enabled = [bool] $property.Value.enabled
                $path = [string] $property.Value.path
            }
        } elseif ($version -eq '4.7.0') {
            $enabled = -not [string]::IsNullOrWhiteSpace($legacyWarzonePath)
            $path = $legacyWarzonePath
        }
        $result[$version] = @{ enabled = $enabled; path = $path }
    }
    return $result
}

function Save-InterfaceSettings {
    param(
        [object] $Priority = $null,
        [object] $PollSeconds = $null,
        [object] $RetrySeconds = $null,
        [object] $MaxPendingAttempts = $null,
        [object] $WorkerCount = $null,
        [object] $PendingSort = $null,
        [object] $GameVersions = $null,
        [object] $ArchiveMode = $null,
        [object] $ArchiveBatchSize = $null,
        [object] $ArchiveIntervalMinutes = $null,
        [object] $ArchiveReserveGb = $null,
        [object] $NotificationsEnabled = $null
    )
    if (-not (Test-Path -LiteralPath $script:dataDirectory)) {
        New-Item -ItemType Directory -Path $script:dataDirectory -Force | Out-Null
    }
    $selectedPriority = Get-SelectedPriority
    if ($null -ne $Priority -and $script:priorityProfiles.ContainsKey([string] $Priority)) {
        $selectedPriority = [string] $Priority
    }
    $existingSettings = Get-InterfaceSettings
    $storedPollSeconds = Get-WorkerSettingInt -Settings $existingSettings -Name 'pollSeconds' -Minimum 15 -Maximum 3600 -Fallback $script:defaultPollSeconds
    $storedRetrySeconds = Get-WorkerSettingInt -Settings $existingSettings -Name 'retrySeconds' -Minimum 5 -Maximum 600 -Fallback $script:defaultRetrySeconds
    $storedMaxPendingAttempts = Get-WorkerSettingInt -Settings $existingSettings -Name 'maxPendingAttempts' -Minimum 1 -Maximum 20 -Fallback $script:defaultMaxPendingAttempts
    $storedWorkerCount = Get-WorkerSettingInt -Settings $existingSettings -Name 'workerCount' -Minimum 1 -Maximum 4 -Fallback $script:defaultWorkerCount
    $storedPendingSort = [string] $existingSettings.pendingSort
    if ($script:pendingSortOptions.Values -notcontains $storedPendingSort) {
        $storedPendingSort = $script:defaultPendingSort
    }
    $pollSecondsValue = if ($null -eq $PollSeconds) { $storedPollSeconds } else { Clamp-WorkerSettingInt -Value $PollSeconds -Minimum 15 -Maximum 3600 -Fallback $storedPollSeconds }
    $retrySecondsValue = if ($null -eq $RetrySeconds) { $storedRetrySeconds } else { Clamp-WorkerSettingInt -Value $RetrySeconds -Minimum 5 -Maximum 600 -Fallback $storedRetrySeconds }
    $maxPendingAttemptsValue = if ($null -eq $MaxPendingAttempts) { $storedMaxPendingAttempts } else { Clamp-WorkerSettingInt -Value $MaxPendingAttempts -Minimum 1 -Maximum 20 -Fallback $storedMaxPendingAttempts }
    $workerCountValue = if ($null -eq $WorkerCount) { $storedWorkerCount } else { Clamp-WorkerSettingInt -Value $WorkerCount -Minimum 1 -Maximum 4 -Fallback $storedWorkerCount }
    $pendingSortValue = if ($null -ne $PendingSort -and $script:pendingSortOptions.Values -contains [string] $PendingSort) { [string] $PendingSort } else { $storedPendingSort }
    $gameVersionsValue = if ($null -eq $GameVersions) { Get-GameVersionSettings } else { $GameVersions }
    $storedPolicy = Get-StoragePolicy
    $archiveModeValue = if ([string] $ArchiveMode -in @('preserve', 'on-demand')) { [string] $ArchiveMode } else { [string] $storedPolicy.mode }
    $archiveBatchValue = if ($null -eq $ArchiveBatchSize) { [int] $storedPolicy.batchSize } else { Clamp-WorkerSettingInt -Value $ArchiveBatchSize -Minimum 1 -Maximum 10 -Fallback ([int] $storedPolicy.batchSize) }
    $archiveIntervalValue = if ($null -eq $ArchiveIntervalMinutes) { [int] $storedPolicy.intervalMinutes } else { Clamp-WorkerSettingInt -Value $ArchiveIntervalMinutes -Minimum 5 -Maximum 1440 -Fallback ([int] $storedPolicy.intervalMinutes) }
    $archiveReserveValue = if ($null -eq $ArchiveReserveGb) { [int] $storedPolicy.reserveGb } else { Clamp-WorkerSettingInt -Value $ArchiveReserveGb -Minimum 1 -Maximum 500 -Fallback ([int] $storedPolicy.reserveGb) }
    $notificationsEnabledValue = if ($null -eq $NotificationsEnabled) { Get-NotificationsEnabled } else { [bool] $NotificationsEnabled }
    @{
        priority = $selectedPriority
        automaticEnabled = $script:automaticEnabled
        pollSeconds = $pollSecondsValue
        retrySeconds = $retrySecondsValue
        maxPendingAttempts = $maxPendingAttemptsValue
        workerCount = $workerCountValue
        pendingSort = $pendingSortValue
        gameVersions = $gameVersionsValue
        archiveMode = $archiveModeValue
        archiveBatchSize = $archiveBatchValue
        archiveIntervalMinutes = $archiveIntervalValue
        archiveReserveGb = $archiveReserveValue
        notificationsEnabled = $notificationsEnabledValue
    } | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $script:settingsPath -Encoding UTF8
}

function Get-SelectedPriority {
    $savedSettings = Get-InterfaceSettings
    if ($null -ne $savedSettings) {
        if ($script:priorityProfiles.ContainsKey([string] $savedSettings.priority)) {
            return [string] $savedSettings.priority
        }
    }

    $analyzerTask = Get-AnalyzerTask
    if ($null -ne $analyzerTask) {
        $taskPriority = [int] $analyzerTask.Settings.Priority
        if ($taskPriority -ge 10) { return 'Low' }
        if ($taskPriority -le 2) { return 'High' }
        if ($taskPriority -le 5) { return 'Normal' }
    }
    return 'Below normal'
}

function Set-AnalyzerPriority([string] $priorityName) {
    if (-not $script:priorityProfiles.ContainsKey($priorityName)) {
        throw "Unknown priority: $priorityName"
    }

    if (-not (Test-Path -LiteralPath $script:dataDirectory)) {
        New-Item -ItemType Directory -Path $script:dataDirectory -Force | Out-Null
    }
    $currentWorkerSettings = Get-WorkerSettings
    Save-InterfaceSettings -Priority $priorityName -PollSeconds $currentWorkerSettings.pollSeconds -RetrySeconds $currentWorkerSettings.retrySeconds -MaxPendingAttempts $currentWorkerSettings.maxPendingAttempts

    $profile = $script:priorityProfiles[$priorityName]
    $targetProcesses = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object {
        ($_.Name -eq 'node.exe' -and ($_.CommandLine -like '*replay-worker.mjs*' -or $_.CommandLine -like '*analyze-replay-outcome.mjs*')) -or
        ($_.Name -eq 'warzone2100.exe' -and $_.CommandLine -like '*--loadreplay=probe*')
    }
    foreach ($targetProcess in $targetProcesses) {
        try {
            (Get-Process -Id $targetProcess.ProcessId -ErrorAction Stop).PriorityClass = [System.Diagnostics.ProcessPriorityClass]::$($profile.ProcessPriority)
        } catch {
        }
    }
    foreach ($workerProcess in @($script:workerProcesses.Values)) {
        try { $workerProcess.PriorityClass = [System.Diagnostics.ProcessPriorityClass]::$($profile.ProcessPriority) } catch {}
    }
}

function Convert-LogLineToLocalTime {
    param([string]$Line)

    if ($Line -match '^\[(?<Timestamp>\d{4}-\d{2}-\d{2}T[^\]]+Z)\](?<Message>.*)$') {
        try {
            $localTime = [DateTimeOffset]::Parse($Matches.Timestamp).ToLocalTime()
            return '[' + $localTime.ToString('MM-dd HH:mm:ss') + ']' + $Matches.Message
        } catch {
        }
    }
    return $Line
}

function Format-RecentLogLine {
    param([string]$Line)

    if ($Line -match '^\[[^\]]+\] Replay worker started\.') {
        return $null
    }
    if ($Line -match '^\[(?<Timestamp>\d{4}-\d{2}-\d{2}T[^\]]+Z)\] Worker cycle failed\. (?<Details>\{.*\})$') {
        try {
            $localTime = [DateTimeOffset]::Parse($Matches.Timestamp).ToLocalTime()
            $details = $Matches.Details | ConvertFrom-Json
            $errorMessage = [string] $details.error
            $isServiceUnavailable = $errorMessage -match '(?i)(?:\bHTTP\s*503\b|\(503\)|\b503\s*Service\s+Unavailable\b)'
            $isConnectionFailure = $errorMessage -match '(?i)(?:fetch failed|unable to connect|connection (?:was )?(?:closed|reset|refused)|ENOTFOUND|ECONN(?:RESET|REFUSED))'
            if ($isServiceUnavailable -or $isConnectionFailure) {
                $failureCount = if ($isServiceUnavailable -and $null -ne $details.consecutiveServiceUnavailableFailures) {
                    [int] $details.consecutiveServiceUnavailableFailures
                } else {
                    [int] $details.consecutiveFailures
                }
                $prefix = '[' + $localTime.ToString('MM-dd HH:mm:ss') + '] Worker ' + $details.workerId + ': '
                if ($isServiceUnavailable -and $failureCount -ge 3) {
                    return $prefix + 'the local server was temporarily unavailable 3 times. Restarting automatically.'
                }
                $retrySeconds = [math]::Max(0, [int] $details.retryDelaySeconds)
                $retryText = if ($retrySeconds -ge 60) {
                    $minutes = [math]::Floor($retrySeconds / 60)
                    $seconds = $retrySeconds % 60
                    if ($seconds -gt 0) { "${minutes} min ${seconds} sec" } else { "${minutes} min" }
                } else {
                    "${retrySeconds} sec"
                }
                if ($isConnectionFailure) {
                    return $prefix + 'cannot reach the local server (connection attempt ' + $failureCount + '). Retrying in ' + $retryText + '.'
                }
                return $prefix + 'the local server is temporarily unavailable (attempt ' + $failureCount + ' of 3). Retrying in ' + $retryText + '.'
            }
        } catch {
        }
    }
    if ($Line -match '^\[(?<Timestamp>\d{4}-\d{2}-\d{2}T[^\]]+Z)\] Worker exiting for automatic restart after repeated HTTP 503 responses\. (?<Details>\{.*\})$') {
        try {
            $localTime = [DateTimeOffset]::Parse($Matches.Timestamp).ToLocalTime()
            $details = $Matches.Details | ConvertFrom-Json
            return '[' + $localTime.ToString('MM-dd HH:mm:ss') + '] Worker ' + $details.workerId + ': automatic restart requested.'
        } catch {
        }
    }
    if ($Line -match '^\[[^\]]+\] Replay worker exited\. (?<Details>\{.*\})$') {
        try {
            $details = $Matches.Details | ConvertFrom-Json
            if ([int] $details.code -eq 75) {
                return $null
            }
        } catch {
        }
    }
    if ($Line -match '^\[(?<Timestamp>\d{4}-\d{2}-\d{2}T[^\]]+Z)\] Analyzing replay\. (?<Details>\{.*\})$') {
        try {
            $localTime = [DateTimeOffset]::Parse($Matches.Timestamp).ToLocalTime()
            $details = $Matches.Details | ConvertFrom-Json
            $durationSeconds = if ($null -ne $details.durationMilliseconds) {
                [math]::Round(([double] $details.durationMilliseconds) / 1000)
            } else {
                '?'
            }
            return '[' + $localTime.ToString('MM-dd HH:mm:ss') + '] Replay worker[' + $details.workerId + '] started. #matchid: ' + $details.matchId + ' #mapname: ' + $details.map + ' #duration: ' + $durationSeconds + ' sec.'
        } catch {
        }
    }
    return Convert-LogLineToLocalTime $Line
}

function Read-RecentLog {
    if (-not (Test-Path -LiteralPath $script:logPath)) {
        return 'The analyzer has not written a log yet.'
    }

    return ((Get-Content -LiteralPath $script:logPath -Tail 120 -ErrorAction SilentlyContinue | ForEach-Object {
        Format-RecentLogLine $_
    }) -join [Environment]::NewLine)
}

function Get-StatisticsReason([string] $Status, [string] $Code, [string] $Message) {
    switch ($Code) {
        'no_final_winner_state' { return 'Replay produced no final winner state.' }
        'replay_ended_without_final_report' { return 'Replay ended before Warzone produced a final report.' }
    }
    if ($Message -and $Message -ne 'No detailed reason was recorded.') { return $Message }
    switch ($Status) {
        'unknown' { return 'The analyzer could not confirm the outcome.' }
        'incomplete' { return 'The replay analysis was incomplete.' }
        default { return 'No detailed reason was recorded.' }
    }
}

function Format-StatisticsMatchTime($Value) {
    if ($null -eq $Value -or [string]::IsNullOrWhiteSpace([string] $Value)) { return 'Unavailable' }
    $culture = [Globalization.CultureInfo]::InvariantCulture
    $parsed = [DateTimeOffset]::MinValue
    if ([DateTimeOffset]::TryParse([string] $Value, $culture, [Globalization.DateTimeStyles]::AssumeUniversal, [ref] $parsed)) {
        return $parsed.ToLocalTime().ToString('yyyy-MM-dd HH:mm:ss', $culture)
    }
    return 'Unavailable'
}

function Get-StatisticsMatchText($Match, $Selected, $OtherResults, [hashtable] $ModNames, [string] $LookupNote) {
    $lines = [Collections.Generic.List[string]]::new()
    if ($Match) {
        $recorded = $Match.replay_analysis.match
        $analysis = $Match.telemetry.engineAnalysis
        $metadata = $Match.metadata.replayMods
        $detail = $analysis.details
        $map = if ($Match.map_name) { $Match.map_name } elseif ($recorded.map) { $recorded.map } else { 'Unavailable' }
        $source = if ($Match.source_label) { $Match.source_label } elseif ($Match.source) { $Match.source } else { 'Unavailable' }
        $version = if ($Match.replay_analysis.format.gameVersion) { $Match.replay_analysis.format.gameVersion } else { 'Unavailable' }
        $duration = 'Unavailable'
        if ($null -ne $Match.duration_ms) {
            $time = [TimeSpan]::FromMilliseconds([double] $Match.duration_ms)
            $duration = '{0:D2}:{1:D2}:{2:D2}' -f [int] [Math]::Floor($time.TotalHours), $time.Minutes, $time.Seconds
        }
        $lines.Add(('Map                 {0}' -f $map))
        $lines.Add(('Source              {0}' -f $source))
        $lines.Add(('Match started       {0}' -f (Format-StatisticsMatchTime $Match.started_at)))
        $lines.Add(('Match ended         {0}' -f (Format-StatisticsMatchTime $Match.ended_at)))
        $lines.Add(('Duration            {0}' -f $duration))
        $lines.Add(('Game version        {0}' -f $version))
        if ($Match.replay_filename) { $lines.Add(('Replay file         {0}' -f $Match.replay_filename)) }
        $modHashes = $recorded.modHashes
        if ($null -eq $modHashes) { $modHashes = $metadata.requiredModHashes }
        if ($null -eq $modHashes) { $lines.Add('Mods                Archive list unavailable') }
        elseif ($modHashes.Count -eq 0) { $lines.Add('Mods                No external mod archives recorded') }
        else {
            $lines.Add('Mods')
            foreach ($hash in @($modHashes)) {
                $modName = if ($ModNames) { $ModNames[[string] $hash] }
                if ($modName) { $lines.Add(('  {0}  ({1})' -f $modName, $hash)) }
                else { $lines.Add(('  {0}' -f $hash)) }
            }
        }
        if ($recorded.isMapMod -eq $true) { $lines.Add('Map mod             Recorded in replay header') }
        $lines.Add('')
    } elseif ($LookupNote) { $lines.Add($LookupNote); $lines.Add('') }

    $lines.Add('Selected processing result')
    $lines.Add(('{0:yyyy-MM-dd HH:mm:ss}  |  {1}  |  {2}' -f $Selected.OccurredAt, $Selected.Status, $Selected.Code))
    $lines.Add([string] $Selected.Reason)

    if ($Match -and $analysis) {
        $lines.Add('')
        $lines.Add('Latest saved analysis')
        $lines.Add(('{0}  |  {1}  |  {2}' -f (Format-StatisticsMatchTime $analysis.analyzedAt), $analysis.status, $analysis.evidence))
        $latestReason = Get-StatisticsReason $analysis.status $analysis.evidence $analysis.error
        if ($analysis.status -ne 'confirmed' -and $latestReason -ne [string] $Selected.Reason) { $lines.Add($latestReason) }
        $core = if ($analysis.analyzerCoreVersion) { $analysis.analyzerCoreVersion } else { $analysis.analyzerVersion }
        if ($core -or $analysis.gameVersion) { $lines.Add(('Analyzer {0}  |  Engine {1}' -f $core, $analysis.gameVersion)) }
        if ($null -ne $analysis.failureAttempts -and [int] $analysis.failureAttempts -gt 0) {
            $terminal = if ($analysis.terminalFailure) { '  |  Automatic retry stopped' } else { '' }
            $lines.Add(('Failed attempts      {0}{1}' -f $analysis.failureAttempts, $terminal))
        }
        if ($detail.engineFailure.summary) { $lines.Add(('Engine diagnostic   {0}' -f $detail.engineFailure.summary)) }
        if ($null -ne $detail.engineFailure.exitCode) { $lines.Add(('Engine exit code    {0}' -f $detail.engineFailure.exitCode)) }
        if ($detail.engineFailure.signal) { $lines.Add(('Engine signal       {0}' -f $detail.engineFailure.signal)) }
        $mapRecovery = if ($detail.engineFailure.mapRecoveryStatus) { $detail.engineFailure.mapRecoveryStatus } else { $detail.mapRecovery.status }
        if ($mapRecovery) { $lines.Add(('Map recovery        {0}' -f $mapRecovery)) }
        $scan = if ($detail.replayFileScan.status) { $detail.replayFileScan.status } else { $detail.fileScan.status }
        if ($scan) { $lines.Add(('Replay scan         {0}' -f $scan)) }
        if ($modHashes.Count -gt 0 -and $metadata.modsVerified -eq $true) { $lines.Add('Exact mod archives  Verified for the saved analysis') }
        $tactical = $analysis.extended.tacticalReplay
        $frameCount = if ($tactical.positionFramesCount) { $tactical.positionFramesCount } else { @($tactical.positionFrames | Where-Object { $_ }).Count }
        if ($frameCount -gt 0) { $lines.Add(('Battlefield frames  {0:N0}' -f $frameCount)) }
        if ($detail.nativeTelemetryCoverage.complete -eq $true) { $lines.Add('Native telemetry    Complete') }
        elseif ($detail.nativeTelemetryCoverage.complete -eq $false) { $lines.Add('Native telemetry    Incomplete; some detailed events may be missing') }
    }
    if ($OtherResults.Count -gt 0) {
        $lines.Add('')
        $lines.Add('Other recorded not-done results for this match')
        foreach ($attempt in $OtherResults) { $lines.Add(('{0:yyyy-MM-dd HH:mm:ss}  |  {1}  |  {2}' -f $attempt.OccurredAt, $attempt.Status, $attempt.Reason)) }
    }
    return $lines -join "`r`n"
}

function Show-StatisticsMatchDialog($Parent, $Selected, $OtherResults) {
    $dataDirectory = $script:dataDirectory
    $localWorkerServerUrl = $script:localWorkerServerUrl
    $modNames = @{}
    try {
        $library = Join-Path (Split-Path -Parent $script:workerPath) 'arc-mw-mod-library.json'
        $libraryEntries = Get-Content -LiteralPath $library -Raw | ConvertFrom-Json
        foreach ($mod in $libraryEntries) {
            if ($mod.hash -and $mod.name) { $modNames[[string] $mod.hash] = (('{0} {1}' -f $mod.name, $mod.version).Trim()) }
        }
    } catch { }
    $dialog = New-Object System.Windows.Forms.Form
    $dialog.Text = 'Match #' + $Selected.MatchId
    $dialog.StartPosition = 'CenterParent'; $dialog.ShowInTaskbar = $false
    $dialog.ClientSize = New-Object System.Drawing.Size(850, 570)
    $dialog.MinimumSize = New-Object System.Drawing.Size(640, 380)
    $dialog.BackColor = $background; $dialog.ForeColor = $textColor
    $body = New-Object System.Windows.Forms.TextBox
    $body.Multiline = $true; $body.ReadOnly = $true; $body.ScrollBars = 'Vertical'
    $body.Location = New-Object System.Drawing.Point(14, 14); $body.Size = New-Object System.Drawing.Size(822, 500)
    $body.Anchor = 'Top, Bottom, Left, Right'; $body.BackColor = $panelColor; $body.ForeColor = $textColor
    $body.Text = Get-StatisticsMatchText $null $Selected $OtherResults $ModNames 'Loading match information...'
    $dialog.Controls.Add($body)
    $copy = New-Object System.Windows.Forms.Button
    $copy.Text = 'Copy details'; $copy.Location = New-Object System.Drawing.Point(14, 526); $copy.Size = New-Object System.Drawing.Size(105, 32); $copy.Anchor = 'Bottom, Left'
    $copy.FlatStyle = 'Flat'; $copy.BackColor = $panelColor; $copy.ForeColor = $textColor
    $copy.Add_Click({
        try { [System.Windows.Forms.Clipboard]::SetText($dialog.Text + "`r`n`r`n" + $body.Text); $copy.Text = 'Copied' }
        catch { [void] [System.Windows.Forms.MessageBox]::Show($dialog, 'Could not copy the report. Try again or select its text to copy.', 'Copy details') }
    }.GetNewClosure())
    $dialog.Controls.Add($copy)
    $close = New-Object System.Windows.Forms.Button
    $close.Text = 'Close'; $close.Location = New-Object System.Drawing.Point(736, 526); $close.Size = New-Object System.Drawing.Size(100, 32); $close.Anchor = 'Bottom, Right'
    $close.DialogResult = 'OK'; $close.FlatStyle = 'Flat'; $close.BackColor = $panelColor; $close.ForeColor = $textColor
    $dialog.Controls.Add($close); $dialog.CancelButton = $close

    $handler = New-Object System.Net.Http.HttpClientHandler
    $handler.AllowAutoRedirect = $false
    $client = [System.Net.Http.HttpClient]::new($handler)
    $client.Timeout = [TimeSpan]::FromSeconds(60)
    $client.MaxResponseContentBufferSize = 32MB
    $timer = New-Object System.Windows.Forms.Timer
    $timer.Interval = 120
    $lookup = @{ Task = $null }
    $dialog.Add_Shown({
        try {
            $configPath = Join-Path $dataDirectory 'worker.json'
            $base = $localWorkerServerUrl
            if (Test-Path -LiteralPath $configPath) { $base = Normalize-WorkerServerUrl ((Get-Content -LiteralPath $configPath -Raw | ConvertFrom-Json).baseUrl) }
            $uri = [uri] $base
            if (($uri.Scheme -ne 'https' -and -not $uri.IsLoopback) -or $base -notmatch '/worker$' -or $uri.UserInfo) {
                throw 'No compatible match endpoint is configured.'
            }
            $endpoint = ($base -replace '/worker$', '/matches/') + [string] $Selected.MatchId + '?summary=1'
            $lookup.Task = $client.GetStringAsync($endpoint)
            $timer.Start()
        } catch {
            $body.Text = Get-StatisticsMatchText $null $Selected $OtherResults $ModNames 'Match lookup is unavailable. The recorded processing result is shown below.'
        }
    }.GetNewClosure())
    $timer.Add_Tick({
        if (-not $lookup.Task.IsCompleted) { return }
        $timer.Stop()
        try {
            $match = ($lookup.Task.GetAwaiter().GetResult() | ConvertFrom-Json).match
            if ($null -eq $match -or [long] $match.id -ne [long] $Selected.MatchId) { throw 'Match lookup returned a different record.' }
            $body.Text = Get-StatisticsMatchText $match $Selected $OtherResults $ModNames ''
        } catch {
            $body.Text = Get-StatisticsMatchText $null $Selected $OtherResults $ModNames 'Match lookup failed or timed out. The recorded processing result is shown below.'
        }
    }.GetNewClosure())
    try { [void] $dialog.ShowDialog($Parent) } finally { $timer.Dispose(); $client.Dispose(); $dialog.Dispose() }
}

function Show-StatisticsDialog([System.Windows.Forms.Form] $Owner) {
    $daily = @{}
    $rows = @()
    $statisticsSourceLabel = 'History: log fallback'
    $statisticsErrorGroups = @()
    $statisticsNotDoneDetails = @()
    $statisticsRecoveredDetails = @()
    $statisticsIncompleteDetails = @()
    if (Test-Path -LiteralPath $script:statisticsStorePath) {
        try {
            $statisticsJson = & $script:nodePath --no-warnings $script:statisticsStorePath `
                ('--data-dir=' + $script:dataDirectory) '--days=9999' 2>&1
            if ($LASTEXITCODE -ne 0) {
                throw (($statisticsJson | Out-String).Trim())
            }
            $statisticsPayload = (($statisticsJson | Out-String).Trim() | ConvertFrom-Json)
            $statisticsErrorGroups = @($statisticsPayload.errorGroups)
            $statisticsNotDoneDetails = @($statisticsPayload.notDoneDetails | ForEach-Object {
                $occurredAt = [DateTimeOffset]::Parse([string] $_.occurredAt).ToLocalTime()
                [pscustomobject]@{
                    OccurredAt = $occurredAt
                    MatchId = if ($null -eq $_.matchId) { $null } else { [int] $_.matchId }
                    Status = [string] $_.status
                    Category = [string] $_.category
                    Code = [string] $_.code
                    Reason = Get-StatisticsReason $_.status $_.code $_.reason
                }
            })
            $statisticsRecoveredDetails = @($statisticsPayload.recoveredDetails | ForEach-Object {
                $occurredAt = [DateTimeOffset]::Parse([string] $_.occurredAt).ToLocalTime()
                [pscustomobject]@{
                    OccurredAt = $occurredAt
                    MatchId = if ($null -eq $_.matchId) { $null } else { [int] $_.matchId }
                    Status = [string] $_.status
                    Category = [string] $_.category
                    Code = [string] $_.code
                    Reason = [string] $_.reason
                }
            })
            $statisticsIncompleteDetails = @($statisticsPayload.incompleteDetails | ForEach-Object {
                $occurredAt = [DateTimeOffset]::Parse([string] $_.occurredAt).ToLocalTime()
                [pscustomobject]@{
                    OccurredAt = $occurredAt
                    MatchId = if ($null -eq $_.matchId) { $null } else { [int] $_.matchId }
                    Status = [string] $_.status
                    Category = [string] $_.category
                    Code = [string] $_.code
                    Reason = [string] $_.reason
                }
            })
            $rows = @($statisticsPayload.rows | ForEach-Object {
                [pscustomobject]@{
                    Date = [datetime]::ParseExact([string] $_.Date, 'yyyy-MM-dd', [Globalization.CultureInfo]::InvariantCulture)
                    Done = [int] $_.Done
                    Recovered = [int] $_.Recovered
                    NotDone = [int] $_.NotDone
                    Incomplete = [int] $_.Incomplete
                    Retry = [int] $_.Retry
                    WorkerError = [int] $_.WorkerError
                }
            })
            $statisticsSourceLabel = 'History: persistent SQLite'
        } catch {
            $rows = @()
        }
    }
    if ($rows.Count -eq 0) {
        $statisticsNotDoneDetails = [System.Collections.Generic.List[object]]::new()
        $statisticsIncompleteDetails = [System.Collections.Generic.List[object]]::new()
        $logDirectory = Split-Path -Parent $script:logPath
        $statisticsLogPaths = @(
            Get-ChildItem -LiteralPath $logDirectory -File -ErrorAction SilentlyContinue |
                Where-Object { $_.Name -match '^worker\.log(?:\.\d+)?$' } |
                Sort-Object @{ Expression = {
                    if ($_.Name -eq 'worker.log') { 0 } else { [int] ($_.Name -replace '^worker\.log\.', '') }
                }; Descending = $true } |
                Select-Object -ExpandProperty FullName
        )
        $seenStatisticsLines = [Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
        foreach ($statisticsLogPath in $statisticsLogPaths) {
            foreach ($line in [IO.File]::ReadLines($statisticsLogPath)) {
                if (-not $seenStatisticsLines.Add($line)) {
                    continue
                }
                if ($line -notmatch '^\[(?<Timestamp>[^\]]+)\]\s*(?<Message>.*)$') {
                    continue
                }

                $timestamp = [string] $Matches.Timestamp
                $eventType = $null
                $message = [string] $Matches.Message
                if ($message -match '^(?:Result|Saved result) accepted\. (?<Details>\{.*\})$') {
                    try {
                        $details = $Matches.Details | ConvertFrom-Json
                        $eventType = if ([string] $details.status -eq 'confirmed') { 'Done' } elseif ([string] $details.status -eq 'incomplete') { 'Incomplete' } else { 'NotDone' }
                    } catch {
                        continue
                    }
                } elseif ($message -match '^(?:Result upload deferred|Pending result still retrying)\.') {
                    $eventType = 'Retry'
                } elseif ($message -match '^Worker cycle failed\.') {
                    $eventType = 'WorkerError'
                } else {
                    continue
                }

                try {
                    $occurredAt = if ($timestamp -match '^\d{4}-\d{2}-\d{2}T') {
                        ([DateTimeOffset]::Parse($timestamp)).ToLocalTime()
                    } else {
                        [datetime]::ParseExact(
                            ((Get-Date).Year.ToString() + '-' + $timestamp),
                            'yyyy-MM-dd HH:mm:ss',
                            [Globalization.CultureInfo]::InvariantCulture
                        )
                    }
                } catch {
                    continue
                }

                $localDate = $occurredAt.Date
                $key = $localDate.ToString('yyyy-MM-dd')
                if (-not $daily.ContainsKey($key)) {
                    $daily[$key] = [ordered]@{
                        Date = $localDate
                        Done = 0
                        Recovered = 0
                        NotDone = 0
                        Incomplete = 0
                        Retry = 0
                        WorkerError = 0
                    }
                }
                $daily[$key][$eventType]++
                if ($eventType -in @('NotDone','Incomplete')) {
                    $list = $statisticsNotDoneDetails
                    if ($eventType -eq 'Incomplete') { $list = $statisticsIncompleteDetails }
                    $list.Add([pscustomobject]@{
                        OccurredAt = $occurredAt
                        MatchId = $details.matchId
                        Status = [string] $details.status
                        Category = if ($eventType -eq 'Incomplete') { 'Incomplete replay' } else { 'Replay result' }
                        Code = if ($details.evidence) { [string] $details.evidence } else { [string] $details.status }
                        Reason = Get-StatisticsReason $details.status $details.evidence $details.error
                    })
                }
            }
        }

        $rows = @(
            $daily.Values |
                ForEach-Object { [pscustomobject] $_ } |
                Sort-Object Date |
                Select-Object -Last 30
        )
    }
    $statisticsForm = New-Object System.Windows.Forms.Form
    $statisticsForm.Text = 'Analyzer statistics'
    $statisticsForm.StartPosition = 'CenterParent'
    $statisticsForm.ClientSize = New-Object System.Drawing.Size(920, 670)
    $statisticsForm.MinimumSize = New-Object System.Drawing.Size(900, 560)
    $statisticsForm.BackColor = $background
    $statisticsForm.ForeColor = $textColor
    $statisticsForm.ShowInTaskbar = $false

    $heading = New-Object System.Windows.Forms.Label
    $heading.Text = 'Replay processing by date'
    $heading.Font = New-Object System.Drawing.Font('Segoe UI Semibold', 17)
    $heading.ForeColor = $textColor
    $heading.AutoSize = $true
    $heading.Location = New-Object System.Drawing.Point(20, 16)
    $statisticsForm.Controls.Add($heading)

    $rangeInput = New-Object System.Windows.Forms.ComboBox
    $rangeInput.DropDownStyle = 'DropDownList'
    $rangeInput.Location = New-Object System.Drawing.Point(300, 18)
    $rangeInput.Size = New-Object System.Drawing.Size(120, 28)
    @('Last 7 days', 'Last 30 days', 'All history', 'Custom') | ForEach-Object { [void] $rangeInput.Items.Add($_) }
    $rangeInput.SelectedItem = 'Last 30 days'
    $statisticsForm.Controls.Add($rangeInput)

    $startPicker = New-Object System.Windows.Forms.DateTimePicker
    $startPicker.Format = 'Short'
    $startPicker.Location = New-Object System.Drawing.Point(430, 18)
    $startPicker.Size = New-Object System.Drawing.Size(110, 28)
    $endPicker = New-Object System.Windows.Forms.DateTimePicker
    $endPicker.Format = 'Short'
    $endPicker.Location = New-Object System.Drawing.Point(548, 18)
    $endPicker.Size = New-Object System.Drawing.Size(110, 28)
    if ($rows.Count -gt 0) {
        $endPicker.Value = [datetime] ($rows | Sort-Object Date | Select-Object -Last 1).Date
        $startPicker.Value = $endPicker.Value.AddDays(-29)
    }
    $statisticsForm.Controls.Add($startPicker)
    $statisticsForm.Controls.Add($endPicker)

    $previousButton = New-Object System.Windows.Forms.Button
    $previousButton.Text = '<'
    $previousButton.Location = New-Object System.Drawing.Point(666, 17)
    $previousButton.Size = New-Object System.Drawing.Size(38, 29)
    $nextButton = New-Object System.Windows.Forms.Button
    $nextButton.Text = '>'
    $nextButton.Location = New-Object System.Drawing.Point(710, 17)
    $nextButton.Size = New-Object System.Drawing.Size(38, 29)
    foreach ($button in @($previousButton, $nextButton)) { $button.FlatStyle = 'Flat'; $button.BackColor = $panelColor; $button.ForeColor = $textColor; $statisticsForm.Controls.Add($button) }

    $doneCheck = New-Object System.Windows.Forms.CheckBox
    $doneCheck.Text = 'Done'; $doneCheck.Checked = $true; $doneCheck.Location = New-Object System.Drawing.Point(22, 72); $doneCheck.AutoSize = $true
    $notDoneCheck = New-Object System.Windows.Forms.CheckBox
    $notDoneCheck.Text = 'Not done'; $notDoneCheck.Checked = $true; $notDoneCheck.Location = New-Object System.Drawing.Point(105, 72); $notDoneCheck.AutoSize = $true
    $incompleteCheck = New-Object System.Windows.Forms.CheckBox
    $incompleteCheck.Text = 'Incomplete'; $incompleteCheck.Checked = $true; $incompleteCheck.Location = New-Object System.Drawing.Point(455, 72); $incompleteCheck.AutoSize = $true
    $retryCheck = New-Object System.Windows.Forms.CheckBox
    $retryCheck.Text = 'Retries'; $retryCheck.Checked = $true; $retryCheck.Location = New-Object System.Drawing.Point(210, 72); $retryCheck.AutoSize = $true
    $workerErrorCheck = New-Object System.Windows.Forms.CheckBox
    $workerErrorCheck.Text = 'Worker errors'; $workerErrorCheck.Checked = $true; $workerErrorCheck.Location = New-Object System.Drawing.Point(300, 72); $workerErrorCheck.AutoSize = $true
    foreach ($check in @($doneCheck, $notDoneCheck, $incompleteCheck, $retryCheck, $workerErrorCheck)) { $statisticsForm.Controls.Add($check) }

    $summary = New-Object System.Windows.Forms.Label
    $summary.AutoSize = $false
    $summary.Location = New-Object System.Drawing.Point(22, 108)
    $summary.Size = New-Object System.Drawing.Size(870, 60)
    $summary.Anchor = 'Top, Left, Right'
    $summary.ForeColor = $muted
    if ($rows.Count -gt 0) {
        $doneTotal = [int](($rows | Measure-Object Done -Sum).Sum)
        $notDoneTotal = [int](($rows | Measure-Object NotDone -Sum).Sum)
        $retryTotal = [int](($rows | Measure-Object Retry -Sum).Sum)
        $workerErrorTotal = [int](($rows | Measure-Object WorkerError -Sum).Sum)
        $summary.Text = "Recovered = verified host outcome. |  $statisticsSourceLabel`r`n" + ('Latest {0} active day(s)  |  Done: {1}  |  Not done: {2}  |  Retries: {3}  |  Worker errors: {4}' -f `
            $rows.Count, $doneTotal, $notDoneTotal, $retryTotal, $workerErrorTotal
        )
    } else {
        $summary.Text = 'No replay result activity was found in the persistent store or worker logs.'
    }
    if ($null -ne $script:collectorStatus) {
        $collectorText = if ([bool] $script:collectorStatus.healthy) {
            'Collector: healthy'
        } elseif ([bool] $script:collectorStatus.stale) {
            'Collector: delayed'
        } else {
            'Collector: ' + [string] $script:collectorStatus.status
        }
        if (-not [string]::IsNullOrWhiteSpace([string] $script:collectorStatus.lastSuccessAt)) {
            try {
                $collectorText += '  |  Last success: ' + ([DateTimeOffset]::Parse([string] $script:collectorStatus.lastSuccessAt)).ToLocalTime().ToString('yyyy-MM-dd HH:mm:ss')
            } catch {
            }
        }
        $summary.Text += "`r`n" + $collectorText
    }
    $statisticsForm.Controls.Add($summary)

    $chart = New-Object System.Windows.Forms.DataVisualization.Charting.Chart
    $chart.Location = New-Object System.Drawing.Point(20, 170)
    $chart.Size = New-Object System.Drawing.Size(880, 258)
    $chart.Anchor = 'Top, Left, Right'
    $chart.BackColor = $panelColor
    $chartArea = New-Object System.Windows.Forms.DataVisualization.Charting.ChartArea
    $chartArea.BackColor = $panelColor
    $chartArea.AxisX.Title = 'Date'
    $chartArea.AxisY.Title = 'Replay results'
    $chartArea.AxisX.LabelStyle.ForeColor = $textColor
    $chartArea.AxisY.LabelStyle.ForeColor = $textColor
    $chartArea.AxisX.TitleForeColor = $muted
    $chartArea.AxisY.TitleForeColor = $muted
    $chartArea.AxisX.MajorGrid.Enabled = $false
    $chartArea.AxisY.MajorGrid.LineColor = $panelBorder
    $chartArea.AxisX.Interval = 1
    $chartArea.AxisX.LabelStyle.Angle = -45
    [void] $chart.ChartAreas.Add($chartArea)

    $doneSeries = $chart.Series.Add('Done')
    $doneSeries.ChartType = 'Column'
    $doneSeries.Color = $success
    $notDoneSeries = $chart.Series.Add('Not done')
    $notDoneSeries.ChartType = 'Column'
    $notDoneSeries.Color = $danger
    $incompleteSeries = $chart.Series.Add('Incomplete')
    $incompleteSeries.ChartType = 'Column'
    $incompleteSeries.Color = [Drawing.Color]::CornflowerBlue
    $recoveredSeries = $chart.Series.Add('Recovered')
    $recoveredSeries.ChartType = 'Column'
    $recoveredSeries.Color = [Drawing.Color]::MediumTurquoise
    $retrySeries = $chart.Series.Add('Retries')
    $retrySeries.ChartType = 'Line'
    $retrySeries.BorderWidth = 2
    $retrySeries.Color = $warning
    $workerErrorSeries = $chart.Series.Add('Worker errors')
    $workerErrorSeries.ChartType = 'Line'
    $workerErrorSeries.BorderWidth = 2
    $workerErrorSeries.Color = $primary
    $seriesByColumn = [ordered]@{ Done = $doneSeries; NotDone = $notDoneSeries; Incomplete = $incompleteSeries; Recovered = $recoveredSeries; Retry = $retrySeries; WorkerError = $workerErrorSeries }
    $chartTips = New-Object System.Windows.Forms.ToolTip
    $hover = @{ Point = $null }
    $hitPoint = {
        param([int] $X, [int] $Y)
        $hits = $chart.HitTest($X, $Y, $true, [System.Windows.Forms.DataVisualization.Charting.ChartElementType[]] @('DataPoint'))
        foreach ($hit in $hits) {
            if ($hit.Series -and $hit.Series.Enabled -and $hit.PointIndex -ge 0 -and $hit.PointIndex -lt $hit.Series.Points.Count) {
                return $hit.Series.Points[$hit.PointIndex]
            }
        }
    }.GetNewClosure()
    $chart.Add_MouseMove({
        param($sender, $eventArgs)
        $point = & $hitPoint $eventArgs.X $eventArgs.Y
        if ([object]::ReferenceEquals($hover.Point, $point)) { return }
        $chartTips.Hide($chart)
        $hover.Point = $point
        $isReport = $point -and $point.Tag.Category -in @('Not done','Recovered','Incomplete')
        $chart.Cursor = if ($isReport) { [System.Windows.Forms.Cursors]::Hand } else { [System.Windows.Forms.Cursors]::Default }
        if (-not $point) { return }
        $text = "{0}: {1:N0}`r`n{2:yyyy-MM-dd}" -f $point.Tag.Category, $point.Tag['Count'], $point.Tag.Date
        if ($isReport) { $text += "`r`nClick for daily report" }
        $size = [System.Windows.Forms.TextRenderer]::MeasureText($text, [System.Drawing.SystemFonts]::MessageBoxFont)
        $x = [Math]::Max(0, [Math]::Min($eventArgs.X + 12, $chart.ClientSize.Width - $size.Width - 16))
        $y = if ($eventArgs.Y + $size.Height + 28 -lt $chart.ClientSize.Height) { $eventArgs.Y + 16 } else {
            [Math]::Max(0, $eventArgs.Y - $size.Height - 12)
        }
        $chartTips.Show($text, $chart, [int] $x, [int] $y, 6000)
    }.GetNewClosure())
    $chart.Add_MouseLeave({ $chartTips.Hide($chart); $hover.Point = $null; $chart.Cursor = [System.Windows.Forms.Cursors]::Default }.GetNewClosure())
    $legend = New-Object System.Windows.Forms.DataVisualization.Charting.Legend
    $legend.Docking = 'Top'
    $legend.BackColor = $panelColor
    $legend.ForeColor = $textColor
    [void] $chart.Legends.Add($legend)
    $statisticsForm.Controls.Add($chart)

    $grid = New-Object System.Windows.Forms.DataGridView
    $grid.Location = New-Object System.Drawing.Point(20, 440)
    $grid.Size = New-Object System.Drawing.Size(880, 170)
    $grid.Anchor = 'Top, Bottom, Left, Right'
    $grid.ReadOnly = $true
    $grid.AllowUserToAddRows = $false
    $grid.AllowUserToDeleteRows = $false
    $grid.AllowUserToResizeRows = $false
    $grid.RowHeadersVisible = $false
    $grid.AutoSizeColumnsMode = 'Fill'
    $grid.BackgroundColor = [System.Drawing.Color]::FromArgb(8, 14, 22)
    $grid.BorderStyle = 'FixedSingle'
    $grid.EnableHeadersVisualStyles = $false
    $grid.ColumnHeadersDefaultCellStyle.BackColor = $panelColor
    $grid.ColumnHeadersDefaultCellStyle.ForeColor = $textColor
    $grid.DefaultCellStyle.BackColor = [System.Drawing.Color]::FromArgb(8, 14, 22)
    $grid.DefaultCellStyle.ForeColor = $textColor
    $grid.DefaultCellStyle.SelectionBackColor = [System.Drawing.Color]::FromArgb(25, 70, 95)
    [void] $grid.Columns.Add('Date', 'Date')
    [void] $grid.Columns.Add('Done', 'Done')
    [void] $grid.Columns.Add('NotDone', 'Not done')
    [void] $grid.Columns.Add('Incomplete', 'Incomplete')
    [void] $grid.Columns.Add('Recovered', 'Recovered')
    [void] $grid.Columns.Add('Retries', 'Retries')
    [void] $grid.Columns.Add('WorkerErrors', 'Worker errors')
    $statisticsForm.Controls.Add($grid)

    $script:statisticsFilteredRows = @()
    $refreshView = {
        $from = $startPicker.Value.Date
        $to = $endPicker.Value.Date
        if ($from -gt $to) { $temporary = $from; $from = $to; $to = $temporary }
        $script:statisticsFilteredRows = @($rows | Where-Object { $_.Date.Date -ge $from -and $_.Date.Date -le $to } | Sort-Object Date)
        $doneSeries.Enabled = $doneCheck.Checked
        $notDoneSeries.Enabled = $notDoneCheck.Checked
        $incompleteSeries.Enabled = $incompleteCheck.Checked
        $retrySeries.Enabled = $retryCheck.Checked
        $workerErrorSeries.Enabled = $workerErrorCheck.Checked
        $chartTips.Hide($chart)
        $hover.Point = $null
        $chart.Cursor = [System.Windows.Forms.Cursors]::Default
        foreach ($series in $seriesByColumn.Values) { $series.Points.Clear() }
        $grid.Rows.Clear()
        foreach ($row in $script:statisticsFilteredRows) {
            $label = ([datetime] $row.Date).ToString('MM-dd')
            foreach ($column in $seriesByColumn.Keys) {
                $series = $seriesByColumn[$column]
                $count = [int] $row.$column
                $index = $series.Points.AddXY($label, $count)
                $series.Points[$index].Tag = @{ Date = [datetime] $row.Date; Category = $series.Name; Count = $count }
            }
        }
        foreach ($row in @($script:statisticsFilteredRows | Sort-Object Date -Descending)) {
            $index = $grid.Rows.Add(([datetime] $row.Date).ToString('yyyy-MM-dd'), [int] $row.Done, [int] $row.NotDone, [int] $row.Incomplete, [int] $row.Recovered, [int] $row.Retry, [int] $row.WorkerError)
            $grid.Rows[$index].Tag = [datetime] $row.Date
        }
        $doneTotal = [int](($script:statisticsFilteredRows | Measure-Object Done -Sum).Sum)
        $notDoneTotal = [int](($script:statisticsFilteredRows | Measure-Object NotDone -Sum).Sum)
        $retryTotal = [int](($script:statisticsFilteredRows | Measure-Object Retry -Sum).Sum)
        $workerErrorTotal = [int](($script:statisticsFilteredRows | Measure-Object WorkerError -Sum).Sum)
        $incompleteTotal = [int](($script:statisticsFilteredRows | Measure-Object Incomplete -Sum).Sum)
        $summary.Text = "Recovered = verified host outcome. | $statisticsSourceLabel`r`n" + `
            ('{0:yyyy-MM-dd} to {1:yyyy-MM-dd} | Done {3} | Not done {4} | Incomplete {8} | Recovered {7} | Retries: {5} | Worker errors: {6}' -f $from, $to, $script:statisticsFilteredRows.Count, $doneTotal, $notDoneTotal, $retryTotal, $workerErrorTotal, [int](($script:statisticsFilteredRows | Measure-Object Recovered -Sum).Sum), $incompleteTotal)
    }.GetNewClosure()

    $setRange = {
        switch ([string] $rangeInput.SelectedItem) {
            'Last 7 days' { $endPicker.Value = if ($rows.Count) { [datetime] ($rows | Sort-Object Date | Select-Object -Last 1).Date } else { Get-Date }; $startPicker.Value = $endPicker.Value.AddDays(-6) }
            'Last 30 days' { $endPicker.Value = if ($rows.Count) { [datetime] ($rows | Sort-Object Date | Select-Object -Last 1).Date } else { Get-Date }; $startPicker.Value = $endPicker.Value.AddDays(-29) }
            'All history' { if ($rows.Count) { $startPicker.Value = [datetime] ($rows | Sort-Object Date | Select-Object -First 1).Date; $endPicker.Value = [datetime] ($rows | Sort-Object Date | Select-Object -Last 1).Date } }
        }
        & $refreshView
    }.GetNewClosure()
    $rangeInput.Add_SelectedIndexChanged($setRange)
    $startPicker.Add_ValueChanged({ if ($rangeInput.SelectedItem -ne 'Custom') { $rangeInput.SelectedItem = 'Custom' }; & $refreshView }.GetNewClosure())
    $endPicker.Add_ValueChanged({ if ($rangeInput.SelectedItem -ne 'Custom') { $rangeInput.SelectedItem = 'Custom' }; & $refreshView }.GetNewClosure())
    foreach ($check in @($doneCheck, $notDoneCheck, $incompleteCheck, $retryCheck, $workerErrorCheck)) { $check.Add_CheckedChanged($refreshView) }
    $previousButton.Add_Click({ $days = [math]::Max(1, ($endPicker.Value.Date - $startPicker.Value.Date).Days + 1); $startPicker.Value = $startPicker.Value.AddDays(-$days); $endPicker.Value = $endPicker.Value.AddDays(-$days) }.GetNewClosure())
    $nextButton.Add_Click({ $days = [math]::Max(1, ($endPicker.Value.Date - $startPicker.Value.Date).Days + 1); $startPicker.Value = $startPicker.Value.AddDays($days); $endPicker.Value = $endPicker.Value.AddDays($days) }.GetNewClosure())

    $exportButton = New-Object System.Windows.Forms.Button
    $exportButton.Text = 'Export CSV'
    $exportButton.Location = New-Object System.Drawing.Point(20, 625)
    $exportButton.Size = New-Object System.Drawing.Size(110, 32)
    $exportButton.Anchor = 'Bottom, Left'
    $exportButton.FlatStyle = 'Flat'; $exportButton.BackColor = $panelColor; $exportButton.ForeColor = $textColor
    $exportButton.Add_Click({
        $saveDialog = New-Object System.Windows.Forms.SaveFileDialog
        $saveDialog.Filter = 'CSV files (*.csv)|*.csv'
        $saveDialog.FileName = 'analyzer-statistics-' + (Get-Date -Format 'yyyyMMdd') + '.csv'
        if ($saveDialog.ShowDialog($statisticsForm) -eq 'OK') { $script:statisticsFilteredRows | Select-Object @{N='Date';E={$_.Date.ToString('yyyy-MM-dd')}},Done,NotDone,Incomplete,Recovered,Retry,WorkerError | Export-Csv -LiteralPath $saveDialog.FileName -NoTypeInformation -Encoding UTF8 }
        $saveDialog.Dispose()
    }.GetNewClosure())
    $statisticsForm.Controls.Add($exportButton)

    $refreshButton = New-Object System.Windows.Forms.Button
    $refreshButton.Text = 'Reload'
    $refreshButton.Location = New-Object System.Drawing.Point(140, 625)
    $refreshButton.Size = New-Object System.Drawing.Size(90, 32)
    $refreshButton.Anchor = 'Bottom, Left'
    $refreshButton.FlatStyle = 'Flat'; $refreshButton.BackColor = $panelColor; $refreshButton.ForeColor = $textColor
    $refreshButton.Add_Click({ $statisticsForm.Tag = 'reload'; $statisticsForm.Close() }.GetNewClosure())
    $statisticsForm.Controls.Add($refreshButton)

    $errorGroupsButton = New-Object System.Windows.Forms.Button
    $errorGroupsButton.Text = 'Error groups'
    $errorGroupsButton.Location = New-Object System.Drawing.Point(240, 625)
    $errorGroupsButton.Size = New-Object System.Drawing.Size(110, 32)
    $errorGroupsButton.Anchor = 'Bottom, Left'
    $errorGroupsButton.FlatStyle = 'Flat'; $errorGroupsButton.BackColor = $panelColor; $errorGroupsButton.ForeColor = $textColor
    $errorGroupsButton.Add_Click({
        $errorForm = New-Object System.Windows.Forms.Form
        $errorForm.Text = 'Analyzer error groups'
        $errorForm.StartPosition = 'CenterParent'
        $errorForm.ClientSize = New-Object System.Drawing.Size(900, 470)
        $errorForm.BackColor = $background; $errorForm.ForeColor = $textColor; $errorForm.ShowInTaskbar = $false
        $errorGrid = New-Object System.Windows.Forms.DataGridView
        $errorGrid.Location = New-Object System.Drawing.Point(14, 14); $errorGrid.Size = New-Object System.Drawing.Size(872, 400); $errorGrid.Anchor = 'Top, Bottom, Left, Right'
        $errorGrid.ReadOnly = $true; $errorGrid.AllowUserToAddRows = $false; $errorGrid.AllowUserToDeleteRows = $false; $errorGrid.RowHeadersVisible = $false
        $errorGrid.BackgroundColor = $background; $errorGrid.GridColor = $panelBorder; $errorGrid.EnableHeadersVisualStyles = $false
        $errorGrid.ColumnHeadersDefaultCellStyle.BackColor = $panelColor; $errorGrid.ColumnHeadersDefaultCellStyle.ForeColor = $textColor
        $errorGrid.DefaultCellStyle.BackColor = $background; $errorGrid.DefaultCellStyle.ForeColor = $textColor
        [void] $errorGrid.Columns.Add('category', 'Category'); [void] $errorGrid.Columns.Add('code', 'Stable code'); [void] $errorGrid.Columns.Add('count', 'Count'); [void] $errorGrid.Columns.Add('latest', 'Latest raw error')
        $errorGrid.Columns['category'].Width = 130; $errorGrid.Columns['code'].Width = 180; $errorGrid.Columns['count'].Width = 65; $errorGrid.Columns['latest'].AutoSizeMode = 'Fill'
        foreach ($group in $statisticsErrorGroups) { [void] $errorGrid.Rows.Add($group.Category, $group.Code, $group.Count, $group.LatestError) }
        $errorForm.Controls.Add($errorGrid)
        $errorClose = New-Object System.Windows.Forms.Button
        $errorClose.Text = 'Close'; $errorClose.Location = New-Object System.Drawing.Point(786, 425); $errorClose.Size = New-Object System.Drawing.Size(100, 32); $errorClose.Anchor = 'Bottom, Right'; $errorClose.DialogResult = 'OK'; $errorClose.FlatStyle = 'Flat'; $errorClose.BackColor = $panelColor; $errorClose.ForeColor = $textColor
        $errorForm.Controls.Add($errorClose); $errorForm.CancelButton = $errorClose; $errorForm.AcceptButton = $errorClose
        [void] $errorForm.ShowDialog($statisticsForm); $errorForm.Dispose()
    }.GetNewClosure())
    $statisticsForm.Controls.Add($errorGroupsButton)

    $notDoneDetailsButton = New-Object System.Windows.Forms.Button
    $notDoneDetailsButton.Text = 'Not done details'
    $notDoneDetailsButton.Location = New-Object System.Drawing.Point(360, 625)
    $notDoneDetailsButton.Size = New-Object System.Drawing.Size(130, 32)
    $notDoneDetailsButton.Anchor = 'Bottom, Left'
    $notDoneDetailsButton.FlatStyle = 'Flat'; $notDoneDetailsButton.BackColor = $panelColor; $notDoneDetailsButton.ForeColor = $textColor
    $showNotDoneReport = {
        param([datetime] $from, [datetime] $to, [string] $label = 'Not done')
        if ($from -gt $to) { $temporary = $from; $from = $to; $to = $temporary }
        $allResults = $statisticsNotDoneDetails
        if ($label -eq 'Recovered') { $allResults = $statisticsRecoveredDetails }
        elseif ($label -eq 'Incomplete') { $allResults = $statisticsIncompleteDetails }
        $details = @($allResults | Where-Object {
            $_.OccurredAt.Date -ge $from -and $_.OccurredAt.Date -le $to
        } | Sort-Object OccurredAt -Descending)

        $detailsForm = New-Object System.Windows.Forms.Form
        $period = if ($from -eq $to) { $from.ToString('yyyy-MM-dd') } else { '{0:yyyy-MM-dd} to {1:yyyy-MM-dd}' -f $from, $to }
        $detailsForm.Text = $label + ' report - ' + $period
        $detailsForm.StartPosition = 'CenterParent'
        $detailsForm.ClientSize = New-Object System.Drawing.Size(1120, 560)
        $detailsForm.MinimumSize = New-Object System.Drawing.Size(820, 430)
        $detailsForm.BackColor = $background; $detailsForm.ForeColor = $textColor; $detailsForm.ShowInTaskbar = $false

        $reasonLines = @($details | Group-Object -Property Status,Reason | Sort-Object Count -Descending | ForEach-Object {
            '{0:N0}  [{1}] {2}' -f $_.Count, $_.Group[0].Status, $_.Group[0].Reason
        })
        if ($reasonLines.Count -eq 0) { $reasonLines = @("No $label results in this period.") }
        $reportHead = "$period | $($details.Count) $label results by processing date" + "`r`n" + ($reasonLines -join "`r`n")
        $detailsSummary = New-Object System.Windows.Forms.TextBox
        $detailsSummary.Multiline = $true; $detailsSummary.ReadOnly = $true; $detailsSummary.ScrollBars = 'Vertical'
        $detailsSummary.BackColor = $panelColor; $detailsSummary.ForeColor = $textColor; $detailsSummary.Text = $reportHead
        $detailsSummary.Location = New-Object System.Drawing.Point(14, 14); $detailsSummary.Size = New-Object System.Drawing.Size(1092, 92); $detailsSummary.Anchor = 'Top, Left, Right'
        $detailsForm.Controls.Add($detailsSummary)

        $detailsGrid = New-Object System.Windows.Forms.DataGridView
        $detailsGrid.Location = New-Object System.Drawing.Point(14, 116); $detailsGrid.Size = New-Object System.Drawing.Size(1092, 386); $detailsGrid.Anchor = 'Top, Bottom, Left, Right'
        $detailsGrid.ReadOnly = $true; $detailsGrid.AllowUserToAddRows = $false; $detailsGrid.AllowUserToDeleteRows = $false; $detailsGrid.RowHeadersVisible = $false
        $detailsGrid.BackgroundColor = $background; $detailsGrid.GridColor = $panelBorder; $detailsGrid.EnableHeadersVisualStyles = $false
        $detailsGrid.ColumnHeadersDefaultCellStyle.BackColor = $panelColor; $detailsGrid.ColumnHeadersDefaultCellStyle.ForeColor = $textColor
        $detailsGrid.DefaultCellStyle.BackColor = $background; $detailsGrid.DefaultCellStyle.ForeColor = $textColor
        [void] $detailsGrid.Columns.Add('date', 'Date / time')
        $matchColumn = New-Object System.Windows.Forms.DataGridViewLinkColumn
        $matchColumn.Name = 'match'; $matchColumn.HeaderText = 'Match ID'
        $matchColumn.LinkColor = $primary; $matchColumn.ActiveLinkColor = [System.Drawing.Color]::White; $matchColumn.VisitedLinkColor = $primary
        $matchColumn.LinkBehavior = 'HoverUnderline'
        [void] $detailsGrid.Columns.Add($matchColumn)
        [void] $detailsGrid.Columns.Add('status', 'Status'); [void] $detailsGrid.Columns.Add('category', 'Category'); [void] $detailsGrid.Columns.Add('code', 'Reason code'); [void] $detailsGrid.Columns.Add('reason', 'Reason')
        $detailsGrid.Columns['date'].Width = 145; $detailsGrid.Columns['match'].Width = 75; $detailsGrid.Columns['status'].Width = 85; $detailsGrid.Columns['category'].Width = 120; $detailsGrid.Columns['code'].Width = 170; $detailsGrid.Columns['reason'].AutoSizeMode = 'Fill'
        $detailsGrid.Columns['reason'].DefaultCellStyle.WrapMode = 'True'
        $detailsGrid.AutoSizeRowsMode = 'DisplayedCellsExceptHeaders'
        foreach ($detail in $details) {
            $index = $detailsGrid.Rows.Add($detail.OccurredAt.ToString('yyyy-MM-dd HH:mm:ss'), $detail.MatchId, $detail.Status, $detail.Category, $detail.Code, $detail.Reason)
            $detailsGrid.Rows[$index].Tag = $detail
        }
        $detailsGrid.Add_CellContentClick({
            param($sender, $eventArgs)
            if ($eventArgs.RowIndex -lt 0 -or $eventArgs.ColumnIndex -ne $matchColumn.Index) { return }
            $selected = $detailsGrid.Rows[$eventArgs.RowIndex].Tag
            if ($selected.MatchId -le 0) { return }
            $otherResults = @($allResults | Where-Object {
                $_.MatchId -eq $selected.MatchId -and -not [object]::ReferenceEquals($_, $selected)
            } | Sort-Object OccurredAt -Descending)
            Show-StatisticsMatchDialog $detailsForm $selected $otherResults
        }.GetNewClosure())
        $detailsForm.Controls.Add($detailsGrid)

        $copyReport = New-Object System.Windows.Forms.Button
        $copyReport.Text = 'Copy report'; $copyReport.Location = New-Object System.Drawing.Point(14, 514); $copyReport.Size = New-Object System.Drawing.Size(105, 32); $copyReport.Anchor = 'Bottom, Left'
        $copyReport.FlatStyle = 'Flat'; $copyReport.BackColor = $panelColor; $copyReport.ForeColor = $textColor
        $copyReport.Add_Click({
            $entries = @($details | ForEach-Object {
                '{0:yyyy-MM-dd HH:mm:ss} | #{1} | {2} | {3}' -f $_.OccurredAt, $_.MatchId, $_.Status, $_.Reason
            })
            try {
                [System.Windows.Forms.Clipboard]::SetText($reportHead + "`r`n`r`n" + ($entries -join "`r`n"))
                $copyReport.Text = 'Copied'
            } catch {
                [void] [System.Windows.Forms.MessageBox]::Show($detailsForm, $_.Exception.Message, 'Copy report')
            }
        }.GetNewClosure())
        $detailsForm.Controls.Add($copyReport)

        $detailsClose = New-Object System.Windows.Forms.Button
        $detailsClose.Text = 'Close'; $detailsClose.Location = New-Object System.Drawing.Point(1006, 514); $detailsClose.Size = New-Object System.Drawing.Size(100, 32); $detailsClose.Anchor = 'Bottom, Right'; $detailsClose.DialogResult = 'OK'; $detailsClose.FlatStyle = 'Flat'; $detailsClose.BackColor = $panelColor; $detailsClose.ForeColor = $textColor
        $detailsForm.Controls.Add($detailsClose); $detailsForm.CancelButton = $detailsClose; $detailsForm.AcceptButton = $detailsClose
        [void] $detailsForm.ShowDialog($statisticsForm); $detailsForm.Dispose()
    }.GetNewClosure()
    $notDoneDetailsButton.Add_Click({ & $showNotDoneReport $startPicker.Value.Date $endPicker.Value.Date }.GetNewClosure())
    $chart.Add_MouseClick({
        param($sender, $eventArgs)
        if ($eventArgs.Button -ne 'Left') { return }
        $point = & $hitPoint $eventArgs.X $eventArgs.Y
        if ($point -and $point.Tag.Category -in @('Not done','Recovered','Incomplete')) {
            $chartTips.Hide($chart)
            & $showNotDoneReport $point.Tag.Date $point.Tag.Date $point.Tag.Category
        }
    }.GetNewClosure())
    $grid.Add_CellDoubleClick({
        param($sender, $eventArgs)
        if ($eventArgs.RowIndex -lt 0) { return }
        $date = $grid.Rows[$eventArgs.RowIndex].Tag
        if ($eventArgs.ColumnIndex -lt 0) { return }
        $report = $grid.Columns[$eventArgs.ColumnIndex].HeaderText
        if ($date -is [datetime] -and $report -in @('Not done','Recovered','Incomplete')) { & $showNotDoneReport $date $date $report }
    }.GetNewClosure())
    $recoveredButton = New-Object System.Windows.Forms.Button
    $recoveredButton.Text = 'Recovered'
    $recoveredButton.Location = New-Object System.Drawing.Point(500, 625)
    $recoveredButton.Size = New-Object System.Drawing.Size(130, 32)
    $recoveredButton.Anchor = 'Bottom, Left'
    $recoveredButton.FlatStyle = 'Flat'; $recoveredButton.BackColor = $panelColor; $recoveredButton.ForeColor = $textColor
    $recoveredButton.Add_Click({ & $showNotDoneReport $startPicker.Value.Date $endPicker.Value.Date 'Recovered' }.GetNewClosure())
    $statisticsForm.Controls.Add($recoveredButton)
    $incompleteButton = New-Object System.Windows.Forms.Button
    $incompleteButton.Text = 'Incomplete'
    $incompleteButton.Location = New-Object System.Drawing.Point(640, 625)
    $incompleteButton.Size = New-Object System.Drawing.Size(110, 32)
    $incompleteButton.Anchor = 'Bottom, Left'
    $incompleteButton.FlatStyle = 'Flat'; $incompleteButton.BackColor = $panelColor; $incompleteButton.ForeColor = $textColor
    $incompleteButton.Add_Click({ & $showNotDoneReport $startPicker.Value.Date $endPicker.Value.Date 'Incomplete' }.GetNewClosure())
    $statisticsForm.Controls.Add($incompleteButton)
    $statisticsForm.Controls.Add($notDoneDetailsButton)

    & $refreshView

    $closeButton = New-Object System.Windows.Forms.Button
    $closeButton.Text = 'Close'
    $closeButton.Size = New-Object System.Drawing.Size(100, 32)
    $closeButton.Location = New-Object System.Drawing.Point(800, 625)
    $closeButton.Anchor = 'Bottom, Right'
    $closeButton.FlatStyle = 'Flat'
    $closeButton.BackColor = $panelColor
    $closeButton.ForeColor = $textColor
    $closeButton.DialogResult = 'OK'
    $statisticsForm.Controls.Add($closeButton)
    $statisticsForm.AcceptButton = $closeButton
    $statisticsForm.CancelButton = $closeButton

    [void] $statisticsForm.ShowDialog($Owner)
    $reloadStatistics = [string] $statisticsForm.Tag -eq 'reload'
    $chartTips.Dispose()
    $statisticsForm.Dispose()
    if ($reloadStatistics) { Show-StatisticsDialog $Owner }
}

function Update-QueueStatusAfterAcceptedResult {
    if (-not (Test-Path -LiteralPath $script:logPath)) {
        return
    }
    $latestAcceptedResult = Get-Content -LiteralPath $script:logPath -Tail 200 -ErrorAction SilentlyContinue |
        Where-Object { $_ -match '^\[[^\]]+\] (?:Result|Saved result) accepted\.' } |
        Select-Object -Last 1
    if ([string]::IsNullOrWhiteSpace([string] $latestAcceptedResult)) {
        return
    }
    if ($null -eq $script:lastAcceptedResultMarker) {
        $script:lastAcceptedResultMarker = [string] $latestAcceptedResult
        return
    }
    if ([string] $latestAcceptedResult -eq $script:lastAcceptedResultMarker) {
        return
    }
    try {
        Update-QueueStatus -ThrowOnError
        $script:lastAcceptedResultMarker = [string] $latestAcceptedResult
    } catch {
    }
}

function Set-RecentActivityText([string] $Text) {
    $logBox.Text = $Text
    $indexText = $logBox.Text.Replace("`r`n", "`n").Replace("`r", "`n")
    $logBox.SelectAll()
    $logBox.SelectionColor = $logBox.ForeColor

    $checkingStart = -1
    $lineStart = 0
    foreach ($line in ($indexText -split "`n")) {
        if ($line -match '^\[[^\]]+\] Checking Bohan for new replay games\.$') {
            $checkingStart = $lineStart
        } elseif ($line -match '^\[[^\]]+\] Queue statistics updated from server\.') {
            $logBox.Select($lineStart, $line.Length)
            $logBox.SelectionColor = $success
        } else {
            $inventory = [regex]::Match($line, '^\[[^\]]+\] Bohan replay inventory checked\. Available (?<Available>\d+); imported (?<Imported>\d+); ignored (?<Ignored>\d+); 404 (?<NotFound>\d+); remaining (?<Remaining>\d+)\.$')
            if ($inventory.Success) {
                $remainingGroup = $inventory.Groups['Remaining']
                if ([int] $remainingGroup.Value -eq 0) {
                    $logBox.Select($lineStart, $line.Length)
                    $logBox.SelectionColor = $success
                } else {
                    $logBox.Select(($lineStart + $remainingGroup.Index), $remainingGroup.Length)
                    $logBox.SelectionColor = $danger
                }
                $lineStart += $line.Length + 1
                continue
            }
            $completed = [regex]::Match($line, '^\[[^\]]+\] Bohan synchronization completed\. Found (?<Found>\d+); new (?<New>\d+); downloaded (?<Downloaded>\d+); parsed (?<Parsed>\d+); added (?<Added>\d+) matches\.$')
            if ($completed.Success) {
                if ($checkingStart -ge 0) {
                    $checkingEnd = $indexText.IndexOf("`n", $checkingStart)
                    if ($checkingEnd -lt 0) { $checkingEnd = $indexText.Length }
                    $logBox.Select($checkingStart, ($checkingEnd - $checkingStart))
                    $logBox.SelectionColor = $success
                }
                $logBox.Select($lineStart, $line.Length)
                $logBox.SelectionColor = $success
                foreach ($groupName in @('New', 'Downloaded', 'Parsed', 'Added')) {
                    $countGroup = $completed.Groups[$groupName]
                    if ([int] $countGroup.Value -gt 0) {
                        $logBox.Select(($lineStart + $countGroup.Index), $countGroup.Length)
                        $logBox.SelectionColor = $danger
                    }
                }
                $checkingStart = -1
            } elseif ($line -match '^\[[^\]]+\] Bohan synchronization (?:completed\.|failed\.|could not start\.)') {
                $checkingStart = -1
            }
        }
        $lineStart += $line.Length + 1
    }

    $logBox.Select($logBox.TextLength, 0)
    $logBox.ScrollToCaret()
}

function Get-SoftwareFileFingerprint {
    param([string] $Path)
    if (-not (Test-Path -LiteralPath $Path)) {
        return $null
    }
    $item = Get-Item -LiteralPath $Path
    $stream = [System.IO.File]::OpenRead($Path)
    try {
        $hasher = [System.Security.Cryptography.SHA256]::Create()
        try {
            $hash = [System.BitConverter]::ToString($hasher.ComputeHash($stream)).Replace('-', '')
        } finally {
            $hasher.Dispose()
        }
    } finally {
        $stream.Dispose()
    }
    return @{
        path = $Path
        bytes = [long] $item.Length
        lastWriteUtc = $item.LastWriteTimeUtc.ToString('o')
        sha256 = $hash
    }
}

function Read-SoftwareUpdateState {
    if (-not (Test-Path -LiteralPath $script:versionStatePath)) {
        return $null
    }
    try {
        return Get-Content -LiteralPath $script:versionStatePath -Raw | ConvertFrom-Json
    } catch {
        return $null
    }
}

function Write-SoftwareUpdateState {
    param([pscustomobject] $State)
    if (-not (Test-Path -LiteralPath $script:dataDirectory)) {
        New-Item -ItemType Directory -Path $script:dataDirectory -Force | Out-Null
    }
    $State | ConvertTo-Json -Depth 10 | Set-Content -LiteralPath $script:versionStatePath -Encoding UTF8
}

function Append-SoftwareUpdateLog {
    param([string] $Message, [object] $Details = $null)
    if (-not (Test-Path -LiteralPath $script:dataDirectory)) {
        New-Item -ItemType Directory -Path $script:dataDirectory -Force | Out-Null
    }
    $line = "[$([DateTime]::UtcNow.ToString('o'))] ${Message}"
    if ($null -ne $Details) {
        $line = "${line} $((ConvertTo-Json $Details -Compress))"
    }
    Add-Content -LiteralPath $script:updateLogPath -Value $line -Encoding UTF8
}

function Register-SoftwareUpdateState {
    try {
        $previousState = Read-SoftwareUpdateState
        $currentFiles = @{}
        foreach ($file in $script:trackedSoftwareFiles) {
            $fingerprint = Get-SoftwareFileFingerprint -Path $file.path
            if ($null -ne $fingerprint) {
                $currentFiles[$file.name] = $fingerprint
            }
        }
        if ($null -ne $previousState -and $null -ne $previousState.version) {
            $previousVersion = [string] $previousState.version
        } else {
            $previousVersion = ''
        }
        $changedVersion = ($previousVersion -ne $script:appVersion)
        $changedFiles = @()

        if ($null -ne $previousState -and $null -ne $previousState.files) {
            foreach ($entry in $currentFiles.GetEnumerator()) {
                $previousFile = $null
                try {
                    $previousFile = $previousState.files.($entry.Key)
                } catch {
                    $previousFile = $null
                }
                if ($null -eq $previousFile -or $previousFile.sha256 -ne $entry.Value.sha256) {
                    $changedFiles += $entry.Key
                }
            }
            $trackedCurrent = @($currentFiles.Keys)
            foreach ($name in @($previousState.files.PSObject.Properties.Name)) {
                if (-not $currentFiles.ContainsKey($name)) {
                    $changedFiles += $name
                }
            }
        }

        function Append-SoftwareUpdateLog {
            param(
                [Parameter(Mandatory = $true)][string] $Message,
                [Parameter(Mandatory = $true)][hashtable] $Details
            )
            $timestamp = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
            $detailsJson = $Details | ConvertTo-Json -Compress -Depth 5
            Add-Content -LiteralPath $script:updateLogPath -Value ("[{0}] {1} {2}" -f $timestamp, $Message, $detailsJson) -Encoding UTF8
        }

        $needsLog = ($null -eq $previousState) -or $changedVersion -or $changedFiles.Count -gt 0
        $changedFiles = @($changedFiles | Sort-Object -Unique)
        if ($needsLog) {
            $event = if ($null -eq $previousState) { 'software installed' } else { 'software updated' }
            $message = if ($null -eq $previousState) {
                "Software installed: v$($script:appVersion)"
            } elseif ($changedVersion) {
                "Software version updated: v${previousVersion} -> v$($script:appVersion)"
            } else {
                'Software files changed'
            }
            if ($previousVersion -eq '') {
                $previousVersion = $script:appVersion
            }
            Append-SoftwareUpdateLog -Message $message -Details @{
                event = $event
                previousVersion = $previousVersion
                currentVersion = $script:appVersion
                changedFiles = $changedFiles
            }
        }

        Write-SoftwareUpdateState -State ([pscustomobject]@{
            version = $script:appVersion
            files = $currentFiles
            updatedAt = [DateTime]::UtcNow.ToString('o')
            event = if ($null -eq $previousState) { 'install' } else { 'update' }
        })
    } catch {
        Append-SoftwareUpdateLog -Message 'Software update tracker encountered an error.' -Details @{
            error = $_.Exception.Message
        }
    }
}

function ConvertTo-AnalyzerVersion([string] $Value) {
    $match = [regex]::Match($Value, '^(\d+)\.(\d+)\.(\d+)(?:\.(\d+))?$')
    if (-not $match.Success) { throw "Invalid Analyzer version: $Value" }
    return [version]::new([int] $match.Groups[1].Value, [int] $match.Groups[2].Value, [int] $match.Groups[3].Value, $(if ($match.Groups[4].Success) { [int] $match.Groups[4].Value } else { 0 }))
}

function Test-SoftwareReleaseManifest([object] $Manifest) {
    if ($null -eq $Manifest -or [int] $Manifest.schemaVersion -ne 1) { throw 'The release manifest schema is not supported.' }
    [void] (ConvertTo-AnalyzerVersion ([string] $Manifest.version))
    if ([string] $Manifest.sha256 -notmatch '^[a-fA-F0-9]{64}$' -or [int64] $Manifest.bytes -lt 1) { throw 'The release manifest checksum or size is invalid.' }
    if ([string] $Manifest.packageManifestSha256 -notmatch '^[a-fA-F0-9]{64}$') { throw 'The internal package-manifest checksum is missing or invalid.' }
    return $true
}

function Start-SoftwareUpdateCheck([switch] $Force) {
    if ([string]::IsNullOrWhiteSpace($script:updateManifestUrl)) { return }
    if ($null -ne $script:updateCheckTask -and -not $script:updateCheckTask.IsCompleted) { return }
    if (-not $Force -and ([DateTime]::UtcNow - $script:lastUpdateCheckUtc).TotalHours -lt 6) { return }
    $script:lastUpdateCheckUtc = [DateTime]::UtcNow
    $script:updateCheckTask = $script:updateCheckClient.GetStringAsync($script:updateManifestUrl)
}

function Complete-SoftwareUpdateCheck {
    if ($null -eq $script:updateCheckTask -or -not $script:updateCheckTask.IsCompleted) { return }
    try {
        $manifest = $script:updateCheckTask.GetAwaiter().GetResult() | ConvertFrom-Json
        [void] (Test-SoftwareReleaseManifest $manifest)
        if ((ConvertTo-AnalyzerVersion ([string] $manifest.version) -gt (ConvertTo-AnalyzerVersion $script:appVersion))) {
            $script:availableSoftwareUpdate = $manifest
            if ([string] $manifest.version -ne $script:lastUpdateNoticeVersion) {
                Write-AnalyzerActivity ("Analyzer update v$($manifest.version) is available and ready for verified installation from Settings.")
                $script:lastUpdateNoticeVersion = [string] $manifest.version
            }
            if ($null -ne $versionLabel) { $versionLabel.ForeColor = $warning; $versionToolTip.SetToolTip($versionLabel, "Update v$($manifest.version) available. Open Settings > Check updates.") }
        } else {
            $script:availableSoftwareUpdate = $null
        }
    } catch {
        Write-AnalyzerActivity ('Software update check failed: ' + $_.Exception.Message)
    } finally {
        $script:updateCheckTask = $null
    }
}

function Get-SoftwareReleaseManifest {
    if ([string]::IsNullOrWhiteSpace($script:updateManifestUrl)) { throw 'Automatic updates are not configured in this source release. Get reviewed updates from the Boha repository.' }
    $manifest = Invoke-RestMethod -Uri $script:updateManifestUrl -TimeoutSec 30
    [void] (Test-SoftwareReleaseManifest $manifest)
    return $manifest
}

function Show-SoftwareUpdateDialog([System.Windows.Forms.IWin32Window] $Owner) {
    try {
        [System.Windows.Forms.Cursor]::Current = [System.Windows.Forms.Cursors]::WaitCursor
        $manifest = Get-SoftwareReleaseManifest
    } catch {
        [System.Windows.Forms.MessageBox]::Show($Owner, $_.Exception.Message, 'Update check failed', 'OK', 'Error') | Out-Null
        return
    } finally {
        [System.Windows.Forms.Cursor]::Current = [System.Windows.Forms.Cursors]::Default
    }
    if ((ConvertTo-AnalyzerVersion ([string] $manifest.version)) -le (ConvertTo-AnalyzerVersion $script:appVersion)) {
        [System.Windows.Forms.MessageBox]::Show($Owner, "v$($script:appVersion) is current.", 'No update available', 'OK', 'Information') | Out-Null
        return
    }
    foreach ($workerId in 1..4) {
        if (Test-WorkerProcessingReplay $workerId) {
            [System.Windows.Forms.MessageBox]::Show($Owner, 'A replay is being analyzed. The update remains available; try again when all workers are idle.', 'Update deferred', 'OK', 'Information') | Out-Null
            return
        }
    }
    if (-not (Test-Path -LiteralPath $script:safeUpdaterPath -PathType Leaf)) { throw 'The safe updater is missing from this installation.' }
    $sizeMb = [math]::Round(([double] $manifest.bytes / 1MB), 1)
    $answer = [System.Windows.Forms.MessageBox]::Show($Owner, "Install verified update v$($manifest.version) ($sizeMb MB) now?`r`n`r`nThe current install will be kept as a rollback copy. Settings, statistics, and the worker token are not replaced.", 'Analyzer update', 'YesNo', 'Question')
    if ($answer -ne [System.Windows.Forms.DialogResult]::Yes) { return }
    $helperPath = Join-Path $script:dataDirectory 'safe-update-replay-analyzer.ps1'
    Copy-Item -LiteralPath $script:safeUpdaterPath -Destination $helperPath -Force
    $installRoot = Split-Path -Parent $PSScriptRoot
    $arguments = @(
        '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ('"' + $helperPath + '"'), '-Apply',
        '-ManifestUrl', ('"' + $script:updateManifestUrl + '"'), '-ArchiveUrl', ('"' + $script:updateArchiveUrl + '"'),
        '-InstallRoot', ('"' + $installRoot + '"'), '-DataRoot', ('"' + $script:dataDirectory + '"'),
        '-CurrentVersion', $script:appVersion, '-WaitForProcessId', [string] $PID
    )
    Start-Process -FilePath (Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe') -ArgumentList $arguments -WorkingDirectory $script:dataDirectory -WindowStyle Hidden
    $form.Close()
}

function Get-LastActivityText {
    if (-not (Test-Path -LiteralPath $script:logPath)) {
        return 'No activity recorded yet'
    }

    $lastLine = Get-Content -LiteralPath $script:logPath -Tail 1 -ErrorAction SilentlyContinue
    if ([string]::IsNullOrWhiteSpace($lastLine)) {
        return 'No activity recorded yet'
    }

    $lastLine = Convert-LogLineToLocalTime $lastLine
    if ($lastLine.Length -gt 115) {
        return $lastLine.Substring(0, 112) + '...'
    }
    return $lastLine
}

function Read-AnalyzerProgress([int] $WorkerId) {
    $progressPath = Join-Path $script:dataDirectory ("progress-{0}.json" -f $WorkerId)
    if (-not (Test-Path -LiteralPath $progressPath)) {
        return $null
    }
    try {
        return Get-Content -LiteralPath $progressPath -Raw | ConvertFrom-Json
    } catch {
        return $null
    }
}

function Write-AnalyzerActivity([string] $Message) {
    try {
        if (-not (Test-Path -LiteralPath $script:dataDirectory)) {
            New-Item -ItemType Directory -Path $script:dataDirectory -Force | Out-Null
        }
        Add-Content -LiteralPath $script:logPath -Value ("[{0}] {1}" -f [DateTime]::UtcNow.ToString('o'), $Message) -Encoding UTF8
    } catch {
    }
}

function Test-TemporaryServerFailure([System.Exception] $Exception) {
    $messages = @()
    $current = $Exception
    while ($null -ne $current) {
        if (-not [string]::IsNullOrWhiteSpace([string] $current.Message)) {
            $messages += [string] $current.Message
        }
        $current = $current.InnerException
    }
    $errorText = $messages -join ' '
    return $errorText -match '(?i)(?:\bHTTP\s*(?:408|429|500|502|503|504)\b|\((?:408|429|500|502|503|504)\)|temporar(?:y|ily) unavailable|service unavailable|timed?\s*out|connection (?:was )?(?:closed|reset|refused)|unable to connect)'
}

function Update-QueueStatus([switch] $ThrowOnError) {
    $configPath = Join-Path $script:dataDirectory 'worker.json'
    if (-not (Test-Path -LiteralPath $configPath)) {
        if ($ThrowOnError) {
            throw 'Worker configuration is unavailable.'
        }
        return
    }
    try {
        $config = Get-Content -LiteralPath $configPath -Raw | ConvertFrom-Json
        $headers = @{ Authorization = 'Bearer ' + [string] $config.token }
        # A cold queue-status refresh can take around ten seconds while the
        # server rebuilds version and routing totals. Keep the previous values
        # visible, but allow the refresh enough time to replace them.
        $response = Invoke-RestMethod -Uri (([string] $config.baseUrl).TrimEnd('/') + '/status') -Headers $headers -TimeoutSec 30
        if ($null -eq $response.queue -or $null -eq $response.queue.statsByGameVersion) {
            throw 'Server response did not contain queue statistics.'
        }
        $script:queueStatus = $response.queue
        [void] (Observe-DeadLetterCount -Count ([int] $response.queue.terminalFailed))
        if ($null -ne $response.storage) {
            $script:storageStatus = $response.storage
            $policy = Get-StoragePolicy
            $reserveBytes = [int64] $policy.reserveGb * 1GB
            $storageWarning = -not [bool] $response.storage.available -or -not [bool] $response.storage.writable -or [int64] $response.storage.freeBytes -lt $reserveBytes
            $storageMarker = '{0}|{1}|{2}' -f $storageWarning, [bool] $response.storage.writable, [math]::Floor(([double] $response.storage.freeBytes / 1GB))
            if ($storageWarning -and $storageMarker -ne $script:lastStorageWarningMarker) {
                Write-AnalyzerActivity ('Replay storage warning. Free {0:N1} GB; configured reserve {1} GB; writable: {2}.' -f ([double] $response.storage.freeBytes / 1GB), [int] $policy.reserveGb, [bool] $response.storage.writable)
            }
            if ($storageWarning) {
                $notificationMarker = 'warning|{0}|{1}' -f [bool] $response.storage.available, [bool] $response.storage.writable
                [void] (Publish-AnalyzerNotification -Key 'storage-warning' -Marker $notificationMarker -Title 'Replay storage warning' -Message ('Replay storage has {0:N1} GB free; reserve is {1} GB; writable: {2}.' -f ([double] $response.storage.freeBytes / 1GB), [int] $policy.reserveGb, [bool] $response.storage.writable) -NotifyOnInitial)
            } else {
                [void] (Set-NotificationObservation -Key 'storage-warning' -Marker 'healthy')
            }
            $script:lastStorageWarningMarker = $storageMarker
        }
        if ($null -ne $response.collector) {
            $script:collectorStatus = $response.collector
            $collectorMessage = if (-not [string]::IsNullOrWhiteSpace([string] $response.collector.error)) {
                [string] $response.collector.error
            } elseif ([bool] $response.collector.stale) {
                'No successful collector update was recorded during the last 30 minutes.'
            } else {
                'Collector health check failed.'
            }
            $collectorMarker = '{0}|{1}|{2}' -f `
                [string] $response.collector.status, [bool] $response.collector.stale, [string] $response.collector.updatedAt
            if (-not [bool] $response.collector.healthy -and $collectorMarker -ne $script:lastCollectorHealthMarker) {
                Write-AnalyzerActivity ('Replay collector warning. ' + $collectorMessage)
            }
            if (-not [bool] $response.collector.healthy) {
                $notificationMarker = '{0}|{1}|{2}' -f [string] $response.collector.status, [bool] $response.collector.stale, [string] $response.collector.error
                [void] (Publish-AnalyzerNotification -Key 'collector-warning' -Marker $notificationMarker -Title 'Replay collector warning' -Message $collectorMessage -NotifyOnInitial)
            } else {
                [void] (Set-NotificationObservation -Key 'collector-warning' -Marker 'healthy')
            }
            $script:lastCollectorHealthMarker = $collectorMarker
        }
    } catch {
        if ($ThrowOnError) {
            throw ('Could not refresh queue statistics from the server: ' + $_.Exception.Message)
        }
    } finally {
        $script:lastQueueCheckUtc = [DateTime]::UtcNow
    }
}

function Format-GameTime([double] $milliseconds) {
    if ($milliseconds -lt 0) {
        $milliseconds = 0
    }
    $time = [TimeSpan]::FromMilliseconds($milliseconds)
    if ($time.TotalHours -ge 1) {
        return '{0}:{1:00}:{2:00}' -f [math]::Floor($time.TotalHours), $time.Minutes, $time.Seconds
    }
    return '{0}:{1:00}' -f [math]::Floor($time.TotalMinutes), $time.Seconds
}

function Get-AnalysisElapsedMilliseconds([long] $matchId, [int] $workerId = 0) {
    if ($matchId -le 0 -or -not (Test-Path -LiteralPath $script:logPath)) {
        return $null
    }

    $lines = @(Get-Content -LiteralPath $script:logPath -Tail 120 -ErrorAction SilentlyContinue)
    [array]::Reverse($lines)
    foreach ($line in $lines) {
        if ($line -match '^\[(?<Timestamp>\d{4}-\d{2}-\d{2}T[^\]]+Z)\] Analyzing replay\.') {
            $timestamp = $Matches.Timestamp
            $workerMatches = $workerId -le 0 -or $line -match ('"workerId":"' + $workerId + '"')
            if ($workerMatches -and $line -match ('"matchId":' + $matchId + '(?:,|})')) {
                try {
                    $startedAt = [DateTimeOffset]::Parse($timestamp)
                    return [math]::Max(0, ([DateTimeOffset]::UtcNow - $startedAt.ToUniversalTime()).TotalMilliseconds)
                } catch {
                    return $null
                }
            }
        }
    }
    return $null
}

function Stop-AppWorker([int] $WorkerId) {
    if (-not $script:workerProcesses.ContainsKey($WorkerId)) {
        return
    }
    $workerProcess = $script:workerProcesses[$WorkerId]
    try {
        if (-not $workerProcess.HasExited) {
            Start-Process -FilePath (Join-Path $env:SystemRoot 'System32\taskkill.exe') `
                -ArgumentList @('/PID', $workerProcess.Id, '/T', '/F') `
                -WindowStyle Hidden -Wait | Out-Null
        }
    } catch {
    }
    $script:workerProcesses.Remove($WorkerId)
}

function Stop-ManualWorker {
    foreach ($workerId in @($script:workerProcesses.Keys)) {
        Stop-AppWorker -WorkerId ([int] $workerId)
    }
}

function Get-OrphanAnalyzerRoots([array] $Processes, [string] $WorkerPath, [string] $AnalyzerPath) {
    $livePids = @{}
    foreach ($entry in $Processes) { $livePids[[int]$entry.ProcessId] = $true }
    $ownedPaths = @($WorkerPath, $AnalyzerPath) | ForEach-Object { '(?:^|[\s"])' + [regex]::Escape($_) + '(?=$|[\s"])' }
    foreach ($entry in $Processes) {
        if ($entry.Name -ne 'node.exe' -or -not $entry.CommandLine) { continue }
        $owned = @($ownedPaths | Where-Object { $entry.CommandLine -match $_ }).Count -gt 0
        if ($owned -and -not $livePids.ContainsKey([int]$entry.ParentProcessId)) { $entry }
    }
}

function Stop-OrphanWorkers {
    $analyzerTask = Get-AnalyzerTask
    if ($null -ne $analyzerTask) {
        if ($analyzerTask.State -eq 'Running') {
            Stop-ScheduledTask -TaskName $script:taskName -ErrorAction SilentlyContinue
        }
        if ($analyzerTask.State -ne 'Disabled') {
            Disable-ScheduledTask -TaskName $script:taskName -ErrorAction SilentlyContinue | Out-Null
        }
    }

    $processes = @(Get-CimInstance Win32_Process -ErrorAction SilentlyContinue)
    Get-OrphanAnalyzerRoots -Processes $processes -WorkerPath $script:workerPath -AnalyzerPath (Join-Path $PSScriptRoot 'analyze-replay-outcome.mjs') | ForEach-Object {
        try {
            Start-Process -FilePath (Join-Path $env:SystemRoot 'System32\taskkill.exe') `
                -ArgumentList @('/PID', $_.ProcessId, '/T', '/F') `
                -WindowStyle Hidden -Wait | Out-Null
        } catch {
        }
    }

    $jobClaimDirectory = Join-Path $script:dataDirectory 'job-claims'
    if (Test-Path -LiteralPath $jobClaimDirectory) {
        Get-ChildItem -LiteralPath $jobClaimDirectory -File -Filter '*.lock' | ForEach-Object {
            try {
                $ownerPid = [int]((Get-Content -LiteralPath $_.FullName -Raw | ConvertFrom-Json).pid)
                if ($ownerPid -gt 0 -and -not (Get-Process -Id $ownerPid -ErrorAction SilentlyContinue)) {
                    Remove-Item -LiteralPath $_.FullName -Force -ErrorAction SilentlyContinue
                }
            } catch { }
        }
    }
}

function Start-AppWorker([int] $WorkerId = 1, [switch] $Once) {
    if (Get-WorkerRunning $WorkerId) {
        return
    }
    $workerSettings = Get-WorkerSettings
    $startInfo = New-Object System.Diagnostics.ProcessStartInfo
    $startInfo.FileName = $script:nodePath
    $startInfo.Arguments = '"' + $script:workerPath + '" --worker-id=' + $WorkerId + $(if ($Once) { ' --once' } else { '' })
    $startInfo.WorkingDirectory = $PSScriptRoot
    $startInfo.EnvironmentVariables['WZ_POLL_SECONDS'] = [string] $workerSettings.pollSeconds
    $startInfo.EnvironmentVariables['WZ_RETRY_SECONDS'] = [string] $workerSettings.retrySeconds
    $startInfo.EnvironmentVariables['WZ_MAX_PENDING_RESULT_ATTEMPTS'] = [string] $workerSettings.maxPendingAttempts
    $startInfo.UseShellExecute = $false
    $startInfo.CreateNoWindow = $true
    $startInfo.WindowStyle = [System.Diagnostics.ProcessWindowStyle]::Hidden
    $script:workerProcesses[$WorkerId] = [System.Diagnostics.Process]::Start($startInfo)
    try {
        $profile = $script:priorityProfiles[(Get-SelectedPriority)]
        $script:workerProcesses[$WorkerId].PriorityClass = [System.Diagnostics.ProcessPriorityClass]::$($profile.ProcessPriority)
    } catch {
    }
}

function Start-FailedRetry {
    param([ValidateSet('retry', 'ignore', 'retry-missing')][string] $Action = 'retry')
    if ($null -ne $script:failedRetryProcess) {
        throw 'A failed-replay action is already running.'
    }
    $workerSettings = Get-WorkerSettings
    $startInfo = New-Object System.Diagnostics.ProcessStartInfo
    $startInfo.FileName = $script:nodePath
    $operationArgument = switch ($Action) {
        'ignore' { '--ignore-failed' }
        'retry-missing' { '--retry-missing' }
        default { '--retry-failed' }
    }
    $startInfo.Arguments = '"' + $script:workerPath + '" ' + $operationArgument
    $startInfo.WorkingDirectory = $PSScriptRoot
    $startInfo.UseShellExecute = $false
    $startInfo.EnvironmentVariables['WZ_POLL_SECONDS'] = [string] $workerSettings.pollSeconds
    $startInfo.EnvironmentVariables['WZ_RETRY_SECONDS'] = [string] $workerSettings.retrySeconds
    $startInfo.EnvironmentVariables['WZ_MAX_PENDING_RESULT_ATTEMPTS'] = [string] $workerSettings.maxPendingAttempts
    $startInfo.CreateNoWindow = $true
    $startInfo.WindowStyle = [System.Diagnostics.ProcessWindowStyle]::Hidden
    $startInfo.RedirectStandardOutput = $true
    $startInfo.RedirectStandardError = $true
    $script:failedRetryProcess = [System.Diagnostics.Process]::Start($startInfo)
    $script:failedRetryAction = $Action
    $script:failedRetryFailedBefore = if ($null -ne $script:queueStatus -and $null -ne $script:queueStatus.failed) {
        [int] $script:queueStatus.failed
    } else {
        0
    }
    $script:failedRetryNotFoundBefore = if ($null -ne $script:queueStatus -and $null -ne $script:queueStatus.bohanInventory) {
        [int] $script:queueStatus.bohanInventory.notFound
    } else {
        0
    }
    $form.UseWaitCursor = $true
    $activity = switch ($Action) {
        'ignore' { 'Moving failed replay jobs to ignored in the background.' }
        'retry-missing' { 'Retrying 404 replay downloads in the background.' }
        default { 'Retrying failed replay jobs in the background.' }
    }
    Write-AnalyzerActivity $activity
}

function Complete-FailedRetry {
    if ($null -eq $script:failedRetryProcess -or -not $script:failedRetryProcess.HasExited) {
        return
    }
    $process = $script:failedRetryProcess
    $script:failedRetryProcess = $null
    try {
        $standardOutput = $process.StandardOutput.ReadToEnd()
        $standardError = $process.StandardError.ReadToEnd()
        if ($process.ExitCode -ne 0) {
            if ($standardOutput -match 'Could not (?:retry failed replay jobs|move failed replay jobs to ignored|retry 404 replay downloads)\. (?<Details>\{[^\r\n]+\})') {
                try {
                    $details = $Matches.Details | ConvertFrom-Json
                    throw [System.InvalidOperationException]::new([string] $details.error)
                } catch [System.InvalidOperationException] {
                    throw
                } catch {
                }
            }
            $message = if (-not [string]::IsNullOrWhiteSpace($standardError)) { $standardError.Trim() } else { 'The failed-replay action failed.' }
            throw [System.InvalidOperationException]::new($message)
        }
        $progress = Read-AnalyzerProgress 1
        if ($null -ne $progress -and $null -ne $progress.queue) {
            $script:queueStatus = $progress.queue
        }
        Update-Dashboard -ForceLog -KeepQueueStatus
        if ($script:failedRetryAction -eq 'retry-missing') {
            $notFoundAfter = if ($null -ne $script:queueStatus -and $null -ne $script:queueStatus.bohanInventory) {
                [int] $script:queueStatus.bohanInventory.notFound
            } else {
                $script:failedRetryNotFoundBefore
            }
            $changedCount = [math]::Max(0, ($script:failedRetryNotFoundBefore - $notFoundAfter))
            $message = if ($changedCount -gt 0) {
                "$changedCount replay downloads moved from 404 back to the retry queue."
            } else {
                'No 404 replay downloads were available.'
            }
            $messageTitle = '404 replays'
        } else {
            $failedAfter = if ($null -ne $script:queueStatus -and $null -ne $script:queueStatus.failed) {
                [int] $script:queueStatus.failed
            } else {
                $script:failedRetryFailedBefore
            }
            $changedCount = [math]::Max(0, ($script:failedRetryFailedBefore - $failedAfter))
            $message = if ($changedCount -gt 0 -and $script:failedRetryAction -eq 'ignore') {
                "$changedCount failed replay jobs moved to ignored."
            } elseif ($changedCount -gt 0) {
                "$changedCount failed replay jobs moved back to pending."
            } else {
                'No failed replay jobs were available.'
            }
            $messageTitle = 'Failed replays'
        }
        [System.Windows.Forms.MessageBox]::Show($form, $message, $messageTitle, 'OK', 'Information') | Out-Null
    } catch {
        $errorTitle = if ($script:failedRetryAction -eq 'retry-missing') { '404 replay retry failed' } else { 'Failed replay action failed' }
        [System.Windows.Forms.MessageBox]::Show($form, $_.Exception.Message, $errorTitle, 'OK', 'Error') | Out-Null
    } finally {
        $form.UseWaitCursor = $false
        $process.Dispose()
    }
}

function Stop-FailedRetry {
    if ($null -eq $script:failedRetryProcess) {
        return
    }
    try {
        if (-not $script:failedRetryProcess.HasExited) {
            $script:failedRetryProcess.Kill()
            $script:failedRetryProcess.WaitForExit(3000) | Out-Null
        }
    } catch {
    } finally {
        $script:failedRetryProcess.Dispose()
        $script:failedRetryProcess = $null
    }
}

function Invoke-ReplayIgnoreRequest {
    param(
        [ValidateSet('GET', 'POST')]
        [string] $Method,
        [object] $Body = $null
    )
    $configPath = Join-Path $script:dataDirectory 'worker.json'
    if (-not (Test-Path -LiteralPath $configPath)) {
        throw 'Worker configuration is unavailable.'
    }
    $config = Get-Content -LiteralPath $configPath -Raw | ConvertFrom-Json
    $headers = @{ Authorization = 'Bearer ' + [string] $config.token }
    $uri = ([string] $config.baseUrl).TrimEnd('/') + '/replay-ignore-list'
    try {
        if ($Method -eq 'GET') {
            return Invoke-RestMethod -Method Get -Uri $uri -Headers $headers -TimeoutSec 15
        }
        $json = $Body | ConvertTo-Json -Compress
        return Invoke-RestMethod -Method Post -Uri $uri -Headers $headers -ContentType 'application/json' -Body $json -TimeoutSec 15
    } catch {
        $message = $_.Exception.Message
        if ($_.Exception.Response) {
            try {
                $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
                $details = $reader.ReadToEnd()
                $reader.Dispose()
                if (-not [string]::IsNullOrWhiteSpace($details)) {
                    $payload = $details | ConvertFrom-Json
                    if (-not [string]::IsNullOrWhiteSpace([string] $payload.error)) {
                        $message = [string] $payload.error
                    }
                }
            } catch {
            }
        }
        throw [System.InvalidOperationException]::new($message)
    }
}

function Set-ReplayIgnoreListItems {
    param(
        [System.Windows.Forms.ListView] $List,
        [object[]] $Entries
    )
    $List.BeginUpdate()
    try {
        $List.Items.Clear()
        foreach ($entry in @($Entries)) {
            $item = New-Object System.Windows.Forms.ListViewItem -ArgumentList ([string] $entry.filename)
            [void] $item.SubItems.Add([string] $entry.remoteId)
            [void] $item.SubItems.Add([string] $entry.discoveredAt)
            $item.Tag = [string] $entry.remoteId
            [void] $List.Items.Add($item)
        }
    } finally {
        $List.EndUpdate()
    }
}

function Show-ReplayIgnoreList([System.Windows.Forms.IWin32Window] $Owner) {
    $ignoreForm = New-Object System.Windows.Forms.Form
    $ignoreForm.Text = 'Replay ignore list'
    $ignoreForm.FormBorderStyle = 'FixedDialog'
    $ignoreForm.MaximizeBox = $false
    $ignoreForm.MinimizeBox = $false
    $ignoreForm.StartPosition = 'CenterParent'
    $ignoreForm.BackColor = $background
    $ignoreForm.ForeColor = $textColor
    $ignoreForm.Font = New-Object System.Drawing.Font('Segoe UI', 10)
    $ignoreForm.ClientSize = New-Object System.Drawing.Size(650, 365)

    $entryLabel = New-Object System.Windows.Forms.Label
    $entryLabel.Text = 'Replay ID or exact filename:'
    $entryLabel.ForeColor = $muted
    $entryLabel.Location = New-Object System.Drawing.Point(18, 17)
    $entryLabel.Size = New-Object System.Drawing.Size(205, 23)
    $ignoreForm.Controls.Add($entryLabel)

    $entryInput = New-Object System.Windows.Forms.TextBox
    $entryInput.Location = New-Object System.Drawing.Point(18, 42)
    $entryInput.Size = New-Object System.Drawing.Size(500, 28)
    $ignoreForm.Controls.Add($entryInput)

    $addButton = New-Object System.Windows.Forms.Button
    $addButton.Text = 'Add'
    $addButton.Location = New-Object System.Drawing.Point(530, 40)
    $addButton.Size = New-Object System.Drawing.Size(100, 32)
    $addButton.FlatStyle = 'Flat'
    $addButton.BackColor = $success
    $addButton.ForeColor = [System.Drawing.Color]::FromArgb(7, 17, 23)
    $ignoreForm.Controls.Add($addButton)

    $ignoredList = New-Object System.Windows.Forms.ListView
    $ignoredList.Location = New-Object System.Drawing.Point(18, 88)
    $ignoredList.Size = New-Object System.Drawing.Size(612, 215)
    $ignoredList.View = 'Details'
    $ignoredList.FullRowSelect = $true
    $ignoredList.MultiSelect = $false
    $ignoredList.GridLines = $true
    $ignoredList.BackColor = [System.Drawing.Color]::FromArgb(8, 14, 22)
    $ignoredList.ForeColor = $textColor
    [void] $ignoredList.Columns.Add('Filename', 330)
    [void] $ignoredList.Columns.Add('Replay ID', 145)
    [void] $ignoredList.Columns.Add('Discovered UTC', 132)
    $ignoreForm.Controls.Add($ignoredList)

    $removeButton = New-Object System.Windows.Forms.Button
    $removeButton.Text = 'Remove selected'
    $removeButton.Location = New-Object System.Drawing.Point(369, 316)
    $removeButton.Size = New-Object System.Drawing.Size(150, 34)
    $removeButton.FlatStyle = 'Flat'
    $removeButton.BackColor = $panelColor
    $removeButton.ForeColor = $danger
    $ignoreForm.Controls.Add($removeButton)

    $closeButton = New-Object System.Windows.Forms.Button
    $closeButton.Text = 'Close'
    $closeButton.Location = New-Object System.Drawing.Point(530, 316)
    $closeButton.Size = New-Object System.Drawing.Size(100, 34)
    $closeButton.FlatStyle = 'Flat'
    $closeButton.BackColor = $panelColor
    $closeButton.ForeColor = $textColor
    $ignoreForm.Controls.Add($closeButton)
    $ignoreForm.CancelButton = $closeButton

    $reloadList = {
        $response = Invoke-ReplayIgnoreRequest -Method GET
        Set-ReplayIgnoreListItems -List $ignoredList -Entries @($response.ignored)
    }.GetNewClosure()

    $addButton.Add_Click({
        $identifier = $entryInput.Text.Trim()
        if ([string]::IsNullOrWhiteSpace($identifier)) {
            [System.Windows.Forms.MessageBox]::Show($ignoreForm, 'Enter a replay ID or exact filename.', 'Replay ignore list', 'OK', 'Warning') | Out-Null
            return
        }
        try {
            $response = Invoke-ReplayIgnoreRequest -Method POST -Body @{ action = 'add'; identifier = $identifier }
            Set-ReplayIgnoreListItems -List $ignoredList -Entries @($response.ignored)
            $entryInput.Clear()
        } catch {
            [System.Windows.Forms.MessageBox]::Show($ignoreForm, $_.Exception.Message, 'Could not ignore replay', 'OK', 'Error') | Out-Null
        }
    }.GetNewClosure())

    $removeButton.Add_Click({
        if ($ignoredList.SelectedItems.Count -lt 1) {
            [System.Windows.Forms.MessageBox]::Show($ignoreForm, 'Select an ignored replay first.', 'Replay ignore list', 'OK', 'Warning') | Out-Null
            return
        }
        try {
            $remoteId = [string] $ignoredList.SelectedItems[0].Tag
            $response = Invoke-ReplayIgnoreRequest -Method POST -Body @{ action = 'remove'; remoteId = $remoteId }
            Set-ReplayIgnoreListItems -List $ignoredList -Entries @($response.ignored)
        } catch {
            [System.Windows.Forms.MessageBox]::Show($ignoreForm, $_.Exception.Message, 'Could not restore replay', 'OK', 'Error') | Out-Null
        }
    }.GetNewClosure())
    $closeButton.Add_Click({ $ignoreForm.Close() }.GetNewClosure())

    try {
        & $reloadList
        [void] $ignoreForm.ShowDialog($Owner)
    } catch {
        [System.Windows.Forms.MessageBox]::Show($Owner, $_.Exception.Message, 'Could not open replay ignore list', 'OK', 'Error') | Out-Null
    } finally {
        $ignoreForm.Dispose()
    }
}

function Normalize-WorkerServerUrl([string] $Value) {
    $normalized = ([string] $Value).Trim().TrimEnd('/')
    if (-not [string]::IsNullOrWhiteSpace($script:legacyWorkerServerUrl) -and $normalized -ieq $script:legacyWorkerServerUrl) {
        return $script:localWorkerServerUrl
    }
    $serverUri = $null
    if ([string]::IsNullOrWhiteSpace($normalized) -or
        -not [Uri]::TryCreate($normalized, [UriKind]::Absolute, [ref] $serverUri) -or
        ($serverUri.Scheme -ne 'https' -and -not ($serverUri.Scheme -eq 'http' -and $serverUri.IsLoopback)) -or
        -not [string]::IsNullOrWhiteSpace($serverUri.UserInfo) -or
        [string]::IsNullOrWhiteSpace($serverUri.Host) -or
        -not [string]::IsNullOrWhiteSpace($serverUri.Query) -or
        -not [string]::IsNullOrWhiteSpace($serverUri.Fragment)) {
        throw 'Enter an HTTPS server URL (HTTP is allowed for loopback only), without credentials, a query, or a fragment.'
    }
    return $normalized
}

function Test-WorkerServerConnection([string] $BaseUrl, [string] $Token) {
    $normalizedUrl = Normalize-WorkerServerUrl $BaseUrl
    $normalizedToken = ([string] $Token).Trim()
    if ([string]::IsNullOrWhiteSpace($normalizedToken)) {
        throw 'Worker token is required.'
    }
    $headers = @{ Authorization = 'Bearer ' + $normalizedToken }
    $response = Invoke-RestMethod -Uri ($normalizedUrl + '/status') -Headers $headers -TimeoutSec 10
    if ($null -eq $response.queue -or $null -eq $response.queue.statsByGameVersion) {
        throw 'Server responded without queue statistics.'
    }
    return $response
}

function Save-WorkerServerConfig([string] $BaseUrl, [string] $Token) {
    $normalizedUrl = Normalize-WorkerServerUrl $BaseUrl
    $normalizedToken = ([string] $Token).Trim()
    if ([string]::IsNullOrWhiteSpace($normalizedToken)) {
        throw 'Worker token is required.'
    }
    $configPath = Join-Path $script:dataDirectory 'worker.json'
    if (Test-Path -LiteralPath $configPath) {
        try {
            $config = Get-Content -LiteralPath $configPath -Raw | ConvertFrom-Json
        } catch {
            throw 'The existing worker configuration is not valid JSON.'
        }
    } else {
        $config = [pscustomobject]@{}
    }
    foreach ($entry in @{ baseUrl = $normalizedUrl; token = $normalizedToken }.GetEnumerator()) {
        if ($null -ne $config.PSObject.Properties[$entry.Key]) {
            $config.($entry.Key) = $entry.Value
        } else {
            $config | Add-Member -NotePropertyName $entry.Key -NotePropertyValue $entry.Value
        }
    }
    if (-not (Test-Path -LiteralPath $script:dataDirectory)) {
        New-Item -ItemType Directory -Path $script:dataDirectory -Force | Out-Null
    }
    $temporaryPath = $configPath + '.tmp'
    try {
        $configJson = $config | ConvertTo-Json -Depth 10
        [IO.File]::WriteAllText($temporaryPath, $configJson, (New-Object Text.UTF8Encoding($false)))
        if (Test-Path -LiteralPath $configPath) {
            Move-Item -LiteralPath $temporaryPath -Destination $configPath -Force
        } else {
            [System.IO.File]::Move($temporaryPath, $configPath)
        }
    } finally {
        Remove-Item -LiteralPath $temporaryPath -Force -ErrorAction SilentlyContinue
    }
}

function Update-LegacyWorkerServerConfig {
    $configPath = Join-Path $script:dataDirectory 'worker.json'
    if (-not (Test-Path -LiteralPath $configPath)) {
        return
    }
    try {
        $config = Get-Content -LiteralPath $configPath -Raw | ConvertFrom-Json
        $configuredUrl = ([string] $config.baseUrl).Trim().TrimEnd('/')
        if (-not [string]::IsNullOrWhiteSpace($script:legacyWorkerServerUrl) -and $configuredUrl -ieq $script:legacyWorkerServerUrl) {
            Save-WorkerServerConfig -BaseUrl $script:localWorkerServerUrl -Token ([string] $config.token)
            Write-AnalyzerActivity ("Migrated legacy worker server to {0}." -f $script:localWorkerServerUrl)
        }
    } catch {
        Write-AnalyzerActivity ("Could not migrate legacy worker server setting: {0}" -f $_.Exception.Message)
    }
}

Update-LegacyWorkerServerConfig

function New-AnalyzerBackup([string] $Destination) {
    $temporary = Join-Path ([IO.Path]::GetTempPath()) ('maway-analyzer-backup-' + [guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Path $temporary -Force | Out-Null
    try {
        $files = @()
        if (Test-Path -LiteralPath $script:settingsPath) {
            Copy-Item -LiteralPath $script:settingsPath -Destination (Join-Path $temporary 'interface-settings.json') -Force
            $files += 'interface-settings.json'
        }
        $databaseSnapshot = Join-Path $temporary 'analyzer-statistics.sqlite'
        $output = & $script:nodePath --no-warnings $script:statisticsStorePath ('--data-dir=' + $script:dataDirectory) ('--backup=' + $databaseSnapshot) 2>&1
        if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $databaseSnapshot)) { throw (($output | Out-String).Trim()) }
        $files += 'analyzer-statistics.sqlite'
        $manifestFiles = @($files | ForEach-Object {
            $path = Join-Path $temporary $_
            @{ name = $_; sha256 = (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant(); bytes = (Get-Item -LiteralPath $path).Length }
        })
        @{ schemaVersion = 1; appVersion = $script:appVersion; createdAt = [DateTime]::UtcNow.ToString('o'); secretsIncluded = $false; files = $manifestFiles } |
            ConvertTo-Json -Depth 6 | Set-Content -LiteralPath (Join-Path $temporary 'manifest.json') -Encoding UTF8
        if (Test-Path -LiteralPath $Destination) { Remove-Item -LiteralPath $Destination -Force }
        [IO.Compression.ZipFile]::CreateFromDirectory($temporary, $Destination, [IO.Compression.CompressionLevel]::Optimal, $false)
    } finally {
        Remove-Item -LiteralPath $temporary -Recurse -Force -ErrorAction SilentlyContinue
    }
}

function Restore-AnalyzerBackup([string] $ArchivePath) {
    $temporary = Join-Path ([IO.Path]::GetTempPath()) ('maway-analyzer-restore-' + [guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Path $temporary -Force | Out-Null
    try {
        $archive = [IO.Compression.ZipFile]::OpenRead($ArchivePath)
        try {
            foreach ($entry in $archive.Entries) {
                if ([string]::IsNullOrWhiteSpace($entry.Name) -or $entry.FullName -ne $entry.Name -or $entry.Name -notin @('manifest.json','interface-settings.json','analyzer-statistics.sqlite')) {
                    throw "Backup contains an unsafe or unexpected entry: $($entry.FullName)"
                }
            }
        } finally { $archive.Dispose() }
        [IO.Compression.ZipFile]::ExtractToDirectory($ArchivePath, $temporary)
        $manifestPath = Join-Path $temporary 'manifest.json'
        if (-not (Test-Path -LiteralPath $manifestPath)) { throw 'Backup manifest is missing.' }
        $manifest = Get-Content -LiteralPath $manifestPath -Raw | ConvertFrom-Json
        if ([int] $manifest.schemaVersion -ne 1) { throw 'Backup schema is not supported.' }
        $manifestFileNames = @($manifest.files | ForEach-Object { [string] $_.name })
        if ($manifestFileNames -notcontains 'analyzer-statistics.sqlite') { throw 'Backup statistics database is missing from the manifest.' }
        if (@($manifestFileNames | Sort-Object -Unique).Count -ne $manifestFileNames.Count) { throw 'Backup manifest contains duplicate file entries.' }
        foreach ($file in @($manifest.files)) {
            if ([string] $file.name -notin @('interface-settings.json','analyzer-statistics.sqlite')) { throw 'Backup manifest contains an unexpected file.' }
            $path = Join-Path $temporary ([string] $file.name)
            if (-not (Test-Path -LiteralPath $path) -or (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant() -ne [string] $file.sha256) { throw "Backup hash validation failed: $($file.name)" }
        }
        $databasePath = Join-Path $temporary 'analyzer-statistics.sqlite'
        $validation = & $script:nodePath --no-warnings $script:statisticsStorePath ('--check-db=' + $databasePath) 2>&1
        if ($LASTEXITCODE -ne 0 -or -not [bool] (($validation | Out-String).Trim() | ConvertFrom-Json).valid) { throw 'Backup statistics database failed its integrity check.' }
        $safetyDirectory = Join-Path $script:dataDirectory ('restore-safety-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
        New-Item -ItemType Directory -Path $safetyDirectory -Force | Out-Null
        $previousAutomaticEnabled = $script:automaticEnabled
        $hadSettings = Test-Path -LiteralPath $script:settingsPath
        $liveDatabasePath = Join-Path $script:dataDirectory 'analyzer-statistics.sqlite'
        $safetyDatabasePath = Join-Path $safetyDirectory 'analyzer-statistics.sqlite'
        Stop-ManualWorker
        try {
            if ($hadSettings) { Copy-Item -LiteralPath $script:settingsPath -Destination (Join-Path $safetyDirectory 'interface-settings.json') -Force }
            $safetyOutput = & $script:nodePath --no-warnings $script:statisticsStorePath ('--data-dir=' + $script:dataDirectory) ('--backup=' + $safetyDatabasePath) 2>&1
            if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $safetyDatabasePath)) { throw "Could not create the pre-restore safety snapshot: $($safetyOutput | Out-String)" }
            $restoredSettings = Join-Path $temporary 'interface-settings.json'
            if (Test-Path -LiteralPath $restoredSettings) { Copy-Item -LiteralPath $restoredSettings -Destination $script:settingsPath -Force }
            Remove-Item -LiteralPath ($liveDatabasePath + '-wal'), ($liveDatabasePath + '-shm') -Force -ErrorAction SilentlyContinue
            Copy-Item -LiteralPath $databasePath -Destination $liveDatabasePath -Force
            $restoredInterfaceSettings = Get-InterfaceSettings
            if ($null -ne $restoredInterfaceSettings -and $null -ne $restoredInterfaceSettings.automaticEnabled) {
                $script:automaticEnabled = [bool] $restoredInterfaceSettings.automaticEnabled
            }
        } catch {
            Remove-Item -LiteralPath ($liveDatabasePath + '-wal'), ($liveDatabasePath + '-shm') -Force -ErrorAction SilentlyContinue
            if (Test-Path -LiteralPath $safetyDatabasePath) { Copy-Item -LiteralPath $safetyDatabasePath -Destination $liveDatabasePath -Force }
            $safetySettingsPath = Join-Path $safetyDirectory 'interface-settings.json'
            if (Test-Path -LiteralPath $safetySettingsPath) {
                Copy-Item -LiteralPath $safetySettingsPath -Destination $script:settingsPath -Force
            } elseif (-not $hadSettings) {
                Remove-Item -LiteralPath $script:settingsPath -Force -ErrorAction SilentlyContinue
            }
            $script:automaticEnabled = $previousAutomaticEnabled
            Start-AutomaticWorkerIfNeeded
            throw
        }
        Start-AutomaticWorkerIfNeeded
        return $safetyDirectory
    } finally {
        Remove-Item -LiteralPath $temporary -Recurse -Force -ErrorAction SilentlyContinue
    }
}

function Show-BackupRestoreDialog([System.Windows.Forms.IWin32Window] $Owner) {
    $choice = [System.Windows.Forms.MessageBox]::Show($Owner, "Yes: create a backup.`r`nNo: restore a backup.`r`n`r`nBackups include settings and statistics. Worker tokens are never included.", 'Backup / restore', 'YesNoCancel', 'Question')
    try {
        if ($choice -eq [System.Windows.Forms.DialogResult]::Yes) {
            $dialog = New-Object System.Windows.Forms.SaveFileDialog
            try {
                $dialog.Filter = 'Analyzer backup (*.zip)|*.zip'
                $dialog.FileName = 'MaWay2000-Analyzer-' + (Get-Date -Format 'yyyyMMdd-HHmm') + '.zip'
                if ($dialog.ShowDialog($Owner) -eq [System.Windows.Forms.DialogResult]::OK) {
                    New-AnalyzerBackup $dialog.FileName
                    [System.Windows.Forms.MessageBox]::Show($Owner, 'Backup created and verified.', 'Backup complete', 'OK', 'Information') | Out-Null
                }
            } finally { $dialog.Dispose() }
        } elseif ($choice -eq [System.Windows.Forms.DialogResult]::No) {
            $dialog = New-Object System.Windows.Forms.OpenFileDialog
            try {
                $dialog.Filter = 'Analyzer backup (*.zip)|*.zip'
                if ($dialog.ShowDialog($Owner) -eq [System.Windows.Forms.DialogResult]::OK) {
                    $confirm = [System.Windows.Forms.MessageBox]::Show($Owner, 'Restore settings and statistics from this backup? Current files will be copied to a safety folder first.', 'Confirm restore', 'YesNo', 'Warning')
                    if ($confirm -eq [System.Windows.Forms.DialogResult]::Yes) {
                        $safety = Restore-AnalyzerBackup $dialog.FileName
                        [System.Windows.Forms.MessageBox]::Show($Owner, "Restore completed. Previous files: $safety", 'Restore complete', 'OK', 'Information') | Out-Null
                    }
                }
            } finally { $dialog.Dispose() }
        }
    } catch {
        [System.Windows.Forms.MessageBox]::Show($Owner, $_.Exception.Message, 'Backup / restore failed', 'OK', 'Error') | Out-Null
    }
}

function Protect-DiagnosticText([string] $Text, [string[]] $Secrets = @()) {
    $protected = [string] $Text
    foreach ($secret in @($Secrets)) {
        if (-not [string]::IsNullOrWhiteSpace($secret)) { $protected = $protected.Replace($secret, '[REDACTED]') }
    }
    $protected = [regex]::Replace($protected, '(?i)(Authorization\s*[:=]\s*Bearer\s+)[^\s"'',}]+', '$1[REDACTED]')
    $protected = [regex]::Replace($protected, '(?i)("token"\s*:\s*")[^"]*(")', '$1[REDACTED]$2')
    return $protected
}

function Get-AnalyzerDiagnostics {
    $generatedAt = [DateTime]::UtcNow.ToString('o')
    $configPath = Join-Path $script:dataDirectory 'worker.json'
    $workerConfig = $null
    $configError = $null
    if (Test-Path -LiteralPath $configPath) {
        try { $workerConfig = Get-Content -LiteralPath $configPath -Raw | ConvertFrom-Json } catch { $configError = $_.Exception.Message }
    } else {
        $configError = 'Worker configuration file is missing.'
    }
    $token = if ($null -ne $workerConfig) { [string] $workerConfig.token } else { '' }
    $secrets = @($token) | Where-Object { -not [string]::IsNullOrWhiteSpace($_) }
    $serverUrl = if ($null -ne $workerConfig) { ([string] $workerConfig.baseUrl).TrimEnd('/') } else { '' }

    $api = [ordered]@{ reachable = $false; latencyMs = $null; error = $configError }
    $queue = $null
    $collector = $null
    $storage = $null
    if ($null -ne $workerConfig -and -not [string]::IsNullOrWhiteSpace($serverUrl) -and -not [string]::IsNullOrWhiteSpace($token)) {
        $timer = [Diagnostics.Stopwatch]::StartNew()
        try {
            $response = Invoke-RestMethod -Uri ($serverUrl + '/status') -Headers @{ Authorization = 'Bearer ' + $token } -TimeoutSec 15
            $timer.Stop()
            $api.reachable = $true
            $api.latencyMs = $timer.ElapsedMilliseconds
            $api.error = $null
            if ($null -ne $response.queue) {
                $versionNames = @()
                if ($null -ne $response.queue.displayStatsByGameVersion) { $versionNames = @($response.queue.displayStatsByGameVersion.PSObject.Properties.Name) }
                $queue = [ordered]@{
                    total = [int] $response.queue.total
                    pending = [int] $response.queue.pending
                    completed = [int] $response.queue.completed
                    retryableFailed = [int] $response.queue.retryableFailed
                    terminalFailed = [int] $response.queue.terminalFailed
                    excluded = [int] $response.queue.excluded
                    versions = $versionNames
                }
            }
            if ($null -ne $response.collector) {
                $collector = [ordered]@{
                    healthy = [bool] $response.collector.healthy
                    stale = [bool] $response.collector.stale
                    paused = [bool] $response.collector.paused
                    status = [string] $response.collector.status
                    updatedAt = [string] $response.collector.updatedAt
                    lastSuccessAt = [string] $response.collector.lastSuccessAt
                    error = Protect-DiagnosticText ([string] $response.collector.error) $secrets
                }
            }
            if ($null -ne $response.storage) {
                $storage = [ordered]@{
                    available = [bool] $response.storage.available
                    writable = [bool] $response.storage.writable
                    freeGb = [math]::Round(([double] $response.storage.freeBytes / 1GB), 2)
                    totalGb = [math]::Round(([double] $response.storage.totalBytes / 1GB), 2)
                    usedPercent = [math]::Round([double] $response.storage.usedPercent, 2)
                }
            }
        } catch {
            $timer.Stop()
            $api.latencyMs = $timer.ElapsedMilliseconds
            $api.error = Protect-DiagnosticText $_.Exception.Message $secrets
        }
    }

    $statistics = [ordered]@{ available = $false; integrity = $false; error = $null }
    $databasePath = Join-Path $script:dataDirectory 'analyzer-statistics.sqlite'
    if (Test-Path -LiteralPath $databasePath) {
        try {
            $databaseCheck = & $script:nodePath --no-warnings $script:statisticsStorePath ('--check-db=' + $databasePath) 2>&1
            if ($LASTEXITCODE -ne 0) { throw (($databaseCheck | Out-String).Trim()) }
            $databaseResult = (($databaseCheck | Out-String).Trim() | ConvertFrom-Json)
            $statistics.available = $true
            $statistics.integrity = [bool] $databaseResult.valid
            $statistics.bytes = (Get-Item -LiteralPath $databasePath).Length
        } catch { $statistics.error = Protect-DiagnosticText $_.Exception.Message $secrets }
    } else {
        $statistics.error = 'Statistics database is missing.'
    }

    $compatibility = [ordered]@{ valid = $false; schemaVersion = $null; profiles = 0; unmappedQueueVersions = @(); error = $null }
    try {
        $map = Get-Content -LiteralPath $script:compatibilityMapPath -Raw | ConvertFrom-Json
        if ([int] $map.schemaVersion -ne 1 -or @($map.profiles).Count -lt 1) { throw 'Compatibility map schema or profiles are invalid.' }
        foreach ($profile in @($map.profiles)) {
            if ([string]::IsNullOrWhiteSpace([string] $profile.id)) { throw 'Compatibility profile ID is missing.' }
            foreach ($pattern in @($profile.versionPatterns | Where-Object { -not [string]::IsNullOrWhiteSpace([string] $_) })) { [void] [regex]::new([string] $pattern) }
        }
        $unmapped = @()
        foreach ($version in @($queue.versions)) {
            $mapped = $false
            foreach ($profile in @($map.profiles)) {
                if (@($profile.exactVersions) -contains $version) { $mapped = $true; break }
                foreach ($pattern in @($profile.versionPatterns | Where-Object { -not [string]::IsNullOrWhiteSpace([string] $_) })) { if ($version -match [string] $pattern) { $mapped = $true; break } }
                if ($mapped) { break }
            }
            if (-not $mapped) { $unmapped += $version }
        }
        $compatibility.valid = $true
        $compatibility.schemaVersion = [int] $map.schemaVersion
        $compatibility.profiles = @($map.profiles).Count
        $compatibility.unmappedQueueVersions = @($unmapped)
    } catch { $compatibility.error = Protect-DiagnosticText $_.Exception.Message $secrets }

    $files = @($script:trackedSoftwareFiles | ForEach-Object {
        $exists = Test-Path -LiteralPath $_.path
        [ordered]@{
            name = [string] $_.name
            exists = $exists
            bytes = if ($exists) { (Get-Item -LiteralPath $_.path).Length } else { $null }
            sha256 = if ($exists) { (Get-FileHash -LiteralPath $_.path -Algorithm SHA256).Hash.ToLowerInvariant() } else { $null }
        }
    })

    $processes = @()
    try {
        $processes = @(Get-CimInstance Win32_Process -ErrorAction Stop | Where-Object {
            $_.Name -in @('powershell.exe','pwsh.exe','node.exe','warzone2100.exe') -and
            ($_.CommandLine -like '*replay-analyzer-gui.ps1*' -or $_.CommandLine -like '*replay-worker.mjs*' -or $_.CommandLine -like '*analyze-replay-outcome.mjs*' -or $_.CommandLine -like '*--loadreplay*')
        } | ForEach-Object {
            [ordered]@{
                pid = [int] $_.ProcessId
                parentPid = [int] $_.ParentProcessId
                name = [string] $_.Name
                role = if ($_.CommandLine -like '*replay-worker.mjs*') { 'worker' } elseif ($_.CommandLine -like '*analyze-replay-outcome.mjs*') { 'analysis' } elseif ($_.Name -eq 'warzone2100.exe') { 'engine' } else { 'gui' }
            }
        })
    } catch {
        $processes = @([ordered]@{ error = Protect-DiagnosticText $_.Exception.Message $secrets })
    }

    $workerProgress = @(1..4 | ForEach-Object {
        $progress = Read-AnalyzerProgress $_
        [ordered]@{
            workerId = $_
            state = if ($null -ne $progress) { [string] $progress.state } else { 'missing' }
            matchId = if ($null -ne $progress -and $null -ne $progress.matchId) { [int64] $progress.matchId } else { $null }
            updatedAt = if ($null -ne $progress) { [string] $progress.updatedAt } else { $null }
        }
    })

    $recentErrors = @()
    if (Test-Path -LiteralPath $script:logPath) {
        $recentErrors = @(Get-Content -LiteralPath $script:logPath -Tail 1000 -ErrorAction SilentlyContinue |
            Where-Object { $_ -match '(?i)(error|failed|timeout|cannot reach|warning|deferred|stuck|malformed|mismatch)' } |
            Select-Object -Last 25 |
            ForEach-Object { Protect-DiagnosticText $_ $secrets })
    }

    return [ordered]@{
        reportVersion = 1
        generatedAt = $generatedAt
        analyzer = [ordered]@{ appVersion = $script:appVersion; replayAnalyzerVersion = $script:analyzerVersion; powershell = [string] $PSVersionTable.PSVersion }
        server = [ordered]@{ url = $serverUrl; tokenConfigured = -not [string]::IsNullOrWhiteSpace($token); api = $api }
        queue = $queue
        collector = $collector
        storage = $storage
        statistics = $statistics
        compatibility = $compatibility
        files = $files
        processes = $processes
        workers = $workerProgress
        recentErrors = $recentErrors
    }
}

function Show-DiagnosticsDialog([System.Windows.Forms.IWin32Window] $Owner) {
    try {
        [System.Windows.Forms.Cursor]::Current = [System.Windows.Forms.Cursors]::WaitCursor
        $report = Get-AnalyzerDiagnostics
        $reportJson = Protect-DiagnosticText ($report | ConvertTo-Json -Depth 10) @()
    } catch {
        [System.Windows.Forms.MessageBox]::Show($Owner, $_.Exception.Message, 'Diagnostics failed', 'OK', 'Error') | Out-Null
        return
    } finally {
        [System.Windows.Forms.Cursor]::Current = [System.Windows.Forms.Cursors]::Default
    }
    $diagnosticsForm = New-Object System.Windows.Forms.Form
    $diagnosticsForm.Text = 'Analyzer diagnostics'
    $diagnosticsForm.StartPosition = 'CenterParent'
    $diagnosticsForm.ClientSize = New-Object System.Drawing.Size(820, 620)
    $diagnosticsForm.MinimumSize = New-Object System.Drawing.Size(700, 500)
    $diagnosticsForm.BackColor = $background
    $diagnosticsForm.ForeColor = $textColor
    $reportBox = New-Object System.Windows.Forms.RichTextBox
    $reportBox.Location = New-Object System.Drawing.Point(16, 16)
    $reportBox.Size = New-Object System.Drawing.Size(788, 542)
    $reportBox.Anchor = 'Top, Bottom, Left, Right'
    $reportBox.ReadOnly = $true
    $reportBox.WordWrap = $false
    $reportBox.ScrollBars = 'Both'
    $reportBox.BackColor = [System.Drawing.Color]::FromArgb(8, 14, 22)
    $reportBox.ForeColor = $textColor
    $reportBox.Font = New-Object System.Drawing.Font('Consolas', 9)
    $reportBox.Text = $reportJson
    $diagnosticsForm.Controls.Add($reportBox)
    $copyButton = New-Object System.Windows.Forms.Button
    $copyButton.Text = 'Copy'
    $copyButton.Location = New-Object System.Drawing.Point(16, 572)
    $copyButton.Size = New-Object System.Drawing.Size(90, 32)
    $copyButton.Anchor = 'Bottom, Left'
    $copyButton.Add_Click({ [System.Windows.Forms.Clipboard]::SetText($reportJson) }.GetNewClosure())
    $diagnosticsForm.Controls.Add($copyButton)
    $saveButton = New-Object System.Windows.Forms.Button
    $saveButton.Text = 'Save report'
    $saveButton.Location = New-Object System.Drawing.Point(116, 572)
    $saveButton.Size = New-Object System.Drawing.Size(110, 32)
    $saveButton.Anchor = 'Bottom, Left'
    $saveButton.Add_Click({
        $dialog = New-Object System.Windows.Forms.SaveFileDialog
        try {
            $dialog.Filter = 'JSON report (*.json)|*.json'
            $dialog.FileName = 'MaWay2000-diagnostics-' + (Get-Date -Format 'yyyyMMdd-HHmm') + '.json'
            if ($dialog.ShowDialog($diagnosticsForm) -eq [System.Windows.Forms.DialogResult]::OK) { [IO.File]::WriteAllText($dialog.FileName, $reportJson, (New-Object Text.UTF8Encoding($false))) }
        } finally { $dialog.Dispose() }
    }.GetNewClosure())
    $diagnosticsForm.Controls.Add($saveButton)
    $closeButton = New-Object System.Windows.Forms.Button
    $closeButton.Text = 'Close'
    $closeButton.Location = New-Object System.Drawing.Point(714, 572)
    $closeButton.Size = New-Object System.Drawing.Size(90, 32)
    $closeButton.Anchor = 'Bottom, Right'
    $closeButton.DialogResult = [System.Windows.Forms.DialogResult]::OK
    $diagnosticsForm.Controls.Add($closeButton)
    $diagnosticsForm.AcceptButton = $closeButton
    $diagnosticsForm.CancelButton = $closeButton
    [void] $diagnosticsForm.ShowDialog($Owner)
    $diagnosticsForm.Dispose()
}

function Write-AnalyzerReportCsv([string] $Path, [object[]] $Rows, [string[]] $Secrets) {
    $text = if (@($Rows).Count -gt 0) { (@($Rows) | ConvertTo-Csv -NoTypeInformation) -join "`r`n" } else { '' }
    $text = Protect-DiagnosticText $text $Secrets
    [IO.File]::WriteAllText($Path, $text, (New-Object Text.UTF8Encoding($false)))
}

function New-AnalyzerReport([string] $Destination) {
    $temporary = Join-Path ([IO.Path]::GetTempPath()) ('maway-analyzer-report-' + [guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Path $temporary -Force | Out-Null
    try {
        $config = Get-Content -LiteralPath (Join-Path $script:dataDirectory 'worker.json') -Raw | ConvertFrom-Json
        $token = [string] $config.token
        $secrets = @($token) | Where-Object { -not [string]::IsNullOrWhiteSpace($_) }
        $baseUrl = ([string] $config.baseUrl).TrimEnd('/')
        $headers = @{ Authorization = 'Bearer ' + $token }
        $sections = [ordered]@{}
        $sectionErrors = [ordered]@{}
        $sections.diagnostics = Get-AnalyzerDiagnostics
        foreach ($request in @(
            @{ name = 'status'; uri = $baseUrl + '/status'; timeout = 15 },
            @{ name = 'failures'; uri = $baseUrl + '/failed-replays?limit=500'; timeout = 30 },
            @{ name = 'queueItems'; uri = $baseUrl + '/queue-items?limit=500&state=all'; timeout = 30 },
            @{ name = 'archiveHealth'; uri = $baseUrl + '/archive-health'; timeout = 60 }
        )) {
            try { $sections[$request.name] = Invoke-RestMethod -Uri $request.uri -Headers $headers -TimeoutSec $request.timeout }
            catch { $sectionErrors[$request.name] = Protect-DiagnosticText $_.Exception.Message $secrets }
        }
        try {
            $statisticsOutput = & $script:nodePath --no-warnings $script:statisticsStorePath ('--data-dir=' + $script:dataDirectory) '--days=9999' 2>&1
            if ($LASTEXITCODE -ne 0) { throw (($statisticsOutput | Out-String).Trim()) }
            $sections.statistics = (($statisticsOutput | Out-String).Trim() | ConvertFrom-Json)
        } catch { $sectionErrors.statistics = Protect-DiagnosticText $_.Exception.Message $secrets }

        $report = [ordered]@{
            schemaVersion = 1
            generatedAt = [DateTime]::UtcNow.ToString('o')
            appVersion = $script:appVersion
            secretsIncluded = $false
            sections = $sections
            sectionErrors = $sectionErrors
        }
        $reportJson = Protect-DiagnosticText ($report | ConvertTo-Json -Depth 15) $secrets
        [IO.File]::WriteAllText((Join-Path $temporary 'report.json'), $reportJson, (New-Object Text.UTF8Encoding($false)))

        $statistics = $sections.statistics
        Write-AnalyzerReportCsv -Path (Join-Path $temporary 'daily-statistics.csv') -Rows @($statistics.rows | ForEach-Object {
            [pscustomobject]@{ Date = $_.Date; Done = $_.Done; NotDone = $_.NotDone; Recovered = $_.Recovered; Retries = $_.Retry; WorkerErrors = $_.WorkerError }
        }) -Secrets $secrets
        Write-AnalyzerReportCsv -Path (Join-Path $temporary 'error-groups.csv') -Rows @($statistics.errorGroups | ForEach-Object {
            [pscustomobject]@{ Category = $_.Category; Code = $_.Code; Count = $_.Count; LatestError = $_.LatestError }
        }) -Secrets $secrets
        Write-AnalyzerReportCsv -Path (Join-Path $temporary 'failed-replays.csv') -Rows @($sections.failures.failedReplays | ForEach-Object {
            [pscustomobject]@{ MatchId = $_.matchId; Source = $_.source; Map = $_.map; Version = $_.gameVersion; Attempts = $_.attempts; Recoverable = $_.recoverable; UpdatedAt = $_.updatedAt; Error = $_.error }
        }) -Secrets $secrets
        Write-AnalyzerReportCsv -Path (Join-Path $temporary 'queue-items.csv') -Rows @($sections.queueItems.items | ForEach-Object {
            [pscustomobject]@{ State = $_.state; MatchId = $_.matchId; Source = $_.source; Map = $_.map; SourceVersion = $_.sourceGameVersion; EngineProfile = $_.engineProfile; EngineExecutableVersion = $_.engineExecutableVersion; EngineReportedVersion = $_.gameVersion; EngineExecutableSha256 = $_.engineExecutableSha256; Attempts = $_.attempts; WorkerId = $_.workerId; UpdatedAt = $_.updatedAt; Filename = $_.filename }
        }) -Secrets $secrets
        Write-AnalyzerReportCsv -Path (Join-Path $temporary 'missing-archives.csv') -Rows @($sections.archiveHealth.missingReplays | ForEach-Object {
            [pscustomobject]@{ ReplayId = $_.replayId; Filename = $_.filename; CreatedAt = $_.createdAt; Restorable = $_.restorable }
        }) -Secrets $secrets

        $status = $sections.status
        $summaryRows = @(
            [pscustomobject]@{ Section = 'Queue'; Metric = 'Total'; Value = $status.queue.total },
            [pscustomobject]@{ Section = 'Queue'; Metric = 'Pending'; Value = $status.queue.pending },
            [pscustomobject]@{ Section = 'Queue'; Metric = 'Completed'; Value = $status.queue.completed },
            [pscustomobject]@{ Section = 'Queue'; Metric = 'Dead-letter'; Value = $status.queue.terminalFailed },
            [pscustomobject]@{ Section = 'Collector'; Metric = 'Healthy'; Value = $status.collector.healthy },
            [pscustomobject]@{ Section = 'Collector'; Metric = 'Status'; Value = $status.collector.status },
            [pscustomobject]@{ Section = 'Storage'; Metric = 'Available'; Value = $status.storage.available },
            [pscustomobject]@{ Section = 'Storage'; Metric = 'Writable'; Value = $status.storage.writable },
            [pscustomobject]@{ Section = 'Storage'; Metric = 'Free GB'; Value = [math]::Round(([double] $status.storage.freeBytes / 1GB), 2) },
            [pscustomobject]@{ Section = 'Archive'; Metric = 'Missing'; Value = $sections.archiveHealth.archive.missing }
        )
        Write-AnalyzerReportCsv -Path (Join-Path $temporary 'summary.csv') -Rows $summaryRows -Secrets $secrets

        foreach ($file in @(Get-ChildItem -LiteralPath $temporary -File)) {
            $contents = [string] (Get-Content -LiteralPath $file.FullName -Raw -ErrorAction SilentlyContinue)
            foreach ($secret in $secrets) { if ($contents.Contains($secret)) { throw "Secret scan failed for $($file.Name)." } }
        }
        $manifestFiles = @(Get-ChildItem -LiteralPath $temporary -File | ForEach-Object {
            [ordered]@{ name = $_.Name; bytes = $_.Length; sha256 = (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLowerInvariant() }
        })
        $manifestJson = [ordered]@{ schemaVersion = 1; generatedAt = [DateTime]::UtcNow.ToString('o'); appVersion = $script:appVersion; secretsIncluded = $false; files = $manifestFiles } | ConvertTo-Json -Depth 6
        [IO.File]::WriteAllText((Join-Path $temporary 'report-manifest.json'), $manifestJson, (New-Object Text.UTF8Encoding($false)))
        if (Test-Path -LiteralPath $Destination) { Remove-Item -LiteralPath $Destination -Force }
        [IO.Compression.ZipFile]::CreateFromDirectory($temporary, $Destination, [IO.Compression.CompressionLevel]::Optimal, $false)
        return $manifestFiles.Count + 1
    } finally {
        Remove-Item -LiteralPath $temporary -Recurse -Force -ErrorAction SilentlyContinue
    }
}

function Show-ExportReportDialog([System.Windows.Forms.IWin32Window] $Owner) {
    $dialog = New-Object System.Windows.Forms.SaveFileDialog
    try {
        $dialog.Filter = 'Analyzer report (*.zip)|*.zip'
        $dialog.FileName = 'MaWay2000-report-' + (Get-Date -Format 'yyyyMMdd-HHmm') + '.zip'
        if ($dialog.ShowDialog($Owner) -ne [System.Windows.Forms.DialogResult]::OK) { return }
        [System.Windows.Forms.Cursor]::Current = [System.Windows.Forms.Cursors]::WaitCursor
        $fileCount = New-AnalyzerReport -Destination $dialog.FileName
        [System.Windows.Forms.MessageBox]::Show($Owner, "Sanitized report created with $fileCount files.", 'Report exported', 'OK', 'Information') | Out-Null
    } catch {
        [System.Windows.Forms.MessageBox]::Show($Owner, $_.Exception.Message, 'Report export failed', 'OK', 'Error') | Out-Null
    } finally {
        [System.Windows.Forms.Cursor]::Current = [System.Windows.Forms.Cursors]::Default
        $dialog.Dispose()
    }
}

function Show-ServerSettings([System.Windows.Forms.IWin32Window] $Owner) {
    $configPath = Join-Path $script:dataDirectory 'worker.json'
    $config = if (Test-Path -LiteralPath $configPath) {
        try {
            Get-Content -LiteralPath $configPath -Raw | ConvertFrom-Json
        } catch {
            [System.Windows.Forms.MessageBox]::Show($Owner, 'The existing worker configuration is not valid JSON.', 'Server settings', 'OK', 'Error') | Out-Null
            return
        }
    } else {
        [pscustomobject]@{ baseUrl = ''; token = '' }
    }

    $serverForm = New-Object System.Windows.Forms.Form
    $serverForm.Text = 'Server settings'
    $serverForm.FormBorderStyle = 'FixedDialog'
    $serverForm.MaximizeBox = $false
    $serverForm.MinimizeBox = $false
    $serverForm.StartPosition = 'CenterParent'
    $serverForm.BackColor = $background
    $serverForm.ForeColor = $textColor
    $serverForm.Font = New-Object System.Drawing.Font('Segoe UI', 10)
    $serverForm.ClientSize = New-Object System.Drawing.Size(610, 285)

    $urlLabel = New-Object System.Windows.Forms.Label
    $urlLabel.Text = 'Worker server URL:'
    $urlLabel.ForeColor = $muted
    $urlLabel.Location = New-Object System.Drawing.Point(20, 18)
    $urlLabel.Size = New-Object System.Drawing.Size(200, 22)
    $serverForm.Controls.Add($urlLabel)

    $urlInput = New-Object System.Windows.Forms.TextBox
    $urlInput.Text = Normalize-WorkerServerUrl ([string] $config.baseUrl)
    $urlInput.Location = New-Object System.Drawing.Point(20, 43)
    $urlInput.Size = New-Object System.Drawing.Size(570, 28)
    $serverForm.Controls.Add($urlInput)

    $tokenLabel = New-Object System.Windows.Forms.Label
    $tokenLabel.Text = 'Worker token:'
    $tokenLabel.ForeColor = $muted
    $tokenLabel.Location = New-Object System.Drawing.Point(20, 84)
    $tokenLabel.Size = New-Object System.Drawing.Size(200, 22)
    $serverForm.Controls.Add($tokenLabel)

    $tokenInput = New-Object System.Windows.Forms.TextBox
    $tokenInput.Text = [string] $config.token
    $tokenInput.Location = New-Object System.Drawing.Point(20, 109)
    $tokenInput.Size = New-Object System.Drawing.Size(570, 28)
    $tokenInput.UseSystemPasswordChar = $true
    $tokenInput.MaxLength = 512
    $serverForm.Controls.Add($tokenInput)

    $showTokenInput = New-Object System.Windows.Forms.CheckBox
    $showTokenInput.Text = 'Show token'
    $showTokenInput.Location = New-Object System.Drawing.Point(20, 143)
    $showTokenInput.Size = New-Object System.Drawing.Size(120, 25)
    $showTokenInput.Add_CheckedChanged({ $tokenInput.UseSystemPasswordChar = -not $showTokenInput.Checked }.GetNewClosure())
    $serverForm.Controls.Add($showTokenInput)

    $restartLabel = New-Object System.Windows.Forms.Label
    $restartLabel.Text = 'Saved changes apply after restarting the analyzer workers.'
    $restartLabel.ForeColor = $muted
    $restartLabel.Location = New-Object System.Drawing.Point(20, 174)
    $restartLabel.Size = New-Object System.Drawing.Size(570, 22)
    $serverForm.Controls.Add($restartLabel)

    $statusLabel = New-Object System.Windows.Forms.Label
    $statusLabel.Text = ''
    $statusLabel.Location = New-Object System.Drawing.Point(20, 201)
    $statusLabel.Size = New-Object System.Drawing.Size(570, 22)
    $serverForm.Controls.Add($statusLabel)

    $testButton = New-Object System.Windows.Forms.Button
    $testButton.Text = 'Test connection'
    $testButton.Location = New-Object System.Drawing.Point(20, 235)
    $testButton.Size = New-Object System.Drawing.Size(140, 34)
    $testButton.FlatStyle = 'Flat'
    $testButton.BackColor = $panelColor
    $testButton.ForeColor = $primary
    $serverForm.Controls.Add($testButton)

    $saveButton = New-Object System.Windows.Forms.Button
    $saveButton.Text = 'Save'
    $saveButton.Location = New-Object System.Drawing.Point(390, 235)
    $saveButton.Size = New-Object System.Drawing.Size(95, 34)
    $saveButton.FlatStyle = 'Flat'
    $saveButton.FlatAppearance.BorderSize = 0
    $saveButton.BackColor = $success
    $saveButton.ForeColor = [System.Drawing.Color]::FromArgb(7, 17, 23)
    $serverForm.Controls.Add($saveButton)

    $cancelButton = New-Object System.Windows.Forms.Button
    $cancelButton.Text = 'Cancel'
    $cancelButton.Location = New-Object System.Drawing.Point(495, 235)
    $cancelButton.Size = New-Object System.Drawing.Size(95, 34)
    $cancelButton.FlatStyle = 'Flat'
    $cancelButton.BackColor = $panelColor
    $cancelButton.ForeColor = $textColor
    $cancelButton.DialogResult = [System.Windows.Forms.DialogResult]::Cancel
    $serverForm.Controls.Add($cancelButton)

    $testButton.Add_Click({
        $testButton.Enabled = $false
        $statusLabel.Text = 'Testing connection...'
        $statusLabel.ForeColor = $muted
        [System.Windows.Forms.Application]::DoEvents()
        try {
            $response = Test-WorkerServerConnection -BaseUrl $urlInput.Text -Token $tokenInput.Text
            $versionCount = @($response.queue.statsByGameVersion.PSObject.Properties).Count
            $statusLabel.Text = "Connected. $versionCount replay versions available."
            $statusLabel.ForeColor = $success
        } catch {
            $statusLabel.Text = $_.Exception.Message
            $statusLabel.ForeColor = $danger
        } finally {
            $testButton.Enabled = $true
        }
    }.GetNewClosure())

    $saveButton.Add_Click({
        try {
            Save-WorkerServerConfig -BaseUrl $urlInput.Text -Token $tokenInput.Text
            [System.Windows.Forms.MessageBox]::Show($serverForm, 'Server settings saved. Restart the analyzer to apply them.', 'Server settings', 'OK', 'Information') | Out-Null
            $serverForm.DialogResult = 'OK'
            $serverForm.Close()
        } catch {
            $statusLabel.Text = $_.Exception.Message
            $statusLabel.ForeColor = $danger
        }
    }.GetNewClosure())
    $cancelButton.Add_Click({
        $serverForm.DialogResult = [System.Windows.Forms.DialogResult]::Cancel
        $serverForm.Close()
    }.GetNewClosure())
    $serverForm.AcceptButton = $saveButton
    $serverForm.CancelButton = $cancelButton

    [void] $serverForm.ShowDialog($Owner)
    $serverForm.Dispose()
}

$savedInterfaceSettings = Get-InterfaceSettings
$installedTask = Get-AnalyzerTask
$script:automaticEnabled = if ($null -ne $savedInterfaceSettings -and $null -ne $savedInterfaceSettings.automaticEnabled) {
    [bool] $savedInterfaceSettings.automaticEnabled
} else {
    $null -ne $installedTask -and $installedTask.State -ne 'Disabled'
}
if (-not $SmokeTest) { Stop-OrphanWorkers }
Save-InterfaceSettings
Register-SoftwareUpdateState

if ($SmokeTest) {
    $smokeTask = Get-AnalyzerTask
    Update-QueueStatus
    [pscustomobject]@{
        Interface = 'ready'
        TaskInstalled = ($null -ne $smokeTask)
        TaskState = if ($null -ne $smokeTask) { [string] $smokeTask.State } else { 'Missing' }
        WorkerScript = Test-Path -LiteralPath $script:workerPath
        LogAvailable = Test-Path -LiteralPath $script:logPath
        Priority = Get-SelectedPriority
        Queue = $script:queueStatus
    } | ConvertTo-Json
    exit 0
}

[System.Windows.Forms.Application]::EnableVisualStyles()

$background = [System.Drawing.Color]::FromArgb(12, 18, 27)
$panelColor = [System.Drawing.Color]::FromArgb(20, 30, 43)
$panelBorder = [System.Drawing.Color]::FromArgb(42, 69, 91)
$primary = [System.Drawing.Color]::FromArgb(92, 218, 244)
$success = [System.Drawing.Color]::FromArgb(126, 224, 135)
$warning = [System.Drawing.Color]::FromArgb(255, 190, 80)
$danger = [System.Drawing.Color]::FromArgb(255, 105, 105)
$textColor = [System.Drawing.Color]::FromArgb(227, 237, 247)
$muted = [System.Drawing.Color]::FromArgb(147, 168, 191)

$form = New-Object System.Windows.Forms.Form
$form.Text = 'Boha Replay Analyzer'
$form.Size = New-Object System.Drawing.Size(1244, 816)
$form.MinimumSize = New-Object System.Drawing.Size(930, 716)
$form.AutoScaleMode = 'None'
$form.StartPosition = 'CenterScreen'
$form.BackColor = $background
$form.ForeColor = $textColor
$form.Font = New-Object System.Drawing.Font('Segoe UI', 10)
$script:notifyIcon = New-Object System.Windows.Forms.NotifyIcon
$script:notifyIcon.Icon = [System.Drawing.SystemIcons]::Application
$script:notifyIcon.Text = 'Boha Replay Analyzer'
$script:notifyIcon.Visible = $true
$script:notifyIcon.Add_DoubleClick({
    $script:hiddenStartupPending = $false
    $form.Opacity = 1
    $form.ShowInTaskbar = $true
    $form.WindowState = 'Normal'
    $form.Show()
    $form.BringToFront()
    $form.Activate()
})
$dashboardLeft = 24
$dashboardRight = 24
$dashboardWidth = $form.ClientSize.Width - $dashboardLeft - $dashboardRight

$titleLabel = New-Object System.Windows.Forms.Label
$titleLabel.Text = 'Boha Replay Analyzer'
$titleLabel.Font = New-Object System.Drawing.Font('Segoe UI Semibold', 22)
$titleLabel.ForeColor = $textColor
$titleLabel.AutoSize = $true
$titleLabel.Location = New-Object System.Drawing.Point(24, 19)
$form.Controls.Add($titleLabel)

$versionLabel = New-Object System.Windows.Forms.Label
$versionLabel.Text = 'v' + $script:appVersion
$versionLabel.Font = New-Object System.Drawing.Font('Segoe UI Semibold', 8)
$versionLabel.ForeColor = $primary
$versionLabel.BackColor = $panelColor
$versionLabel.BorderStyle = 'FixedSingle'
$versionLabel.TextAlign = 'MiddleCenter'
$versionLabel.Size = New-Object System.Drawing.Size(58, 23)
$versionLabel.Location = New-Object System.Drawing.Point(($titleLabel.Left + $titleLabel.PreferredSize.Width + 12), 28)
$versionLabel.Cursor = [System.Windows.Forms.Cursors]::Hand
$form.Controls.Add($versionLabel)

$versionToolTip = New-Object System.Windows.Forms.ToolTip
$versionToolTip.SetToolTip($versionLabel, 'Click to view analyzer version history')
$versionLabel.Add_Click({
    $historyForm = New-Object System.Windows.Forms.Form
    $historyForm.Text = 'Analyzer version history'
    $historyForm.FormBorderStyle = 'FixedDialog'
    $historyForm.StartPosition = 'CenterParent'
    $historyForm.ClientSize = New-Object System.Drawing.Size(600, 420)
    $historyForm.MaximizeBox = $false
    $historyForm.MinimizeBox = $false
    $historyForm.ShowInTaskbar = $false
    $historyForm.BackColor = $background
    $historyForm.ForeColor = $textColor

    $historyBox = New-Object System.Windows.Forms.RichTextBox
    $historyBox.Location = New-Object System.Drawing.Point(16, 16)
    $historyBox.Size = New-Object System.Drawing.Size(568, 350)
    $historyBox.ReadOnly = $true
    $historyBox.WordWrap = $true
    $historyBox.ScrollBars = 'ForcedVertical'
    $historyBox.BackColor = [System.Drawing.Color]::FromArgb(8, 14, 22)
    $historyBox.ForeColor = $textColor
    $historyBox.BorderStyle = 'FixedSingle'
    $historyBox.Font = New-Object System.Drawing.Font('Segoe UI', 9)
    $historyBox.Text = $script:versionChangeLog.Trim()
    $historyBox.SelectionStart = 0
    $historyBox.SelectionLength = 0
    $historyForm.Controls.Add($historyBox)

    $historyCloseButton = New-Object System.Windows.Forms.Button
    $historyCloseButton.Text = 'Close'
    $historyCloseButton.Location = New-Object System.Drawing.Point(484, 377)
    $historyCloseButton.Size = New-Object System.Drawing.Size(100, 30)
    $historyCloseButton.FlatStyle = 'Flat'
    $historyCloseButton.BackColor = $panelColor
    $historyCloseButton.ForeColor = $textColor
    $historyCloseButton.DialogResult = 'OK'
    $historyForm.Controls.Add($historyCloseButton)
    $historyForm.AcceptButton = $historyCloseButton
    $historyForm.CancelButton = $historyCloseButton

    [void] $historyForm.ShowDialog($form)
    $historyForm.Dispose()
})

$restartButton = New-Object System.Windows.Forms.Button
$restartButton.Text = 'Restart analyzer'
$restartButton.Location = New-Object System.Drawing.Point(($versionLabel.Right + 16), 24)
$restartButton.Size = New-Object System.Drawing.Size(135, 36)
$restartButton.FlatStyle = 'Flat'
$restartButton.FlatAppearance.BorderSize = 0
$restartButton.BackColor = [System.Drawing.Color]::FromArgb(220, 155, 90)
$restartButton.ForeColor = [System.Drawing.Color]::FromArgb(7, 17, 23)
$restartButton.Font = New-Object System.Drawing.Font('Segoe UI Semibold', 9)
$restartButton.Cursor = [System.Windows.Forms.Cursors]::Hand
$form.Controls.Add($restartButton)

$settingsButton = New-Object System.Windows.Forms.Button
$settingsButton.Text = 'Settings'
$settingsButton.Location = New-Object System.Drawing.Point(($form.ClientSize.Width - $dashboardRight - 105), 24)
$settingsButton.Size = New-Object System.Drawing.Size(105, 36)
$settingsButton.Anchor = 'Top, Right'
$settingsButton.FlatStyle = 'Flat'
$settingsButton.FlatAppearance.BorderColor = $panelBorder
$settingsButton.BackColor = $panelColor
$settingsButton.ForeColor = $textColor
$settingsButton.Font = New-Object System.Drawing.Font('Segoe UI Semibold', 9)
$settingsButton.Cursor = [System.Windows.Forms.Cursors]::Hand
$form.Controls.Add($settingsButton)

$statusPanel = New-Object System.Windows.Forms.Panel
$statusPanel.Location = New-Object System.Drawing.Point(24, 72)
$statusPanel.Size = New-Object System.Drawing.Size($dashboardWidth, 70)
$statusPanel.Anchor = 'Top, Left, Right'
$statusPanel.BackColor = $panelColor
$statusPanel.BorderStyle = 'FixedSingle'
$form.Controls.Add($statusPanel)

$stateCaption = New-Object System.Windows.Forms.Label
$stateCaption.Text = 'ANALYZER STATUS'
$stateCaption.ForeColor = $muted
$stateCaption.Font = New-Object System.Drawing.Font('Segoe UI Semibold', 8)
$stateCaption.AutoSize = $true
$stateCaption.Location = New-Object System.Drawing.Point(18, 15)
$statusPanel.Controls.Add($stateCaption)

$stateLabel = New-Object System.Windows.Forms.Label
$stateLabel.Text = 'Idle'
$stateLabel.ForeColor = $success
$stateLabel.Font = New-Object System.Drawing.Font('Segoe UI Semibold', 17)
$stateLabel.AutoSize = $false
$stateLabel.AutoEllipsis = $true
$stateLabel.Size = New-Object System.Drawing.Size(320, 30)
$stateLabel.Location = New-Object System.Drawing.Point(17, 36)
$statusPanel.Controls.Add($stateLabel)

$automaticCaption = New-Object System.Windows.Forms.Label
$automaticCaption.Text = 'AUTOMATIC MODE'
$automaticCaption.ForeColor = $muted
$automaticCaption.Font = New-Object System.Drawing.Font('Segoe UI Semibold', 8)
$automaticCaption.AutoSize = $true
$automaticCaption.Location = New-Object System.Drawing.Point(360, 15)
$statusPanel.Controls.Add($automaticCaption)

$automaticLabel = New-Object System.Windows.Forms.Label
$automaticLabel.Text = 'Disabled'
$automaticLabel.ForeColor = $warning
$automaticLabel.Font = New-Object System.Drawing.Font('Segoe UI Semibold', 17)
$automaticLabel.AutoSize = $true
$automaticLabel.Location = New-Object System.Drawing.Point(359, 36)
$statusPanel.Controls.Add($automaticLabel)

$progressBars = @{}
$progressLabels = @{}
foreach ($workerId in 1..4) {
    $progressLabel = New-Object System.Windows.Forms.Label
    $progressLabel.Text = "Worker ${workerId}: waiting for replay"
    $progressLabel.ForeColor = $muted
    $progressLabel.AutoSize = $false
    $progressLabel.AutoEllipsis = $true
    $progressLabel.Size = New-Object System.Drawing.Size($dashboardWidth, 21)
    $progressLabel.Anchor = 'Top, Left, Right'
    $progressLabel.Location = New-Object System.Drawing.Point(24, (148 + (($workerId - 1) * 34)))
    $form.Controls.Add($progressLabel)
    $progressLabels[$workerId] = $progressLabel

    $progressBar = New-Object System.Windows.Forms.ProgressBar
    $progressBar.Location = New-Object System.Drawing.Point(24, (172 + (($workerId - 1) * 34)))
    $progressBar.Size = New-Object System.Drawing.Size($dashboardWidth, 10)
    $progressBar.Anchor = 'Top, Left, Right'
    $progressBar.Style = 'Continuous'
    $progressBar.Maximum = 1000
    $form.Controls.Add($progressBar)
    $progressBars[$workerId] = $progressBar
}

function New-DashboardButton([string] $text, [int] $left, [int] $width, [System.Drawing.Color] $buttonColor) {
    $button = New-Object System.Windows.Forms.Button
    $button.Text = $text
    $button.Location = New-Object System.Drawing.Point($left, 300)
    $button.Size = New-Object System.Drawing.Size($width, 42)
    $button.FlatStyle = 'Flat'
    $button.FlatAppearance.BorderSize = 0
    $button.BackColor = $buttonColor
    $button.ForeColor = [System.Drawing.Color]::FromArgb(7, 17, 23)
    $button.Font = New-Object System.Drawing.Font('Segoe UI Semibold', 10)
    $button.Cursor = [System.Windows.Forms.Cursors]::Hand
    $form.Controls.Add($button)
    return $button
}

$startPauseButton = New-DashboardButton 'Start' 24 148 $primary
$automaticButton = New-DashboardButton 'Enable automatic' 182 142 $success
$websiteButton = New-DashboardButton 'Open website' 334 105 ([System.Drawing.Color]::FromArgb(105, 143, 184))
$folderButton = New-DashboardButton 'Open logs' 449 95 ([System.Drawing.Color]::FromArgb(105, 143, 184))
$statisticsButton = New-DashboardButton 'Statistics' 554 100 ([System.Drawing.Color]::FromArgb(143, 126, 204))
$archiveHealthButton = New-DashboardButton 'Archive health' 664 118 ([System.Drawing.Color]::FromArgb(100, 180, 170))
$queueInspectorButton = New-DashboardButton 'Queue' 792 100 ([System.Drawing.Color]::FromArgb(110, 170, 210))
$collectorButton = New-DashboardButton 'Collector' 902 110 ([System.Drawing.Color]::FromArgb(190, 145, 95))
$logCaption = New-Object System.Windows.Forms.Label
$logCaption.Text = 'RECENT ACTIVITY'
$logCaption.ForeColor = $muted
$logCaption.Font = New-Object System.Drawing.Font('Segoe UI Semibold', 9)
$logCaption.AutoSize = $true
$logCaption.Location = New-Object System.Drawing.Point(24, 352)
$form.Controls.Add($logCaption)

$logBox = New-Object System.Windows.Forms.RichTextBox
$logBox.Location = New-Object System.Drawing.Point(24, 377)
$logBox.Size = New-Object System.Drawing.Size($dashboardWidth, 292)
$logBox.Anchor = 'Top, Bottom, Left, Right'
$logBox.Multiline = $true
$logBox.ReadOnly = $true
$logBox.ScrollBars = 'Vertical'
$logBox.DetectUrls = $false
$logBox.BackColor = [System.Drawing.Color]::FromArgb(8, 14, 22)
$logBox.ForeColor = [System.Drawing.Color]::FromArgb(190, 210, 226)
$logBox.BorderStyle = 'FixedSingle'
$logBox.Font = New-Object System.Drawing.Font('Consolas', 9)
$form.Controls.Add($logBox)

$footerLabel = New-Object System.Windows.Forms.RichTextBox
$footerLabel.Text = "4.6.2     | Total:  ... | Pending:  ... | Done:  ... (...%) | Crashed: ... | Draw: ... | Incomplete: ... | Failed: ... | Excluded: ... | 404: ... | Ignored: ...`r`n4.6.3     | Total:  ... | Pending:  ... | Done:  ... (...%) | Crashed: ... | Draw: ... | Incomplete: ... | Failed: ... | Excluded: ... | 404: ... | Ignored: ...`r`n4.7.0     | Total:  ... | Pending:  ... | Done:  ... (...%) | Crashed: ... | Draw: ... | Incomplete: ... | Failed: ... | Excluded: ... | 404: ... | Ignored: ...`r`n4.7.0-jb1 | Total:  ... | Pending:  ... | Done:  ... (...%) | Crashed: ... | Draw: ... | Incomplete: ... | Failed: ... | Excluded: ... | 404: ... | Ignored: ...`r`nTotal     | Total:  ... | Pending:  ... | Done:  ... (...%) | Crashed: ... | Draw: ... | Incomplete: ... | Failed: ... | Excluded: ... | 404: ... | Ignored: ..."
$footerLabel.ForeColor = $muted
$footerLabel.BackColor = $background
$footerLabel.BorderStyle = 'None'
$footerLabel.ReadOnly = $true
$footerLabel.DetectUrls = $false
$footerLabel.ScrollBars = 'None'
$footerLabel.WordWrap = $false
$footerLabel.TabStop = $false
$footerLabel.Font = New-Object System.Drawing.Font('Consolas', 9)
$footerLabel.Location = New-Object System.Drawing.Point(20, 680)
$footerLabel.Size = New-Object System.Drawing.Size(($form.ClientSize.Width - 20 - $dashboardRight - 95), 80)
$footerLabel.Anchor = 'Bottom, Left, Right'
$form.Controls.Add($footerLabel)
$script:failedFooterRanges = @()
$script:notFoundFooterRanges = @()
$script:jbFooterExpanded = $false
$script:jbToggleFooterRange = $null

$refreshStatsButton = New-Object System.Windows.Forms.Button
$refreshStatsButton.Text = 'Refresh'
$refreshStatsButton.Location = New-Object System.Drawing.Point(($form.ClientSize.Width - $dashboardRight - 80), 700)
$refreshStatsButton.Size = New-Object System.Drawing.Size(80, 34)
$refreshStatsButton.Anchor = 'Bottom, Right'
$refreshStatsButton.FlatStyle = 'Flat'
$refreshStatsButton.FlatAppearance.BorderColor = $panelBorder
$refreshStatsButton.BackColor = $panelColor
$refreshStatsButton.ForeColor = $primary
$form.Controls.Add($refreshStatsButton)

function Format-VersionStatsLine([string] $Version, [object] $Stats, [object] $Inventory, [string] $UnknownLabel = 'Crashed') {
    $notFound = if ($null -ne $Inventory) { [int] $Inventory.notFound } else { 0 }
    $retryingProperty = if ($null -ne $Inventory) { $Inventory.PSObject.Properties['retrying'] } else { $null }
    $retrying = if ($null -ne $retryingProperty) { [int] $retryingProperty.Value } else { 0 }
    $ignored = if ($null -ne $Inventory) { [int] $Inventory.ignored } else { 0 }
    $inventoryTotal = if ($null -ne $Inventory) { [int] $Inventory.available } else { 0 }
    $totalReplays = [math]::Max($inventoryTotal, [int] $Stats.total + $notFound + $retrying + $ignored)
    $doneReplays = [int] $Stats.completed
    $pendingReplays = [int] $Stats.pending + $retrying
    $completedPercent = if ($totalReplays -gt 0) { ($doneReplays / $totalReplays) * 100 } else { 0 }
    return ('{0,-12} | Total: {1,4} | Pending: {2,4} | Done: {3,4} ({4:00.00}%) | ' + $UnknownLabel + ': {5,3} | Draw: {6,3} | Incomplete: {7,3} | Failed: {8,3} | Excluded: {9,3} | 404: {10,3} | Ignored: {11,3}') -f `
        $Version, $totalReplays, $pendingReplays, $doneReplays, $completedPercent, `
        [int] $Stats.unknown, [int] $Stats.draw, [int] $Stats.incomplete, [int] $Stats.failed, `
        [int] $Stats.excluded, $notFound, $ignored
}

function Add-ArcModFooter([object] $Queue, [System.Collections.IDictionary] $TotalStats, [System.Collections.IDictionary] $TotalInventory) {
    $property = $Queue.PSObject.Properties['arcMod']
    if ($null -eq $property -or $null -eq $property.Value) { return $null }
    $arc = $property.Value
    foreach ($field in @('total','pending','cooldown','completed','unknown','incomplete','draw','failed','excluded')) { $TotalStats[$field] += [int] $arc.stats.$field }
    foreach ($field in @('available','notFound','retrying','ignored')) { $TotalInventory[$field] += [int] $arc.inventory.$field }
    return Format-VersionStatsLine 'Arc Mod' $arc.stats $arc.inventory 'Unknown'
}

function Add-ArcMwModFooter([object] $Queue, [System.Collections.IDictionary] $TotalStats, [System.Collections.IDictionary] $TotalInventory) {
    $property = $Queue.PSObject.Properties['arcMwMod']
    if ($null -eq $property -or $null -eq $property.Value) { return $null }
    $group = $property.Value
    foreach ($field in @('total','pending','cooldown','completed','unknown','incomplete','draw','failed','excluded')) { $TotalStats[$field] += [int] $group.stats.$field }
    foreach ($field in @('available','notFound','retrying','ignored')) { $TotalInventory[$field] += [int] $group.inventory.$field }
    return Format-VersionStatsLine 'Arc-Mw Mod' $group.stats $group.inventory 'Unknown'
}

function Get-QueueVersionNames([object] $Queue) {
    $versionNames = @()
    $displayStatsProperty = $Queue.PSObject.Properties['displayStatsByGameVersion']
    $statsByVersion = if ($null -ne $displayStatsProperty -and $null -ne $displayStatsProperty.Value) {
        $displayStatsProperty.Value
    } else {
        $Queue.statsByGameVersion
    }
    if ($null -ne $statsByVersion) {
        $versionNames += @($statsByVersion.PSObject.Properties.Name)
    }
    if ($null -ne $Queue.bohanInventory -and $null -ne $Queue.bohanInventory.byGameVersion) {
        $versionNames += @($Queue.bohanInventory.byGameVersion.PSObject.Properties.Name)
    }
    return @($versionNames | Where-Object { -not [string]::IsNullOrWhiteSpace([string] $_) } | Sort-Object -Unique | Sort-Object {
        $version = [string] $_
        if ($version -match '^(\d+)\.(\d+)\.(\d+)(.*)$') {
            return '{0:D6}.{1:D6}.{2:D6}.{3}' -f [int] $Matches[1], [int] $Matches[2], [int] $Matches[3], $Matches[4]
        }
        return '999999.999999.999999.' + $version
    })
}

function Get-VersionStats([object] $Queue, [string] $Version) {
    $displayStatsProperty = $Queue.PSObject.Properties['displayStatsByGameVersion']
    $statsByVersion = if ($null -ne $displayStatsProperty -and $null -ne $displayStatsProperty.Value) {
        $displayStatsProperty.Value
    } else {
        $Queue.statsByGameVersion
    }
    $property = if ($null -ne $statsByVersion) { $statsByVersion.PSObject.Properties[$Version] } else { $null }
    if ($null -ne $property) {
        $stats = $property.Value
        $pendingIncludesFailedProperty = $Queue.PSObject.Properties['pendingIncludesFailed']
        $pendingIncludesFailed = $null -ne $pendingIncludesFailedProperty -and [bool] $pendingIncludesFailedProperty.Value
        if ($pendingIncludesFailed) {
            return [pscustomobject]@{
                total = [int] $stats.total
                pending = [math]::Max(0, ([int] $stats.pending - [int] $stats.failed))
                cooldown = [int] $stats.cooldown
                completed = [int] $stats.completed
                unknown = [int] $stats.unknown
                incomplete = [int] $stats.incomplete
                draw = [int] $stats.draw
                failed = [int] $stats.failed
                excluded = [int] $stats.excluded
            }
        }
        return $stats
    }
    return [pscustomobject]@{ total = 0; pending = 0; cooldown = 0; completed = 0; unknown = 0; incomplete = 0; draw = 0; failed = 0; excluded = 0 }
}

function Get-VersionInventory([object] $Queue, [string] $Version) {
    $property = if ($null -ne $Queue.bohanInventory -and $null -ne $Queue.bohanInventory.byGameVersion) {
        $Queue.bohanInventory.byGameVersion.PSObject.Properties[$Version]
    } else { $null }
    if ($null -ne $property) {
        return $property.Value
    }
    return [pscustomobject]@{ available = 0; notFound = 0; retrying = 0; ignored = 0 }
}

function Set-VersionStatsFooter([string] $Text, [hashtable] $EnabledVersions) {
    $rowCount = @($Text -split "`r?`n").Count
    $requiredHeight = [math]::Max(80, $rowCount * 16)
    $footerBottom = $form.ClientSize.Height - 17
    $footerLabel.Top = $footerBottom - $requiredHeight
    $footerLabel.Height = $requiredHeight
    $refreshStatsButton.Top = $footerLabel.Top + [math]::Floor(($requiredHeight - $refreshStatsButton.Height) / 2)
    $logBox.Height = [math]::Max(100, $footerLabel.Top - $logBox.Top - 11)

    $requiredWidth = 0
    foreach ($line in ($Text -split "`r?`n")) {
        $lineWidth = [System.Windows.Forms.TextRenderer]::MeasureText($line, $footerLabel.Font).Width + 8
        $requiredWidth = [math]::Max($requiredWidth, $lineWidth)
    }
    $availableWidth = $refreshStatsButton.Left - $footerLabel.Left - 15
    if ($requiredWidth -gt $availableWidth -and $form.WindowState -eq 'Normal') {
        $form.Width += ($requiredWidth - $availableWidth)
    }

    $footerLabel.Text = $Text
    $displayText = $footerLabel.Text.Replace("`r`n", "`n").Replace("`r", "`n")
    $footerLabel.SelectAll()
    $footerLabel.SelectionColor = $muted
    $script:jbToggleFooterRange = $null
    $jbToggleMatch = [regex]::Match($displayText, '(?m)^[+-] 4\.7\.0 JB')
    if ($jbToggleMatch.Success) {
        $script:jbToggleFooterRange = @{ Start = $jbToggleMatch.Index; Length = $jbToggleMatch.Length }
        $footerLabel.Select($jbToggleMatch.Index, $jbToggleMatch.Length)
        $footerLabel.SelectionColor = $primary
    }
    foreach ($version in $script:supportedGameVersions) {
        if ($EnabledVersions.ContainsKey($version) -and [bool] $EnabledVersions[$version].enabled) {
            $versionStart = $displayText.IndexOf($version, [System.StringComparison]::Ordinal)
            if ($versionStart -ge 0) {
                $footerLabel.Select($versionStart, $version.Length)
                $footerLabel.SelectionColor = $success
            }
        }
    }
    $arcStart = $displayText.IndexOf('Arc Mod', [System.StringComparison]::Ordinal)
    if ($arcStart -ge 0) { $footerLabel.Select($arcStart, 7); $footerLabel.SelectionColor = $primary }
    $script:failedFooterRanges = @()
    foreach ($failedMatch in [regex]::Matches($displayText, 'Failed:\s*(?<Count>\d+)')) {
        $script:failedFooterRanges += @{ Start = $failedMatch.Index; Length = $failedMatch.Length }
        $countGroup = $failedMatch.Groups['Count']
        if ([int] $countGroup.Value -gt 0) {
            $footerLabel.Select($countGroup.Index, $countGroup.Length)
            $footerLabel.SelectionColor = $danger
        }
    }
    $script:notFoundFooterRanges = @()
    foreach ($notFoundMatch in [regex]::Matches($displayText, '404:\s*(?<Count>\d+)')) {
        $script:notFoundFooterRanges += @{ Start = $notFoundMatch.Index; Length = $notFoundMatch.Length }
        $countGroup = $notFoundMatch.Groups['Count']
        if ([int] $countGroup.Value -gt 0) {
            $footerLabel.Select($countGroup.Index, $countGroup.Length)
            $footerLabel.SelectionColor = $danger
        }
    }
    $footerLabel.Select(0, 0)
}

function Start-BohanSynchronization {
    $script:lastBohanSyncUtc = [DateTime]::UtcNow
    if (-not $script:bohanCollectorNoticeLogged) {
        Write-AnalyzerActivity 'Bohan synchronization is handled by the local collector every 15 minutes.'
        $script:bohanCollectorNoticeLogged = $true
    }
}

function Complete-BohanSynchronization {
    if (-not $script:bohanSyncInProgress -or $null -eq $script:bohanSyncTask -or -not $script:bohanSyncTask.IsCompleted) {
        return
    }
    $httpResponse = $null
    try {
        $httpResponse = $script:bohanSyncTask.GetAwaiter().GetResult()
        $responseText = $httpResponse.Content.ReadAsStringAsync().GetAwaiter().GetResult()
        if (-not $httpResponse.IsSuccessStatusCode) {
            throw "Server returned HTTP $([int] $httpResponse.StatusCode): $responseText"
        }
        $response = $responseText | ConvertFrom-Json
        if ([bool] $response.alreadyRunning) {
            Write-AnalyzerActivity 'Bohan synchronization is already running on the server.'
        } else {
            $sync = $response.sync
            $syncErrors = @($sync.downloads.errors).Count + @($sync.parse.errors).Count + @($sync.matches.errors).Count
            $syncMessage = ('Bohan synchronization completed. Found {0}; new {1}; downloaded {2}; parsed {3}; added {4} matches.' -f `
                [int] $sync.scan.found, [int] $sync.scan.new, [int] $sync.downloads.downloaded, `
                [int] $sync.parse.parsed, [int] $sync.matches.created)
            if ($syncErrors -gt 0) {
                $syncMessage += " Errors: $syncErrors."
            }
            Write-AnalyzerActivity $syncMessage
            if ($null -ne $sync.inventory) {
                if ([bool] $sync.inventory.liveCheckSucceeded) {
                    Write-AnalyzerActivity ('Bohan replay inventory checked. Available {0}; imported {1}; ignored {2}; 404 {3}; remaining {4}.' -f `
                        [int] $sync.inventory.available, [int] $sync.inventory.imported, [int] $sync.inventory.ignored, `
                        [int] $sync.inventory.unavailable, [int] $sync.inventory.remaining)
                } else {
                    Write-AnalyzerActivity ('Bohan live replay check failed; cached manifest used. ' + [string] $sync.inventory.liveCheckError)
                }
            }
            foreach ($downloadError in @($sync.downloads.errors)) {
                $filename = [string] $downloadError.filename
                if ([string]::IsNullOrWhiteSpace($filename)) {
                    $filename = '(filename unavailable)'
                }
                Write-AnalyzerActivity ('Bohan download error. File: {0}; Replay ID: {1}; Error: {2}' -f `
                    $filename, [string] $downloadError.remoteId, [string] $downloadError.message)
            }
            foreach ($parseError in @($sync.parse.errors)) {
                Write-AnalyzerActivity ('Bohan parse error. Replay ID: {0}; Error: {1}' -f `
                    [string] $parseError.replayId, [string] $parseError.message)
            }
            foreach ($matchError in @($sync.matches.errors)) {
                Write-AnalyzerActivity ('Bohan match error. Replay ID: {0}; Error: {1}' -f `
                    [string] $matchError.remoteId, [string] $matchError.message)
            }
            if ($null -ne $response.queue) {
                $script:queueStatus = $response.queue
            }
        }
    } catch {
        Write-AnalyzerActivity ('Bohan synchronization failed. ' + $_.Exception.Message)
    } finally {
        if ($null -ne $httpResponse) {
            $httpResponse.Dispose()
        }
        if ($null -ne $script:bohanSyncRequest) {
            $script:bohanSyncRequest.Dispose()
        }
        $script:bohanSyncRequest = $null
        $script:bohanSyncTask = $null
        $script:bohanSyncInProgress = $false
        $script:lastBohanSyncUtc = [DateTime]::UtcNow
        Update-Dashboard -ForceLog -KeepQueueStatus
    }
}

function Start-ArchiveRecovery {
    $storagePolicy = Get-StoragePolicy
    if ($script:archiveRecoveryInProgress -or -not $script:automaticEnabled -or $storagePolicy.mode -ne 'preserve') { return }
    try {
        $config = Get-Content -LiteralPath (Join-Path $script:dataDirectory 'worker.json') -Raw | ConvertFrom-Json
        $script:archiveRecoveryRequest = New-Object System.Net.Http.HttpRequestMessage(
            [System.Net.Http.HttpMethod]::Post,
            (([string] $config.baseUrl).TrimEnd('/') + '/archive-recover')
        )
        $script:archiveRecoveryRequest.Headers.Authorization = New-Object System.Net.Http.Headers.AuthenticationHeaderValue('Bearer', [string] $config.token)
        $recoveryBody = @{ limit = [int] $storagePolicy.batchSize; reserveGb = [int] $storagePolicy.reserveGb } | ConvertTo-Json -Compress
        $script:archiveRecoveryRequest.Content = New-Object System.Net.Http.StringContent($recoveryBody, [System.Text.Encoding]::UTF8, 'application/json')
        $script:archiveRecoveryTask = $script:archiveRecoveryClient.SendAsync($script:archiveRecoveryRequest)
        $script:archiveRecoveryInProgress = $true
        $script:lastArchiveRecoveryUtc = [DateTime]::UtcNow
    } catch {
        $script:archiveRecoveryInProgress = $false
        $script:lastArchiveRecoveryUtc = [DateTime]::UtcNow
        Write-AnalyzerActivity ('Archive recovery could not start. ' + $_.Exception.Message)
        [void] (Publish-AnalyzerNotification -Key 'archive-recovery-failure' -Marker ('start|' + $_.Exception.Message) -Title 'Archive recovery could not start' -Message $_.Exception.Message -NotifyOnInitial)
    }
}

function Complete-ArchiveRecovery {
    if (-not $script:archiveRecoveryInProgress -or $null -eq $script:archiveRecoveryTask -or -not $script:archiveRecoveryTask.IsCompleted) { return }
    $httpResponse = $null
    try {
        $httpResponse = $script:archiveRecoveryTask.GetAwaiter().GetResult()
        $responseText = $httpResponse.Content.ReadAsStringAsync().GetAwaiter().GetResult()
        if (-not $httpResponse.IsSuccessStatusCode) {
            throw "Server returned HTTP $([int] $httpResponse.StatusCode): $responseText"
        }
        $response = $responseText | ConvertFrom-Json
        $recovery = $response.recovery
        if ([bool] $response.skipped -and [string] $response.reason -eq 'low_disk_space') {
            Write-AnalyzerActivity ('Archive recovery paused by storage policy. Free {0:N1} GB; reserve {1:N1} GB.' -f `
                ([double] $response.freeBytes / 1GB), ([double] $response.reserveBytes / 1GB))
        } elseif ([int] $recovery.attempted -gt 0) {
            Write-AnalyzerActivity ('Archive recovery checked {0}: {1} restored, {2} cooling down, {3} unavailable.' -f `
                [int] $recovery.attempted, [int] $recovery.restored, [int] $recovery.retry, [int] $recovery.unavailable)
        }
    } catch {
        Write-AnalyzerActivity ('Archive recovery failed. ' + $_.Exception.Message)
        [void] (Publish-AnalyzerNotification -Key 'archive-recovery-failure' -Marker ('complete|' + $_.Exception.Message) -Title 'Archive recovery failed' -Message $_.Exception.Message -NotifyOnInitial)
    } finally {
        if ($null -ne $httpResponse) { $httpResponse.Dispose() }
        if ($null -ne $script:archiveRecoveryRequest) { $script:archiveRecoveryRequest.Dispose() }
        $script:archiveRecoveryRequest = $null
        $script:archiveRecoveryTask = $null
        $script:archiveRecoveryInProgress = $false
        $script:lastArchiveRecoveryUtc = [DateTime]::UtcNow
    }
}

function Show-CollectorDialog {
    $config = Get-Content -LiteralPath (Join-Path $script:dataDirectory 'worker.json') -Raw | ConvertFrom-Json
    $headers = @{ Authorization = 'Bearer ' + [string] $config.token }
    $uri = ([string] $config.baseUrl).TrimEnd('/') + '/collector-control'
    $dialog = New-Object System.Windows.Forms.Form
    $dialog.Text = 'Replay collector'; $dialog.StartPosition = 'CenterParent'; $dialog.ClientSize = New-Object System.Drawing.Size(720, 430); $dialog.BackColor = $background; $dialog.ForeColor = $textColor; $dialog.ShowInTaskbar = $false
    $status = New-Object System.Windows.Forms.Label
    $status.Location = New-Object System.Drawing.Point(18, 18); $status.Size = New-Object System.Drawing.Size(684, 90); $status.ForeColor = $muted; $dialog.Controls.Add($status)
    $details = New-Object System.Windows.Forms.TextBox
    $details.Location = New-Object System.Drawing.Point(18, 115); $details.Size = New-Object System.Drawing.Size(684, 245); $details.Multiline = $true; $details.ReadOnly = $true; $details.ScrollBars = 'Both'; $details.BackColor = $panelColor; $details.ForeColor = $textColor; $dialog.Controls.Add($details)
    $run = New-Object System.Windows.Forms.Button; $run.Text = 'Run now'; $run.Location = New-Object System.Drawing.Point(18, 375); $run.Size = New-Object System.Drawing.Size(110, 36)
    $pause = New-Object System.Windows.Forms.Button; $pause.Text = 'Pause'; $pause.Location = New-Object System.Drawing.Point(138, 375); $pause.Size = New-Object System.Drawing.Size(110, 36)
    $refresh = New-Object System.Windows.Forms.Button; $refresh.Text = 'Refresh'; $refresh.Location = New-Object System.Drawing.Point(258, 375); $refresh.Size = New-Object System.Drawing.Size(110, 36)
    $close = New-Object System.Windows.Forms.Button; $close.Text = 'Close'; $close.Location = New-Object System.Drawing.Point(592, 375); $close.Size = New-Object System.Drawing.Size(110, 36); $close.DialogResult = 'OK'
    foreach ($button in @($run,$pause,$refresh,$close)) { $button.FlatStyle='Flat'; $button.BackColor=$panelColor; $button.ForeColor=$textColor; $dialog.Controls.Add($button) }
    $reload = {
        try {
            $response = Invoke-RestMethod -Uri $uri -Headers $headers -TimeoutSec 15
            $collector = $response.collector
            $pause.Text = if ([bool] $collector.paused) { 'Resume' } else { 'Pause' }
            $run.Enabled = -not [bool] $collector.paused
            $status.ForeColor = if ([bool] $collector.paused) { $warning } elseif ([bool] $collector.healthy) { $success } else { $danger }
            $status.Text = "Status: $($collector.status) | Healthy: $($collector.healthy) | Paused: $($collector.paused)`r`nUpdated: $($collector.updatedAt) | Last success: $($collector.lastSuccessAt)`r`nError: $($collector.error)"
            $details.Text = if ($null -ne $collector.lastResult) { $collector.lastResult | ConvertTo-Json -Depth 10 } else { 'No collector result is available yet.' }
            $script:collectorStatus = $collector
        } catch { [System.Windows.Forms.MessageBox]::Show($dialog,$_.Exception.Message,'Collector control failed','OK','Error')|Out-Null }
    }.GetNewClosure()
    $invokeAction = {
        param([string]$Action)
        try { Invoke-RestMethod -Method POST -Uri $uri -Headers $headers -ContentType 'application/json' -Body (@{action=$Action}|ConvertTo-Json -Compress) -TimeoutSec 15|Out-Null; Start-Sleep -Milliseconds 300; & $reload }
        catch { [System.Windows.Forms.MessageBox]::Show($dialog,$_.Exception.Message,'Collector action failed','OK','Error')|Out-Null }
    }.GetNewClosure()
    $run.Add_Click({ & $invokeAction 'run-now' }.GetNewClosure())
    $pause.Add_Click({ & $invokeAction $(if ($pause.Text -eq 'Resume') {'resume'} else {'pause'}) }.GetNewClosure())
    $refresh.Add_Click($reload)
    & $reload
    [void] $dialog.ShowDialog($form); $dialog.Dispose()
}

function Show-QueueInspectorDialog {
    $config = Get-Content -LiteralPath (Join-Path $script:dataDirectory 'worker.json') -Raw | ConvertFrom-Json
    $headers = @{ Authorization = 'Bearer ' + [string] $config.token }
    $dialog = New-Object System.Windows.Forms.Form
    $dialog.Text = 'Replay queue inspector'; $dialog.StartPosition = 'CenterParent'; $dialog.ClientSize = New-Object System.Drawing.Size(1080, 620)
    $dialog.MinimumSize = New-Object System.Drawing.Size(900, 540); $dialog.BackColor = $background; $dialog.ForeColor = $textColor; $dialog.ShowInTaskbar = $false
    $filter = New-Object System.Windows.Forms.ComboBox
    $filter.DropDownStyle = 'DropDownList'; $filter.Location = New-Object System.Drawing.Point(18, 15); $filter.Size = New-Object System.Drawing.Size(150, 28)
    @('Actionable','Pending','Claimed','Cooldown','Retryable','Dead-letter','Done','Ignored','Excluded','All') | ForEach-Object { [void] $filter.Items.Add($_) }
    $filter.SelectedItem = 'Actionable'; $dialog.Controls.Add($filter)
    $summary = New-Object System.Windows.Forms.Label
    $summary.Location = New-Object System.Drawing.Point(185, 17); $summary.Size = New-Object System.Drawing.Size(760, 24); $summary.Anchor = 'Top, Left, Right'; $summary.ForeColor = $muted; $dialog.Controls.Add($summary)
    $refresh = New-Object System.Windows.Forms.Button
    $refresh.Text = 'Refresh'; $refresh.Location = New-Object System.Drawing.Point(962, 12); $refresh.Size = New-Object System.Drawing.Size(100, 32); $refresh.Anchor = 'Top, Right'; $refresh.FlatStyle = 'Flat'; $refresh.BackColor = $panelColor; $refresh.ForeColor = $textColor; $dialog.Controls.Add($refresh)
    $grid = New-Object System.Windows.Forms.DataGridView
    $grid.Location = New-Object System.Drawing.Point(18, 55); $grid.Size = New-Object System.Drawing.Size(1044, 390); $grid.Anchor = 'Top, Bottom, Left, Right'
    $grid.ReadOnly = $true; $grid.AllowUserToAddRows = $false; $grid.AllowUserToDeleteRows = $false; $grid.RowHeadersVisible = $false; $grid.SelectionMode = 'FullRowSelect'; $grid.MultiSelect = $false
    $grid.BackgroundColor = $background; $grid.GridColor = $panelBorder; $grid.EnableHeadersVisualStyles = $false; $grid.ColumnHeadersDefaultCellStyle.BackColor = $panelColor; $grid.ColumnHeadersDefaultCellStyle.ForeColor = $textColor; $grid.DefaultCellStyle.BackColor = $background; $grid.DefaultCellStyle.ForeColor = $textColor
    foreach ($column in @(@('state','State',90),@('id','ID',65),@('source','Source',70),@('map','Map',135),@('version','Source version',100),@('engine','Engine used',160),@('attempts','Attempts',65),@('worker','Worker',65),@('updated','Updated (UTC)',140),@('file','Replay file',220))) { [void] $grid.Columns.Add($column[0],$column[1]); $grid.Columns[$column[0]].Width=$column[2] }
    $grid.Columns['file'].AutoSizeMode = 'Fill'; $dialog.Controls.Add($grid)
    $details = New-Object System.Windows.Forms.TextBox
    $details.Location = New-Object System.Drawing.Point(18, 455); $details.Size = New-Object System.Drawing.Size(1044, 105); $details.Anchor = 'Bottom, Left, Right'; $details.Multiline = $true; $details.ReadOnly = $true; $details.BackColor = $panelColor; $details.ForeColor = $textColor; $dialog.Controls.Add($details)
    $close = New-Object System.Windows.Forms.Button
    $close.Text = 'Close'; $close.Location = New-Object System.Drawing.Point(962, 572); $close.Size = New-Object System.Drawing.Size(100, 32); $close.Anchor = 'Bottom, Right'; $close.DialogResult = 'OK'; $close.FlatStyle = 'Flat'; $close.BackColor = $panelColor; $close.ForeColor = $textColor; $dialog.Controls.Add($close); $dialog.CancelButton = $close
    $showDetails = {
        if ($grid.SelectedRows.Count -lt 1) { $details.Text = ''; return }
        $item = $grid.SelectedRows[0].Tag
        $sha = [string] $item.engineExecutableSha256
        $shaText = if ($sha.Length -ge 12) { $sha.Substring(0, 12) + '...' } else { $(if ([string]::IsNullOrWhiteSpace($sha)) { 'legacy result: not recorded' } else { $sha }) }
        $details.Text = "Match $($item.matchId) / source replay $($item.sourceMatchId)`r`nSource version: $($item.sourceGameVersion) | Engine used: $(Get-QueueItemEngineLabel $item) | Engine report: $($item.gameVersion)`r`nExecutable SHA-256: $shaText`r`nDuration: $($item.durationSeconds) sec. | Started: $($item.startedAt) | Claim expires: $($item.claimExpiresAt) | Analysis: $($item.analysisStatus)"
    }.GetNewClosure()
    $grid.Add_SelectionChanged($showDetails)
    $reload = {
        try {
            $refresh.Enabled = $false
            $state = ([string] $filter.SelectedItem).ToLowerInvariant()
            $response = Invoke-RestMethod -Uri (([string] $config.baseUrl).TrimEnd('/') + '/queue-items?limit=500&state=' + [uri]::EscapeDataString($state)) -Headers $headers -TimeoutSec 30
            $grid.Rows.Clear()
            foreach ($item in @($response.items)) {
                $sourceVersion = if ([string]::IsNullOrWhiteSpace([string]$item.sourceGameVersion)) { [string]$item.gameVersion } else { [string]$item.sourceGameVersion }
                $row = $grid.Rows.Add($item.state,$item.matchId,$item.source,$item.map,$sourceVersion,(Get-QueueItemEngineLabel $item),$item.attempts,$item.workerId,$item.updatedAt,$item.filename)
                $grid.Rows[$row].Tag = $item
                if ($item.state -eq 'dead-letter') { $grid.Rows[$row].Cells['state'].Style.ForeColor = $danger }
                elseif ($item.state -in @('pending','cooldown','retryable')) { $grid.Rows[$row].Cells['state'].Style.ForeColor = $warning }
                elseif ($item.state -eq 'claimed') { $grid.Rows[$row].Cells['state'].Style.ForeColor = $success }
            }
            $countText = @($response.counts.PSObject.Properties | ForEach-Object { "$($_.Name): $($_.Value)" }) -join ' | '
            $summary.Text = "$($response.shown) shown | $countText"
            if ($grid.Rows.Count -gt 0) { $grid.Rows[0].Selected = $true; & $showDetails }
        } catch { [System.Windows.Forms.MessageBox]::Show($dialog,$_.Exception.Message,'Queue inspection failed','OK','Error')|Out-Null }
        finally { $refresh.Enabled = $true }
    }.GetNewClosure()
    $filter.Add_SelectedIndexChanged($reload); $refresh.Add_Click($reload)
    & $reload
    [void] $dialog.ShowDialog($form); $dialog.Dispose()
}

function Show-ArchiveHealthDialog {
    try {
        $config = Get-Content -LiteralPath (Join-Path $script:dataDirectory 'worker.json') -Raw | ConvertFrom-Json
        $headers = @{ Authorization = 'Bearer ' + [string] $config.token }
        $health = Invoke-RestMethod -Uri (([string] $config.baseUrl).TrimEnd('/') + '/archive-health') -Headers $headers -TimeoutSec 30
    } catch {
        [System.Windows.Forms.MessageBox]::Show($form, ('Could not load archive health: ' + $_.Exception.Message), 'Archive health', 'OK', 'Error') | Out-Null
        return
    }
    $dialog = New-Object System.Windows.Forms.Form
    $dialog.Text = 'Replay archive health'
    $dialog.StartPosition = 'CenterParent'
    $dialog.ClientSize = New-Object System.Drawing.Size(940, 560)
    $dialog.MinimumSize = New-Object System.Drawing.Size(760, 480)
    $dialog.BackColor = $background
    $dialog.ForeColor = $textColor
    $dialog.ShowInTaskbar = $false

    $status = New-Object System.Windows.Forms.Label
    $status.Location = New-Object System.Drawing.Point(18, 14)
    $status.Size = New-Object System.Drawing.Size(900, 105)
    $status.Anchor = 'Top, Left, Right'
    $status.ForeColor = if ([bool] $health.healthy) { $success } else { $warning }
    $freeGb = if ($null -ne $health.archive.freeBytes) { [math]::Round(([double] $health.archive.freeBytes / 1GB), 2) } else { 0 }
    $storedGb = [math]::Round(([double] $health.archive.bytes / 1GB), 2)
    $remoteSummary = @($health.remoteStatuses.PSObject.Properties | ForEach-Object { '{0}: {1}' -f $_.Name, $_.Value }) -join ' | '
    $recoverySummary = @($health.recoveryStatuses.PSObject.Properties | ForEach-Object { '{0}: {1}' -f $_.Name, $_.Value }) -join ' | '
    if ([string]::IsNullOrWhiteSpace($recoverySummary)) { $recoverySummary = 'not started' }
    $status.Text = @(
        $(if ([bool] $health.healthy) { 'HEALTHY' } else { 'ATTENTION REQUIRED' }),
        ('Records: {0} | Files: {1} | Missing: {2} | Size mismatch: {3} | Stored: {4} GB | Free: {5} GB' -f $health.archive.records, $health.archive.files, $health.archive.missing, $health.archive.sizeMismatch, $storedGb, $freeGb),
        ('Remote queue: ' + $remoteSummary),
        ('Recovery: ' + $recoverySummary),
        ('Directory: ' + [string] $health.archive.directory)
    ) -join "`r`n"
    $dialog.Controls.Add($status)

    $grid = New-Object System.Windows.Forms.DataGridView
    $grid.Location = New-Object System.Drawing.Point(18, 125)
    $grid.Size = New-Object System.Drawing.Size(904, 370)
    $grid.Anchor = 'Top, Bottom, Left, Right'
    $grid.ReadOnly = $true
    $grid.AllowUserToAddRows = $false
    $grid.AllowUserToDeleteRows = $false
    $grid.RowHeadersVisible = $false
    $grid.SelectionMode = 'FullRowSelect'
    $grid.BackgroundColor = $background
    $grid.GridColor = $panelBorder
    $grid.DefaultCellStyle.BackColor = $background
    $grid.DefaultCellStyle.ForeColor = $textColor
    $grid.ColumnHeadersDefaultCellStyle.BackColor = $panelColor
    $grid.ColumnHeadersDefaultCellStyle.ForeColor = $textColor
    $grid.EnableHeadersVisualStyles = $false
    [void] $grid.Columns.Add('id', 'Replay ID')
    [void] $grid.Columns.Add('filename', 'Missing archive file')
    [void] $grid.Columns.Add('created', 'Created (UTC)')
    [void] $grid.Columns.Add('restorable', 'Source')
    $grid.Columns['id'].Width = 80
    $grid.Columns['filename'].AutoSizeMode = 'Fill'
    $grid.Columns['created'].Width = 150
    $grid.Columns['restorable'].Width = 100
    foreach ($missing in @($health.missingReplays)) {
        [void] $grid.Rows.Add($missing.replayId, $missing.filename, $missing.createdAt, $(if ([bool] $missing.restorable) { 'Restorable' } else { 'Unavailable' }))
    }
    $dialog.Controls.Add($grid)

    $close = New-Object System.Windows.Forms.Button
    $close.Text = 'Close'
    $close.Location = New-Object System.Drawing.Point(802, 510)
    $close.Size = New-Object System.Drawing.Size(120, 34)
    $close.Anchor = 'Bottom, Right'
    $close.FlatStyle = 'Flat'
    $close.BackColor = $panelColor
    $close.ForeColor = $textColor
    $close.DialogResult = 'OK'
    $dialog.Controls.Add($close)
    $dialog.AcceptButton = $close
    $dialog.CancelButton = $close
    [void] $dialog.ShowDialog($form)
    $dialog.Dispose()
}

function Show-RetryFailedDialog {
    try {
        $configPath = Join-Path $script:dataDirectory 'worker.json'
        if (-not (Test-Path -LiteralPath $configPath)) {
            throw 'Worker configuration is unavailable.'
        }
        $config = Get-Content -LiteralPath $configPath -Raw | ConvertFrom-Json
        $headers = @{ Authorization = 'Bearer ' + [string] $config.token }
        $failureResponse = Invoke-RestMethod -Uri (([string] $config.baseUrl).TrimEnd('/') + '/failed-replays?limit=500') -Headers $headers -TimeoutSec 15
    } catch {
        [System.Windows.Forms.MessageBox]::Show($form, ('Could not load failed replay details: ' + $_.Exception.Message), 'Failed replays', 'OK', 'Error') | Out-Null
        return ''
    }

    $dialog = New-Object System.Windows.Forms.Form
    $dialog.Text = 'Failed replays'
    $dialog.FormBorderStyle = 'Sizable'
    $dialog.StartPosition = 'CenterParent'
    $dialog.ClientSize = New-Object System.Drawing.Size(1120, 650)
    $dialog.MinimumSize = New-Object System.Drawing.Size(900, 560)
    $dialog.MinimizeBox = $false
    $dialog.ShowInTaskbar = $false
    $dialog.BackColor = $background
    $dialog.ForeColor = $textColor

    $prompt = New-Object System.Windows.Forms.Label
    $prompt.Text = ('{0} failed replay(s) shown | {1} retryable | {2} dead-letter' -f [int] $failureResponse.shown, [int] $failureResponse.retryable, [int] $failureResponse.terminal)
    $prompt.Location = New-Object System.Drawing.Point(18, 14)
    $prompt.Size = New-Object System.Drawing.Size(1080, 26)
    $prompt.Anchor = 'Top, Left, Right'
    $dialog.Controls.Add($prompt)

    $grid = New-Object System.Windows.Forms.DataGridView
    $grid.Location = New-Object System.Drawing.Point(18, 44)
    $grid.Size = New-Object System.Drawing.Size(1084, 365)
    $grid.Anchor = 'Top, Bottom, Left, Right'
    $grid.BackgroundColor = $background
    $grid.BorderStyle = 'FixedSingle'
    $grid.GridColor = $panelBorder
    $grid.ForeColor = $textColor
    $grid.DefaultCellStyle.BackColor = $background
    $grid.DefaultCellStyle.ForeColor = $textColor
    $grid.DefaultCellStyle.SelectionBackColor = $panelBorder
    $grid.DefaultCellStyle.SelectionForeColor = $textColor
    $grid.ColumnHeadersDefaultCellStyle.BackColor = $panelColor
    $grid.ColumnHeadersDefaultCellStyle.ForeColor = $textColor
    $grid.EnableHeadersVisualStyles = $false
    $grid.ReadOnly = $true
    $grid.AllowUserToAddRows = $false
    $grid.AllowUserToDeleteRows = $false
    $grid.AllowUserToResizeRows = $false
    $grid.MultiSelect = $false
    $grid.SelectionMode = 'FullRowSelect'
    $grid.RowHeadersVisible = $false
    [void] $grid.Columns.Add('matchId', 'ID')
    [void] $grid.Columns.Add('source', 'Source')
    [void] $grid.Columns.Add('map', 'Map')
    [void] $grid.Columns.Add('version', 'Version')
    [void] $grid.Columns.Add('attempts', 'Attempts')
    [void] $grid.Columns.Add('state', 'State')
    [void] $grid.Columns.Add('updated', 'Updated (UTC)')
    [void] $grid.Columns.Add('error', 'Error')
    $grid.Columns['matchId'].Width = 65
    $grid.Columns['source'].Width = 75
    $grid.Columns['map'].Width = 155
    $grid.Columns['version'].Width = 85
    $grid.Columns['attempts'].Width = 65
    $grid.Columns['state'].Width = 85
    $grid.Columns['updated'].Width = 140
    $grid.Columns['error'].AutoSizeMode = 'Fill'
    foreach ($failure in @($failureResponse.failedReplays)) {
        $state = if ([bool] $failure.recoverable) { 'Retryable' } else { 'Dead-letter' }
        $rowIndex = $grid.Rows.Add(
            [string] $failure.matchId,
            [string] $failure.source,
            [string] $failure.map,
            [string] $failure.gameVersion,
            [string] $failure.attempts,
            $state,
            [string] $failure.updatedAt,
            [string] $failure.error
        )
        $grid.Rows[$rowIndex].Tag = $failure
        if ($state -eq 'Dead-letter') {
            $grid.Rows[$rowIndex].Cells['state'].Style.ForeColor = $danger
        } else {
            $grid.Rows[$rowIndex].Cells['state'].Style.ForeColor = $warning
        }
    }
    $dialog.Controls.Add($grid)

    $detailsBox = New-Object System.Windows.Forms.TextBox
    $detailsBox.Location = New-Object System.Drawing.Point(18, 421)
    $detailsBox.Size = New-Object System.Drawing.Size(1084, 155)
    $detailsBox.Anchor = 'Bottom, Left, Right'
    $detailsBox.Multiline = $true
    $detailsBox.ReadOnly = $true
    $detailsBox.ScrollBars = 'Vertical'
    $detailsBox.BackColor = $panelColor
    $detailsBox.ForeColor = $textColor
    $detailsBox.BorderStyle = 'FixedSingle'
    $dialog.Controls.Add($detailsBox)

    $showSelectedFailure = {
        if ($grid.SelectedRows.Count -lt 1 -or $null -eq $grid.SelectedRows[0].Tag) {
            $detailsBox.Text = 'Select a failed replay to see its full evidence.'
            return
        }
        $failure = $grid.SelectedRows[0].Tag
        $detailJson = if ($null -ne $failure.details) { $failure.details | ConvertTo-Json -Depth 8 } else { '' }
        $detailsBox.Text = @(
            ('Match: {0} / source replay: {1}' -f $failure.matchId, $failure.sourceMatchId),
            ('File: {0}' -f $failure.filename),
            ('Duration: {0} sec. | Attempts: {1}/{2} | State: {3}' -f $failure.durationSeconds, $failure.attempts, [int] $failureResponse.maxAttempts, $(if ([bool] $failure.recoverable) { 'Retryable' } else { 'Dead-letter' })),
            ('Evidence: {0}' -f $failure.evidence),
            ('Error: {0}' -f $failure.error),
            $(if (-not [string]::IsNullOrWhiteSpace($detailJson)) { "Details:`r`n$detailJson" } else { $null })
        ) -join "`r`n"
    }.GetNewClosure()
    $grid.Add_SelectionChanged($showSelectedFailure)
    if ($grid.Rows.Count -gt 0) {
        $grid.Rows[0].Selected = $true
        & $showSelectedFailure
    } else {
        $detailsBox.Text = 'No failed replay jobs are currently stored.'
    }

    $invokeSelectedAction = {
        param([string] $Action)
        if ($grid.SelectedRows.Count -lt 1 -or $null -eq $grid.SelectedRows[0].Tag) {
            [System.Windows.Forms.MessageBox]::Show($dialog, 'Select a failed replay first.', 'Failed replays', 'OK', 'Warning') | Out-Null
            return
        }
        $failure = $grid.SelectedRows[0].Tag
        $verb = if ($Action -eq 'retry') { 'retry' } else { 'move to ignored' }
        $answer = [System.Windows.Forms.MessageBox]::Show($dialog, ('{0} match {1}?' -f $verb, $failure.matchId), 'Confirm replay action', 'YesNo', 'Question')
        if ($answer -ne [System.Windows.Forms.DialogResult]::Yes) { return }
        try {
            $body = @{ matchId = [int] $failure.matchId; action = $Action } | ConvertTo-Json -Compress
            Invoke-RestMethod -Method POST -Uri (([string] $config.baseUrl).TrimEnd('/') + '/failed-replays/action') -Headers $headers -ContentType 'application/json' -Body $body -TimeoutSec 15 | Out-Null
            $grid.Rows.Remove($grid.SelectedRows[0])
            $prompt.Text = ('Replay {0} was queued for {1}. Close and reopen to refresh counts.' -f $failure.matchId, $verb)
            Update-Dashboard -ForceLog
        } catch {
            [System.Windows.Forms.MessageBox]::Show($dialog, $_.Exception.Message, 'Replay action failed', 'OK', 'Error') | Out-Null
        }
    }.GetNewClosure()

    $retrySelectedButton = New-Object System.Windows.Forms.Button
    $retrySelectedButton.Text = 'Retry selected'
    $retrySelectedButton.Location = New-Object System.Drawing.Point(18, 592)
    $retrySelectedButton.Size = New-Object System.Drawing.Size(130, 38)
    $retrySelectedButton.Anchor = 'Bottom, Left'
    $retrySelectedButton.FlatStyle = 'Flat'
    $retrySelectedButton.BackColor = $warning
    $retrySelectedButton.ForeColor = $background
    $retrySelectedButton.Add_Click({ & $invokeSelectedAction 'retry' }.GetNewClosure())
    $dialog.Controls.Add($retrySelectedButton)

    $ignoreSelectedButton = New-Object System.Windows.Forms.Button
    $ignoreSelectedButton.Text = 'Ignore selected'
    $ignoreSelectedButton.Location = New-Object System.Drawing.Point(158, 592)
    $ignoreSelectedButton.Size = New-Object System.Drawing.Size(130, 38)
    $ignoreSelectedButton.Anchor = 'Bottom, Left'
    $ignoreSelectedButton.FlatStyle = 'Flat'
    $ignoreSelectedButton.BackColor = $danger
    $ignoreSelectedButton.ForeColor = $textColor
    $ignoreSelectedButton.Add_Click({ & $invokeSelectedAction 'ignore' }.GetNewClosure())
    $dialog.Controls.Add($ignoreSelectedButton)

    $retryButton = New-Object System.Windows.Forms.Button
    $retryButton.Text = 'Retry all failed'
    $retryButton.Location = New-Object System.Drawing.Point(308, 592)
    $retryButton.Size = New-Object System.Drawing.Size(135, 38)
    $retryButton.Anchor = 'Bottom, Left'
    $retryButton.FlatStyle = 'Flat'
    $retryButton.BackColor = $warning
    $retryButton.ForeColor = $background
    $retryButton.Add_Click({
        $dialog.Tag = 'retry'
        $dialog.Close()
    }.GetNewClosure())
    $dialog.Controls.Add($retryButton)

    $ignoreButton = New-Object System.Windows.Forms.Button
    $ignoreButton.Text = 'Move all to ignored'
    $ignoreButton.Location = New-Object System.Drawing.Point(453, 592)
    $ignoreButton.Size = New-Object System.Drawing.Size(155, 38)
    $ignoreButton.Anchor = 'Bottom, Left'
    $ignoreButton.FlatStyle = 'Flat'
    $ignoreButton.BackColor = $danger
    $ignoreButton.ForeColor = $textColor
    $ignoreButton.Add_Click({
        $dialog.Tag = 'ignore'
        $dialog.Close()
    }.GetNewClosure())
    $dialog.Controls.Add($ignoreButton)

    $cancelButton = New-Object System.Windows.Forms.Button
    $cancelButton.Text = 'Close'
    $cancelButton.Location = New-Object System.Drawing.Point(967, 592)
    $cancelButton.Size = New-Object System.Drawing.Size(135, 38)
    $cancelButton.Anchor = 'Bottom, Right'
    $cancelButton.FlatStyle = 'Flat'
    $cancelButton.BackColor = $panelColor
    $cancelButton.ForeColor = $textColor
    $cancelButton.DialogResult = 'Cancel'
    $dialog.Controls.Add($cancelButton)

    $dialog.AcceptButton = $retryButton
    $dialog.CancelButton = $cancelButton
    [void] $dialog.ShowDialog($form)
    $action = [string] $dialog.Tag
    $dialog.Dispose()
    return $action
}

function Show-RetryMissingDialog {
    $dialog = New-Object System.Windows.Forms.Form
    $dialog.Text = '404 replays'
    $dialog.FormBorderStyle = 'FixedDialog'
    $dialog.StartPosition = 'CenterParent'
    $dialog.ClientSize = New-Object System.Drawing.Size(390, 140)
    $dialog.MaximizeBox = $false
    $dialog.MinimizeBox = $false
    $dialog.ShowInTaskbar = $false
    $dialog.BackColor = $background
    $dialog.ForeColor = $textColor

    $prompt = New-Object System.Windows.Forms.Label
    $prompt.Text = 'Retry all replay downloads that previously returned 404?'
    $prompt.Location = New-Object System.Drawing.Point(20, 20)
    $prompt.Size = New-Object System.Drawing.Size(350, 25)
    $prompt.TextAlign = 'MiddleCenter'
    $dialog.Controls.Add($prompt)

    $retryButton = New-Object System.Windows.Forms.Button
    $retryButton.Text = 'Retry 404'
    $retryButton.Location = New-Object System.Drawing.Point(52, 72)
    $retryButton.Size = New-Object System.Drawing.Size(135, 38)
    $retryButton.FlatStyle = 'Flat'
    $retryButton.BackColor = $warning
    $retryButton.ForeColor = $background
    $retryButton.Add_Click({
        $dialog.Tag = 'retry-missing'
        $dialog.Close()
    }.GetNewClosure())
    $dialog.Controls.Add($retryButton)

    $cancelButton = New-Object System.Windows.Forms.Button
    $cancelButton.Text = 'Cancel'
    $cancelButton.Location = New-Object System.Drawing.Point(203, 72)
    $cancelButton.Size = New-Object System.Drawing.Size(135, 38)
    $cancelButton.FlatStyle = 'Flat'
    $cancelButton.BackColor = $panelColor
    $cancelButton.ForeColor = $textColor
    $cancelButton.DialogResult = 'Cancel'
    $dialog.Controls.Add($cancelButton)

    $dialog.AcceptButton = $retryButton
    $dialog.CancelButton = $cancelButton
    [void] $dialog.ShowDialog($form)
    $action = [string] $dialog.Tag
    $dialog.Dispose()
    return $action
}

function Update-Dashboard([switch] $ForceLog, [switch] $KeepQueueStatus) {
    if (([DateTime]::UtcNow - $script:lastAutomaticCheckUtc).TotalSeconds -ge 10) {
        Start-AutomaticWorkerIfNeeded
        $script:lastAutomaticCheckUtc = [DateTime]::UtcNow
    }
    $runningWorkerCount = Get-RunningWorkerCount
    $isRunning = $runningWorkerCount -gt 0
    $isEnabled = $script:automaticEnabled
    $workerSettings = Get-WorkerSettings
    $progress = Read-AnalyzerProgress 1
    $activeReplayCount = 0
    $serverErrorCount = 0
    foreach ($workerId in 1..$workerSettings.workerCount) {
        $workerProgress = Read-AnalyzerProgress $workerId
        if ((Get-WorkerRunning $workerId) -and $null -ne $workerProgress -and [string] $workerProgress.state -eq 'analyzing') {
            $activeReplayCount++
        } elseif ((Get-WorkerRunning $workerId) -and $null -ne $workerProgress -and [string] $workerProgress.state -eq 'error') {
            $serverErrorCount++
        }
    }
    $queue = $script:queueStatus
    $collectorDelayed = $null -ne $script:collectorStatus -and -not [bool] $script:collectorStatus.healthy
    $storagePolicy = Get-StoragePolicy
    $storageLow = $null -ne $script:storageStatus -and (
        -not [bool] $script:storageStatus.available -or
        -not [bool] $script:storageStatus.writable -or
        [int64] $script:storageStatus.freeBytes -lt ([int64] $storagePolicy.reserveGb * 1GB)
    )

    if ($activeReplayCount -gt 0) {
        $stateLabel.Text = "Analyzing ${activeReplayCount} replay" + $(if ($activeReplayCount -eq 1) { '' } else { 's' })
        $stateLabel.ForeColor = $primary
    } elseif ($serverErrorCount -gt 0) {
        $stateLabel.Text = 'Waiting for local server'
        $stateLabel.ForeColor = $warning
    } elseif ($storageLow) {
        $stateLabel.Text = if ([bool] $script:storageStatus.available) { 'Low disk: {0:N1} GB free' -f ([double] $script:storageStatus.freeBytes / 1GB) } else { 'Storage unavailable' }
        $stateLabel.ForeColor = $danger
    } elseif ($collectorDelayed) {
        $stateLabel.Text = if ([bool] $script:collectorStatus.stale) { 'Collector delayed' } else { 'Collector error' }
        $stateLabel.ForeColor = $warning
    } else {
        $stateLabel.Text = 'Idle'
        $stateLabel.ForeColor = $success
    }
    $visibleWorkerCount = if ($isEnabled) { $script:automaticWorkerTargetCount } else { $workerSettings.workerCount }
    foreach ($workerId in 1..4) {
        $workerVisible = $workerId -le $visibleWorkerCount
        $progressLabels[$workerId].Visible = $workerVisible
        $progressBars[$workerId].Visible = $workerVisible
        if (-not $workerVisible) { continue }
        $workerRunning = Get-WorkerRunning $workerId
        $workerProgress = Read-AnalyzerProgress $workerId
        $workerIdle = $workerRunning -and $null -ne $workerProgress -and [string] $workerProgress.state -eq 'idle'
        $workerWaitingForServer = $workerRunning -and $null -ne $workerProgress -and [string] $workerProgress.state -eq 'error'
        $elapsedMilliseconds = if ($null -ne $workerProgress) { [double] ($workerProgress.elapsedMilliseconds) } else { 0 }
        $totalMilliseconds = if ($null -ne $workerProgress) { [double] ($workerProgress.totalMilliseconds) } else { 0 }
        $processingElapsedMilliseconds = if ($workerRunning -and $null -ne $workerProgress) { Get-AnalysisElapsedMilliseconds ([long] $workerProgress.matchId) $workerId } else { $null }
        $phaseLabels = @{ downloading = 'Downloading'; scanning = 'Virus scan'; 'downloading-map' = 'Downloading map'; replay = 'Analyzing'; finalizing = 'Uploading'; complete = 'Complete' }
        $phaseKey = if ($null -ne $workerProgress) { [string] $workerProgress.phase } else { '' }
        $phaseText = if ($workerIdle) { 'Waiting for replay' } elseif ($workerWaitingForServer) { 'Waiting for local server' } elseif ($phaseLabels.ContainsKey($phaseKey)) { $phaseLabels[$phaseKey] } else { 'Preparing' }
        $workerDetails = "Worker ${workerId}"
        if ($null -ne $workerProgress -and [long] $workerProgress.matchId -gt 0) {
            $workerDetails += ' | Match #' + [long] $workerProgress.matchId
        }
        if ($null -ne $workerProgress -and -not [string]::IsNullOrWhiteSpace([string] $workerProgress.map)) {
            $workerDetails += ' | ' + [string] $workerProgress.map
        }
        $workerDetails += ' | ' + $phaseText
        if ($null -ne $processingElapsedMilliseconds) {
            $workerDetails += ' | Runtime ' + (Format-GameTime $processingElapsedMilliseconds)
        }
        if ($workerRunning -and $totalMilliseconds -gt 0) {
            $progressBars[$workerId].MarqueeAnimationSpeed = 0
            $progressBars[$workerId].Style = 'Continuous'
            $progressBars[$workerId].Value = [math]::Max(0, [math]::Min(1000, [math]::Round(($elapsedMilliseconds / $totalMilliseconds) * 1000)))
            $workerDetails += ' | Replay ' + (Format-GameTime $elapsedMilliseconds) + ' / ' + (Format-GameTime $totalMilliseconds)
            if ($null -ne $processingElapsedMilliseconds -and $elapsedMilliseconds -gt 0 -and $totalMilliseconds -gt $elapsedMilliseconds) {
                $estimatedRemainingMilliseconds = $processingElapsedMilliseconds * (($totalMilliseconds - $elapsedMilliseconds) / $elapsedMilliseconds)
                $workerDetails += ' | ETA ~' + (Format-GameTime $estimatedRemainingMilliseconds)
            }
            $progressLabels[$workerId].Text = $workerDetails
        } elseif ($workerRunning -and -not $workerIdle -and -not $workerWaitingForServer) {
            $progressBars[$workerId].Style = 'Marquee'
            $progressBars[$workerId].MarqueeAnimationSpeed = 24
            $progressLabels[$workerId].Text = $workerDetails
        } else {
            $progressBars[$workerId].MarqueeAnimationSpeed = 0
            $progressBars[$workerId].Style = 'Continuous'
            $progressBars[$workerId].Value = 0
            $progressLabels[$workerId].Text = if ($workerWaitingForServer) { "Worker ${workerId} | Waiting for local server" } elseif ($workerRunning) { "Worker ${workerId} | Waiting for replay" } else { "Worker ${workerId}: waiting for replay" }
        }
    }

    if ($isEnabled) {
        $automaticLabel.Text = 'Enabled'
        $automaticLabel.ForeColor = $success
        $automaticButton.Text = 'Disable automatic'
        $automaticButton.Enabled = $true
    } else {
        $automaticLabel.Text = 'Disabled'
        $automaticLabel.ForeColor = $warning
        $automaticButton.Text = 'Enable automatic'
        $automaticButton.Enabled = $true
    }
    if ($null -ne $queue) {
        $versionNames = @(Get-QueueVersionNames $queue)
        if ($versionNames.Count -gt 0) {
            $enabledVersions = Get-GameVersionSettings
            Update-SupportedGameVersions $versionNames
            $totalStats = [ordered]@{ total = 0; pending = 0; cooldown = 0; completed = 0; unknown = 0; incomplete = 0; draw = 0; failed = 0; excluded = 0 }
            $totalInventory = [ordered]@{ available = 0; notFound = 0; retrying = 0; ignored = 0 }
            $jbStats = [ordered]@{ total = 0; pending = 0; cooldown = 0; completed = 0; unknown = 0; incomplete = 0; draw = 0; failed = 0; excluded = 0 }
            $jbInventory = [ordered]@{ available = 0; notFound = 0; retrying = 0; ignored = 0 }
            $versionRows = @{}
            foreach ($version in $versionNames) {
                $stats = Get-VersionStats $queue $version
                $inventory = Get-VersionInventory $queue $version
                $versionRows[$version] = @{ Stats = $stats; Inventory = $inventory }
                foreach ($field in @('total', 'pending', 'cooldown', 'completed', 'unknown', 'incomplete', 'draw', 'failed', 'excluded')) {
                    $totalStats[$field] += [int] $stats.$field
                    if ($version -match '^4\.7\.0-jb\d+$') {
                        $jbStats[$field] += [int] $stats.$field
                    }
                }
                foreach ($field in @('available', 'notFound', 'retrying', 'ignored')) {
                    $totalInventory[$field] += [int] $inventory.$field
                    if ($version -match '^4\.7\.0-jb\d+$') {
                        $jbInventory[$field] += [int] $inventory.$field
                    }
                }
            }
            $footerLines = @()
            $jbSummaryAdded = $false
            foreach ($version in $versionNames) {
                if ($version -match '^4\.7\.0-jb\d+$') {
                    if (-not $jbSummaryAdded) {
                        $toggle = if ($script:jbFooterExpanded) { '-' } else { '+' }
                        $footerLines += Format-VersionStatsLine ("$toggle 4.7.0 JB") ([pscustomobject] $jbStats) ([pscustomobject] $jbInventory)
                        $jbSummaryAdded = $true
                    }
                    if ($script:jbFooterExpanded) {
                        $row = $versionRows[$version]
                        $footerLines += Format-VersionStatsLine ('  ' + $version) $row.Stats $row.Inventory
                    }
                    continue
                }
                $row = $versionRows[$version]
                $footerLines += Format-VersionStatsLine $version $row.Stats $row.Inventory
            }
            $arcMwLine = Add-ArcMwModFooter $queue $totalStats $totalInventory
            if ($null -ne $arcMwLine) { $footerLines += $arcMwLine }
            $arcLine = Add-ArcModFooter $queue $totalStats $totalInventory
            if ($null -ne $arcLine) { $footerLines += $arcLine }
            $footerText = (@($footerLines) + (Format-VersionStatsLine 'Total' ([pscustomobject] $totalStats) ([pscustomobject] $totalInventory))) -join "`r`n"
            Set-VersionStatsFooter $footerText $enabledVersions
        }
    }

    $startPauseButton.Text = if ($isRunning) { 'Pause' } else { 'Start' }
    $startPauseButton.BackColor = if ($isRunning) { $warning } else { $primary }
    $startPauseButton.Enabled = $true

    if (Test-Path -LiteralPath $script:logPath) {
        $currentWriteUtc = (Get-Item -LiteralPath $script:logPath).LastWriteTimeUtc
        if ($ForceLog -or $currentWriteUtc -ne $script:lastLogWriteUtc) {
            Set-RecentActivityText (Read-RecentLog)
            $script:lastLogWriteUtc = $currentWriteUtc
        }
    } elseif ($ForceLog) {
        Set-RecentActivityText (Read-RecentLog)
    }
}

$startPauseButton.Add_Click({
    try {
        if ((Get-RunningWorkerCount) -gt 0) {
            $script:automaticEnabled = $false
            Save-InterfaceSettings
            Stop-ManualWorker
        } else {
            Start-AppWorker -WorkerId 1 -Once
        }
        Update-Dashboard -ForceLog
    } catch {
        [System.Windows.Forms.MessageBox]::Show($form, $_.Exception.Message, 'Start/Pause analyzer', 'OK', 'Error') | Out-Null
    }
})

$automaticButton.Add_Click({
    try {
        if (-not $script:automaticEnabled) {
            $script:automaticEnabled = $true
            Save-InterfaceSettings
            Start-AutomaticWorkerIfNeeded
            Write-AnalyzerActivity 'Automatic mode enabled. Queued replays will run continuously.'
        } else {
            $script:automaticEnabled = $false
            Save-InterfaceSettings
            Stop-ManualWorker
            Write-AnalyzerActivity 'Automatic mode disabled.'
        }
        Update-Dashboard -ForceLog
    } catch {
        [System.Windows.Forms.MessageBox]::Show($form, $_.Exception.Message, 'Automatic mode', 'OK', 'Error') | Out-Null
    }
})

$websiteButton.Add_Click({
    Start-Process 'https://maway2000.github.io/boha/?tab=recent-matches'
})

$folderButton.Add_Click({
    if (-not (Test-Path -LiteralPath $script:dataDirectory)) {
        New-Item -ItemType Directory -Path $script:dataDirectory -Force | Out-Null
    }
    Start-Process explorer.exe -ArgumentList ('"' + $script:dataDirectory + '"')
})

$statisticsButton.Add_Click({
    try {
        Show-StatisticsDialog $form
    } catch {
        [System.Windows.Forms.MessageBox]::Show($form, $_.Exception.Message, 'Could not open statistics', 'OK', 'Error') | Out-Null
    }
})

$archiveHealthButton.Add_Click({
    Show-ArchiveHealthDialog
})

$queueInspectorButton.Add_Click({
    Show-QueueInspectorDialog
})

$collectorButton.Add_Click({
    Show-CollectorDialog
})

$restartButton.Add_Click({
    try {
        foreach ($workerId in 1..4) {
            if (Test-WorkerProcessingReplay $workerId) {
                [System.Windows.Forms.MessageBox]::Show(
                    $form,
                    "Worker $workerId is analyzing a replay. Restart when all workers are waiting so the current replay is not interrupted.",
                    'Restart deferred',
                    'OK',
                    'Information'
                ) | Out-Null
                return
            }
        }
        $script:restartRequested = $true
        Write-AnalyzerActivity 'Analyzer restart requested from the dashboard.'
        $form.Close()
    } catch {
        [System.Windows.Forms.MessageBox]::Show($form, $_.Exception.Message, 'Could not restart analyzer', 'OK', 'Error') | Out-Null
    }
})

$refreshStatsButton.Add_Click({
    $refreshStatsButton.Enabled = $false
    $refreshStatsButton.Text = '...'
    try {
        Update-QueueStatus -ThrowOnError
        $enabledVersions = Get-GameVersionSettings
        $summaryParts = foreach ($version in @(Get-QueueVersionNames $script:queueStatus)) {
            if (-not $enabledVersions.ContainsKey($version) -or -not [bool] $enabledVersions[$version].enabled) {
                continue
            }
            $stats = Get-VersionStats $script:queueStatus $version
            $inventory = Get-VersionInventory $script:queueStatus $version
            $done = [int] $stats.completed + [int] $stats.draw
            '{0}: {1} pending / {2} done' -f $version, [int] $stats.pending, $done
        }
        Write-AnalyzerActivity ('Queue statistics updated from server. ' + ($summaryParts -join '; ') + '.')
        Update-Dashboard -ForceLog -KeepQueueStatus
    } catch {
        Write-AnalyzerActivity ('Queue statistics refresh failed. ' + $_.Exception.Message)
        Update-Dashboard -ForceLog -KeepQueueStatus
        if (-not (Test-TemporaryServerFailure $_.Exception)) {
            [System.Windows.Forms.MessageBox]::Show($form, $_.Exception.Message, 'Could not refresh statistics', 'OK', 'Error') | Out-Null
        }
    } finally {
        $refreshStatsButton.Text = 'Refresh'
        $refreshStatsButton.Enabled = $true
    }
})

$footerLabel.Add_MouseUp({
    param($sender, $eventArgs)
    $characterIndex = $footerLabel.GetCharIndexFromPosition($eventArgs.Location)
    if ($null -ne $script:jbToggleFooterRange -and
        $characterIndex -ge [int] $script:jbToggleFooterRange.Start -and
        $characterIndex -lt ([int] $script:jbToggleFooterRange.Start + [int] $script:jbToggleFooterRange.Length)) {
        $script:jbFooterExpanded = -not $script:jbFooterExpanded
        Update-Dashboard -KeepQueueStatus
        return
    }
    $failedClicked = $false
    foreach ($range in $script:failedFooterRanges) {
        if ($characterIndex -ge [int] $range.Start -and $characterIndex -lt ([int] $range.Start + [int] $range.Length)) {
            $failedClicked = $true
            break
        }
    }
    $notFoundClicked = $false
    foreach ($range in $script:notFoundFooterRanges) {
        if ($characterIndex -ge [int] $range.Start -and $characterIndex -lt ([int] $range.Start + [int] $range.Length)) {
            $notFoundClicked = $true
            break
        }
    }
    if (-not $failedClicked -and -not $notFoundClicked) {
        return
    }
    $action = if ($notFoundClicked) { Show-RetryMissingDialog } else { Show-RetryFailedDialog }
    if ([string]::IsNullOrWhiteSpace($action)) { return }
    try {
        Start-FailedRetry -Action $action
    } catch {
        [System.Windows.Forms.MessageBox]::Show($form, $_.Exception.Message, 'Failed replay action failed', 'OK', 'Error') | Out-Null
    }
})

$settingsButton.Add_Click({
    $settingsVersionOffset = [math]::Max(0, $script:supportedGameVersions.Count - 3) * 35
    $settingsForm = New-Object System.Windows.Forms.Form
    $settingsForm.Text = 'Analyzer settings'
    $settingsForm.FormBorderStyle = 'FixedDialog'
    $settingsForm.MaximizeBox = $false
    $settingsForm.MinimizeBox = $false
    $settingsForm.StartPosition = 'CenterParent'
    $settingsForm.BackColor = $background
    $settingsForm.ForeColor = $textColor
    $settingsForm.Font = New-Object System.Drawing.Font('Segoe UI', 10)
    $settingsForm.Size = New-Object System.Drawing.Size(620, ([math]::Min(750, 730 + $settingsVersionOffset)))
    $settingsForm.AutoScroll = $true

    $workerSettings = Get-WorkerSettings
    $storagePolicy = Get-StoragePolicy

    $settingsTitle = New-Object System.Windows.Forms.Label
    $settingsTitle.Text = 'Cpu priority:'
    $settingsTitle.Font = New-Object System.Drawing.Font('Segoe UI Semibold', 16)
    $settingsTitle.AutoSize = $true
    $settingsTitle.Location = New-Object System.Drawing.Point(22, 20)
    $settingsForm.Controls.Add($settingsTitle)

    $priorityBox = New-Object System.Windows.Forms.ComboBox
    $priorityBox.DropDownStyle = 'DropDownList'
    $priorityBox.Location = New-Object System.Drawing.Point(160, 23)
    $priorityBox.Size = New-Object System.Drawing.Size(160, 30)
    [void] $priorityBox.Items.Add('Low')
    [void] $priorityBox.Items.Add('Below normal')
    [void] $priorityBox.Items.Add('Normal')
    [void] $priorityBox.Items.Add('High')
    $priorityBox.SelectedItem = Get-SelectedPriority
    $settingsForm.Controls.Add($priorityBox)

    $versionTitle = New-Object System.Windows.Forms.Label
    $versionTitle.Text = 'Replay engine versions'
    $versionTitle.Font = New-Object System.Drawing.Font('Segoe UI Semibold', 12)
    $versionTitle.AutoSize = $true
    $versionTitle.Location = New-Object System.Drawing.Point(24, 75)
    $settingsForm.Controls.Add($versionTitle)

    $savedGameVersions = Get-GameVersionSettings
    $versionControls = @{}
    $versionY = 105
    foreach ($version in $script:supportedGameVersions) {
        $versionCheckBox = New-Object System.Windows.Forms.CheckBox
        $versionCheckBox.Text = $version
        $versionCheckBox.Checked = [bool] $savedGameVersions[$version].enabled
        $versionCheckBox.Location = New-Object System.Drawing.Point(27, $versionY)
        $versionCheckBox.Size = New-Object System.Drawing.Size(110, 28)
        $settingsForm.Controls.Add($versionCheckBox)

        $versionPathBox = New-Object System.Windows.Forms.TextBox
        $versionPathBox.Text = [string] $savedGameVersions[$version].path
        $versionPathBox.Location = New-Object System.Drawing.Point(143, $versionY)
        $versionPathBox.Size = New-Object System.Drawing.Size(375, 28)
        $settingsForm.Controls.Add($versionPathBox)

        $browseVersionButton = New-Object System.Windows.Forms.Button
        $browseVersionButton.Text = '...'
        $browseVersionButton.Location = New-Object System.Drawing.Point(526, ($versionY - 1))
        $browseVersionButton.Size = New-Object System.Drawing.Size(48, 29)
        $browseVersionButton.FlatStyle = 'Flat'
        $browseVersionButton.FlatAppearance.BorderColor = $panelBorder
        $browseVersionButton.BackColor = $panelColor
        $browseVersionButton.ForeColor = $textColor
        $browseTarget = $versionPathBox
        $browseVersionButton.Add_Click({
            $dialog = New-Object System.Windows.Forms.OpenFileDialog
            $dialog.Title = 'Select Warzone executable'
            $dialog.Filter = 'Warzone executable (warzone2100.exe)|warzone2100.exe|Executable files (*.exe)|*.exe'
            if (-not [string]::IsNullOrWhiteSpace($browseTarget.Text)) {
                $dialog.InitialDirectory = Split-Path -Parent $browseTarget.Text -ErrorAction SilentlyContinue
            }
            if ($dialog.ShowDialog($settingsForm) -eq 'OK') {
                $browseTarget.Text = $dialog.FileName
            }
            $dialog.Dispose()
        }.GetNewClosure())
        $settingsForm.Controls.Add($browseVersionButton)

        $versionControls[$version] = @{ CheckBox = $versionCheckBox; PathBox = $versionPathBox }
        $versionY += 35
    }

    $pollLabel = New-Object System.Windows.Forms.Label
    $pollLabel.Text = 'Worker poll interval (sec):'
    $pollLabel.ForeColor = $muted
    $pollLabel.Location = New-Object System.Drawing.Point(24, (234 + $settingsVersionOffset))
    $pollLabel.Size = New-Object System.Drawing.Size(170, 22)
    $settingsForm.Controls.Add($pollLabel)

    $pollInput = New-Object System.Windows.Forms.TextBox
    $pollInput.Location = New-Object System.Drawing.Point(200, (230 + $settingsVersionOffset))
    $pollInput.Size = New-Object System.Drawing.Size(80, 28)
    $pollInput.Text = [string] $workerSettings.pollSeconds
    $settingsForm.Controls.Add($pollInput)

    $retryLabel = New-Object System.Windows.Forms.Label
    $retryLabel.Text = 'Worker retry delay (sec):'
    $retryLabel.ForeColor = $muted
    $retryLabel.Location = New-Object System.Drawing.Point(310, (234 + $settingsVersionOffset))
    $retryLabel.Size = New-Object System.Drawing.Size(178, 22)
    $settingsForm.Controls.Add($retryLabel)

    $retryInput = New-Object System.Windows.Forms.TextBox
    $retryInput.Location = New-Object System.Drawing.Point(494, (230 + $settingsVersionOffset))
    $retryInput.Size = New-Object System.Drawing.Size(80, 28)
    $retryInput.Text = [string] $workerSettings.retrySeconds
    $settingsForm.Controls.Add($retryInput)

    $attemptsLabel = New-Object System.Windows.Forms.Label
    $attemptsLabel.Text = 'Result submit attempts:'
    $attemptsLabel.ForeColor = $muted
    $attemptsLabel.Location = New-Object System.Drawing.Point(24, (274 + $settingsVersionOffset))
    $attemptsLabel.Size = New-Object System.Drawing.Size(170, 22)
    $settingsForm.Controls.Add($attemptsLabel)

    $attemptsInput = New-Object System.Windows.Forms.TextBox
    $attemptsInput.Location = New-Object System.Drawing.Point(200, (270 + $settingsVersionOffset))
    $attemptsInput.Size = New-Object System.Drawing.Size(80, 28)
    $attemptsInput.Text = [string] $workerSettings.maxPendingAttempts
    $settingsForm.Controls.Add($attemptsInput)

    $workersLabel = New-Object System.Windows.Forms.Label
    $workersLabel.Text = 'Concurrent workers:'
    $workersLabel.ForeColor = $muted
    $workersLabel.Location = New-Object System.Drawing.Point(310, (274 + $settingsVersionOffset))
    $workersLabel.Size = New-Object System.Drawing.Size(178, 22)
    $settingsForm.Controls.Add($workersLabel)

    $workersInput = New-Object System.Windows.Forms.ComboBox
    $workersInput.DropDownStyle = 'DropDownList'
    $workersInput.Location = New-Object System.Drawing.Point(494, (270 + $settingsVersionOffset))
    $workersInput.Size = New-Object System.Drawing.Size(80, 28)
    foreach ($workerCount in 1..4) { [void] $workersInput.Items.Add([string] $workerCount) }
    $workersInput.SelectedItem = [string] $workerSettings.workerCount
    $settingsForm.Controls.Add($workersInput)

    $pendingSortLabel = New-Object System.Windows.Forms.Label
    $pendingSortLabel.Text = 'Pending sorting:'
    $pendingSortLabel.ForeColor = $muted
    $pendingSortLabel.Location = New-Object System.Drawing.Point(24, (314 + $settingsVersionOffset))
    $pendingSortLabel.Size = New-Object System.Drawing.Size(170, 22)
    $settingsForm.Controls.Add($pendingSortLabel)

    $pendingSortInput = New-Object System.Windows.Forms.ComboBox
    $pendingSortInput.DropDownStyle = 'DropDownList'
    $pendingSortInput.Location = New-Object System.Drawing.Point(200, (310 + $settingsVersionOffset))
    $pendingSortInput.Size = New-Object System.Drawing.Size(160, 28)
    foreach ($pendingSortLabelText in $script:pendingSortOptions.Keys) {
        [void] $pendingSortInput.Items.Add($pendingSortLabelText)
        if ([string] $script:pendingSortOptions[$pendingSortLabelText] -eq [string] $workerSettings.pendingSort) {
            $pendingSortInput.SelectedItem = $pendingSortLabelText
        }
    }
    $settingsForm.Controls.Add($pendingSortInput)

    $storageTitle = New-Object System.Windows.Forms.Label
    $storageTitle.Text = 'Archive storage policy'
    $storageTitle.Font = New-Object System.Drawing.Font('Segoe UI Semibold', 12)
    $storageTitle.AutoSize = $true
    $storageTitle.Location = New-Object System.Drawing.Point(24, (445 + $settingsVersionOffset))
    $settingsForm.Controls.Add($storageTitle)

    $archiveModeLabel = New-Object System.Windows.Forms.Label
    $archiveModeLabel.Text = 'Missing archives:'
    $archiveModeLabel.ForeColor = $muted
    $archiveModeLabel.Location = New-Object System.Drawing.Point(24, (484 + $settingsVersionOffset))
    $archiveModeLabel.Size = New-Object System.Drawing.Size(170, 22)
    $settingsForm.Controls.Add($archiveModeLabel)
    $archiveModeInput = New-Object System.Windows.Forms.ComboBox
    $archiveModeInput.DropDownStyle = 'DropDownList'
    $archiveModeInput.Location = New-Object System.Drawing.Point(200, (480 + $settingsVersionOffset))
    $archiveModeInput.Size = New-Object System.Drawing.Size(170, 28)
    [void] $archiveModeInput.Items.Add('Preserve automatically')
    [void] $archiveModeInput.Items.Add('On demand only')
    $archiveModeInput.SelectedItem = if ($storagePolicy.mode -eq 'preserve') { 'Preserve automatically' } else { 'On demand only' }
    $settingsForm.Controls.Add($archiveModeInput)

    $archiveBatchLabel = New-Object System.Windows.Forms.Label
    $archiveBatchLabel.Text = 'Batch (1-10):'
    $archiveBatchLabel.ForeColor = $muted
    $archiveBatchLabel.Location = New-Object System.Drawing.Point(390, (484 + $settingsVersionOffset))
    $archiveBatchLabel.Size = New-Object System.Drawing.Size(100, 22)
    $settingsForm.Controls.Add($archiveBatchLabel)
    $archiveBatchInput = New-Object System.Windows.Forms.TextBox
    $archiveBatchInput.Location = New-Object System.Drawing.Point(494, (480 + $settingsVersionOffset))
    $archiveBatchInput.Size = New-Object System.Drawing.Size(80, 28)
    $archiveBatchInput.Text = [string] $storagePolicy.batchSize
    $settingsForm.Controls.Add($archiveBatchInput)

    $archiveIntervalLabel = New-Object System.Windows.Forms.Label
    $archiveIntervalLabel.Text = 'Interval (minutes):'
    $archiveIntervalLabel.ForeColor = $muted
    $archiveIntervalLabel.Location = New-Object System.Drawing.Point(24, (524 + $settingsVersionOffset))
    $archiveIntervalLabel.Size = New-Object System.Drawing.Size(170, 22)
    $settingsForm.Controls.Add($archiveIntervalLabel)
    $archiveIntervalInput = New-Object System.Windows.Forms.TextBox
    $archiveIntervalInput.Location = New-Object System.Drawing.Point(200, (520 + $settingsVersionOffset))
    $archiveIntervalInput.Size = New-Object System.Drawing.Size(80, 28)
    $archiveIntervalInput.Text = [string] $storagePolicy.intervalMinutes
    $settingsForm.Controls.Add($archiveIntervalInput)

    $archiveReserveLabel = New-Object System.Windows.Forms.Label
    $archiveReserveLabel.Text = 'Reserve free (GB):'
    $archiveReserveLabel.ForeColor = $muted
    $archiveReserveLabel.Location = New-Object System.Drawing.Point(310, (524 + $settingsVersionOffset))
    $archiveReserveLabel.Size = New-Object System.Drawing.Size(178, 22)
    $settingsForm.Controls.Add($archiveReserveLabel)
    $archiveReserveInput = New-Object System.Windows.Forms.TextBox
    $archiveReserveInput.Location = New-Object System.Drawing.Point(494, (520 + $settingsVersionOffset))
    $archiveReserveInput.Size = New-Object System.Drawing.Size(80, 28)
    $archiveReserveInput.Text = [string] $storagePolicy.reserveGb
    $settingsForm.Controls.Add($archiveReserveInput)

    $ignoreListButton = New-Object System.Windows.Forms.Button
    $ignoreListButton.Text = 'Replay ignore list'
    $ignoreListButton.Location = New-Object System.Drawing.Point(404, (310 + $settingsVersionOffset))
    $ignoreListButton.Size = New-Object System.Drawing.Size(170, 36)
    $ignoreListButton.FlatStyle = 'Flat'
    $ignoreListButton.FlatAppearance.BorderColor = $panelBorder
    $ignoreListButton.BackColor = $panelColor
    $ignoreListButton.ForeColor = $primary
    $ignoreListButton.Add_Click({ Show-ReplayIgnoreList -Owner $settingsForm }.GetNewClosure())
    $settingsForm.Controls.Add($ignoreListButton)

    $serverSettingsButton = New-Object System.Windows.Forms.Button
    $serverSettingsButton.Text = 'Server settings'
    $serverSettingsButton.Location = New-Object System.Drawing.Point(404, (350 + $settingsVersionOffset))
    $serverSettingsButton.Size = New-Object System.Drawing.Size(170, 36)
    $serverSettingsButton.FlatStyle = 'Flat'
    $serverSettingsButton.FlatAppearance.BorderColor = $panelBorder
    $serverSettingsButton.BackColor = $panelColor
    $serverSettingsButton.ForeColor = $primary
    $serverSettingsButton.Add_Click({ Show-ServerSettings -Owner $settingsForm }.GetNewClosure())
    $settingsForm.Controls.Add($serverSettingsButton)

    $backupRestoreButton = New-Object System.Windows.Forms.Button
    $backupRestoreButton.Text = 'Backup / restore'
    $backupRestoreButton.Location = New-Object System.Drawing.Point(24, (350 + $settingsVersionOffset))
    $backupRestoreButton.Size = New-Object System.Drawing.Size(170, 36)
    $backupRestoreButton.FlatStyle = 'Flat'
    $backupRestoreButton.FlatAppearance.BorderColor = $panelBorder
    $backupRestoreButton.BackColor = $panelColor
    $backupRestoreButton.ForeColor = $primary
    $backupRestoreButton.Add_Click({ Show-BackupRestoreDialog -Owner $settingsForm }.GetNewClosure())
    $settingsForm.Controls.Add($backupRestoreButton)

    $diagnosticsButton = New-Object System.Windows.Forms.Button
    $diagnosticsButton.Text = 'Diagnostics'
    $diagnosticsButton.Location = New-Object System.Drawing.Point(214, (350 + $settingsVersionOffset))
    $diagnosticsButton.Size = New-Object System.Drawing.Size(170, 36)
    $diagnosticsButton.FlatStyle = 'Flat'
    $diagnosticsButton.FlatAppearance.BorderColor = $panelBorder
    $diagnosticsButton.BackColor = $panelColor
    $diagnosticsButton.ForeColor = $primary
    $diagnosticsButton.Add_Click({ Show-DiagnosticsDialog -Owner $settingsForm }.GetNewClosure())
    $settingsForm.Controls.Add($diagnosticsButton)

    $softwareUpdateButton = New-Object System.Windows.Forms.Button
    $softwareUpdateButton.Text = 'Check updates'
    $softwareUpdateButton.Location = New-Object System.Drawing.Point(214, (395 + $settingsVersionOffset))
    $softwareUpdateButton.Size = New-Object System.Drawing.Size(170, 36)
    $softwareUpdateButton.FlatStyle = 'Flat'
    $softwareUpdateButton.FlatAppearance.BorderColor = $panelBorder
    $softwareUpdateButton.BackColor = $panelColor
    $softwareUpdateButton.ForeColor = $primary
    $softwareUpdateButton.Add_Click({ Show-SoftwareUpdateDialog -Owner $settingsForm }.GetNewClosure())
    $settingsForm.Controls.Add($softwareUpdateButton)

    $notificationsCheckBox = New-Object System.Windows.Forms.CheckBox
    $notificationsCheckBox.Text = 'Desktop notifications'
    $notificationsCheckBox.Checked = Get-NotificationsEnabled
    $notificationsCheckBox.Location = New-Object System.Drawing.Point(24, (399 + $settingsVersionOffset))
    $notificationsCheckBox.Size = New-Object System.Drawing.Size(180, 28)
    $notificationsCheckBox.ForeColor = $textColor
    $settingsForm.Controls.Add($notificationsCheckBox)

    $exportReportButton = New-Object System.Windows.Forms.Button
    $exportReportButton.Text = 'Export report'
    $exportReportButton.Location = New-Object System.Drawing.Point(404, (395 + $settingsVersionOffset))
    $exportReportButton.Size = New-Object System.Drawing.Size(170, 36)
    $exportReportButton.FlatStyle = 'Flat'
    $exportReportButton.FlatAppearance.BorderColor = $panelBorder
    $exportReportButton.BackColor = $panelColor
    $exportReportButton.ForeColor = $primary
    $exportReportButton.Add_Click({ Show-ExportReportDialog -Owner $settingsForm }.GetNewClosure())
    $settingsForm.Controls.Add($exportReportButton)

    $saveSettingsButton = New-Object System.Windows.Forms.Button
    $saveSettingsButton.Text = 'Apply'
    $saveSettingsButton.Location = New-Object System.Drawing.Point(384, (600 + $settingsVersionOffset))
    $saveSettingsButton.Size = New-Object System.Drawing.Size(90, 36)
    $saveSettingsButton.FlatStyle = 'Flat'
    $saveSettingsButton.FlatAppearance.BorderSize = 0
    $saveSettingsButton.BackColor = $success
    $saveSettingsButton.ForeColor = [System.Drawing.Color]::FromArgb(7, 17, 23)
    $settingsForm.Controls.Add($saveSettingsButton)

    $cancelSettingsButton = New-Object System.Windows.Forms.Button
    $cancelSettingsButton.Text = 'Cancel'
    $cancelSettingsButton.Location = New-Object System.Drawing.Point(484, (600 + $settingsVersionOffset))
    $cancelSettingsButton.Size = New-Object System.Drawing.Size(90, 36)
    $cancelSettingsButton.FlatStyle = 'Flat'
    $cancelSettingsButton.FlatAppearance.BorderColor = $panelBorder
    $cancelSettingsButton.BackColor = $panelColor
    $cancelSettingsButton.ForeColor = $textColor
    $cancelSettingsButton.DialogResult = [System.Windows.Forms.DialogResult]::Cancel
    $settingsForm.Controls.Add($cancelSettingsButton)

    $saveSettingsButton.Add_Click({
        try {
            Set-AnalyzerPriority ([string] $priorityBox.SelectedItem)
            $pollValue = $null
            $retryValue = $null
            $attemptsValue = $null
            $archiveBatchValue = $null
            $archiveIntervalValue = $null
            $archiveReserveValue = $null
            if (-not [int]::TryParse($pollInput.Text, [ref] $pollValue) -or $pollValue -lt 15 -or $pollValue -gt 3600) {
                [System.Windows.Forms.MessageBox]::Show($settingsForm, 'Worker poll interval must be 15-3600 seconds.', 'Invalid setting', 'OK', 'Warning') | Out-Null
                return
            }
            if (-not [int]::TryParse($retryInput.Text, [ref] $retryValue) -or $retryValue -lt 5 -or $retryValue -gt 600) {
                [System.Windows.Forms.MessageBox]::Show($settingsForm, 'Worker retry delay must be 5-600 seconds.', 'Invalid setting', 'OK', 'Warning') | Out-Null
                return
            }
            if (-not [int]::TryParse($attemptsInput.Text, [ref] $attemptsValue) -or $attemptsValue -lt 1 -or $attemptsValue -gt 20) {
                [System.Windows.Forms.MessageBox]::Show($settingsForm, 'Result submit attempts must be 1-20.', 'Invalid setting', 'OK', 'Warning') | Out-Null
                return
            }
            if (-not [int]::TryParse($archiveBatchInput.Text, [ref] $archiveBatchValue) -or $archiveBatchValue -lt 1 -or $archiveBatchValue -gt 10) {
                [System.Windows.Forms.MessageBox]::Show($settingsForm, 'Archive batch must be 1-10 replays.', 'Invalid setting', 'OK', 'Warning') | Out-Null
                return
            }
            if (-not [int]::TryParse($archiveIntervalInput.Text, [ref] $archiveIntervalValue) -or $archiveIntervalValue -lt 5 -or $archiveIntervalValue -gt 1440) {
                [System.Windows.Forms.MessageBox]::Show($settingsForm, 'Archive interval must be 5-1440 minutes.', 'Invalid setting', 'OK', 'Warning') | Out-Null
                return
            }
            if (-not [int]::TryParse($archiveReserveInput.Text, [ref] $archiveReserveValue) -or $archiveReserveValue -lt 1 -or $archiveReserveValue -gt 500) {
                [System.Windows.Forms.MessageBox]::Show($settingsForm, 'Archive free-space reserve must be 1-500 GB.', 'Invalid setting', 'OK', 'Warning') | Out-Null
                return
            }
            $workerCountValue = [int] $workersInput.SelectedItem
            $pendingSortValue = [string] $script:pendingSortOptions[[string] $pendingSortInput.SelectedItem]
            $gameVersionsValue = @{}
            foreach ($version in $script:supportedGameVersions) {
                $enabled = [bool] $versionControls[$version].CheckBox.Checked
                $path = [string] $versionControls[$version].PathBox.Text.Trim()
                if ($enabled -and (-not (Test-Path -LiteralPath $path -PathType Leaf))) {
                    [System.Windows.Forms.MessageBox]::Show($settingsForm, "Select a valid Warzone $version executable, or uncheck that version.", 'Invalid replay engine', 'OK', 'Warning') | Out-Null
                    return
                }
                $gameVersionsValue[$version] = @{ enabled = $enabled; path = $path }
            }
            $archiveModeValue = if ([string] $archiveModeInput.SelectedItem -eq 'Preserve automatically') { 'preserve' } else { 'on-demand' }
            Save-InterfaceSettings -PollSeconds $pollValue -RetrySeconds $retryValue -MaxPendingAttempts $attemptsValue -WorkerCount $workerCountValue -PendingSort $pendingSortValue -GameVersions $gameVersionsValue -ArchiveMode $archiveModeValue -ArchiveBatchSize $archiveBatchValue -ArchiveIntervalMinutes $archiveIntervalValue -ArchiveReserveGb $archiveReserveValue -NotificationsEnabled $notificationsCheckBox.Checked
            Start-AutomaticWorkerIfNeeded
            $settingsForm.DialogResult = 'OK'
            $settingsForm.Close()
        } catch {
            [System.Windows.Forms.MessageBox]::Show($settingsForm, $_.Exception.Message, 'Could not change priority', 'OK', 'Error') | Out-Null
        }
    })
    $cancelSettingsButton.Add_Click({
        $settingsForm.DialogResult = [System.Windows.Forms.DialogResult]::Cancel
        $settingsForm.Close()
    }.GetNewClosure())
    $settingsForm.CancelButton = $cancelSettingsButton

    [void] $settingsForm.ShowDialog($form)
    Update-Dashboard -ForceLog
})

$refreshTimer = New-Object System.Windows.Forms.Timer
$refreshTimer.Interval = 2500
$refreshTimer.Add_Tick({
    if (Test-Path -LiteralPath $script:showRequestPath) {
        Remove-Item -LiteralPath $script:showRequestPath -Force -ErrorAction SilentlyContinue
        $script:hiddenStartupPending = $false
        $form.Opacity = 1
        $form.ShowInTaskbar = $true
        $form.WindowState = 'Normal'
        $form.Show()
        $form.BringToFront()
        $form.Activate()
    }
    Update-QueueStatusAfterAcceptedResult
    Complete-FailedRetry
    Complete-SoftwareUpdateCheck
    Start-SoftwareUpdateCheck
    Repair-StuckWorkers
    Update-Dashboard
    Complete-BohanSynchronization
    Complete-ArchiveRecovery
    if (([DateTime]::UtcNow - $script:lastBohanSyncUtc).TotalHours -ge 1) {
        Start-BohanSynchronization
    }
    $storagePolicy = Get-StoragePolicy
    if ($script:automaticEnabled -and $storagePolicy.mode -eq 'preserve' -and -not $script:archiveRecoveryInProgress -and
        ([DateTime]::UtcNow - $script:lastArchiveRecoveryUtc).TotalMinutes -ge [int] $storagePolicy.intervalMinutes) {
        Start-ArchiveRecovery
    }
})
$refreshTimer.Start()

$form.Add_FormClosing({
    Stop-FailedRetry
    Stop-ManualWorker
    if ($null -ne $script:archiveRecoveryRequest) { $script:archiveRecoveryRequest.Dispose() }
    $script:archiveRecoveryClient.Dispose()
    $script:updateCheckClient.Dispose()
    if ($null -ne $script:notifyIcon) { $script:notifyIcon.Visible = $false; $script:notifyIcon.Dispose(); $script:notifyIcon = $null }
})

Update-QueueStatus
Update-QueueStatusAfterAcceptedResult
Update-Dashboard -ForceLog -KeepQueueStatus
if ($StartHidden) {
    $form.Opacity = 0
    $form.ShowInTaskbar = $false
    $form.WindowState = 'Minimized'
}
$form.Add_Shown({
    if ($script:hiddenStartupPending) {
        $script:hiddenStartupPending = $false
        $form.Opacity = 0
        $form.ShowInTaskbar = $false
        $form.Hide()
    } else {
        $form.WindowState = 'Normal'
        $form.ShowInTaskbar = $true
        $form.BringToFront()
        $form.Activate()
    }
    Start-BohanSynchronization
    Start-ArchiveRecovery
    Start-SoftwareUpdateCheck -Force
})
[System.Windows.Forms.Application]::Run($form)
if ($script:restartRequested) {
    $restartArguments = @(
        '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ('"' + $PSCommandPath + '"')
    )
    Start-Process `
        -FilePath (Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe') `
        -ArgumentList $restartArguments `
        -WorkingDirectory $PSScriptRoot `
        -WindowStyle Hidden
}
