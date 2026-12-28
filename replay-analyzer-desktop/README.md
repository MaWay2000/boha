# Boha Replay Analyzer — desktop source release

The Windows replay analyzer from Boha, shared for anyone to use, study, modify,
and continue. This is a cleaned source snapshot of desktop version **3.6.27**,
released under [CC0 1.0 Universal](LICENSE) for original code owned by
MaWay2000 / MM. See [the repository notice](../NOTICE.md) for third-party terms.

## What is included

- The Windows dashboard, server configuration, game-version selection, queue
  controls, diagnostics, reports, and local statistics.
- Replay analysis, network-packet decoding, outcome evidence, telemetry hooks,
  mod compatibility metadata, and the background worker.
- Source setup and update tools, example settings, and publication checks.

The original installation, saved passwords/tokens, worker configuration,
databases, logs, replay history, reports, mod caches, and game/runtime binaries
are **not included**. This release uses its own
`%LOCALAPPDATA%\BohaReplayAnalyzer` data directory and
`%LOCALAPPDATA%\Programs\BohaReplayAnalyzer` installation directory.
It does not import the original installation's settings.

## Requirements

- Windows with Windows PowerShell 5.1 for the desktop interface.
- [Node.js 24 or newer](https://nodejs.org/) available as `node`, including the
  built-in `node:sqlite` module. No npm dependencies are required.
- A separately installed [Warzone 2100](https://wz2100.net/) version matching
  the replay, with its normal game data. The compatibility map covers 4.6.2,
  4.6.3, 4.7.0, and a separate 4.7.0 JB-compatible engine profile.
- Any maps/mods required by the replay, with their original licensing terms.
  Some modded replays require a separately built native telemetry engine;
  that executable and its receipt are not supplied in this source release.

## Analyze one local replay

This mode does not require the private queue server. In PowerShell, from this
directory, set the path to your own game installation and choose a replay:

~~~powershell
$env:WZ2100_BIN = 'C:\Games\Warzone 2100\warzone2100.exe'
node .\tools\analyze-replay-outcome.mjs 'C:\Replays\example.wzrp'
~~~

The analyzer launches Warzone in a separate temporary working directory and
prints JSON. Map/mod retrieval can contact public services when needed.
Only process replays and mods you trust. This source release retains the
installed analyzer's scanning and evidence checks; it is not a guarantee
that an arbitrary replay, mod, or game executable is safe or compatible.

## Install the Windows dashboard

From this directory:

~~~powershell
powershell.exe -NoProfile -STA -File .\tools\install-portable-replay-analyzer.ps1
~~~

Setup asks for your own worker-server URL, token, and Warzone executable.
It copies the reviewed source and your locally installed Node executable to
the new installation directory. The worker starts disabled. A desktop
shortcut is created; Windows startup is opt-in with `-StartWithWindows`.
Use `-SkipShortcuts` or `-NoLaunch` when appropriate.
If Windows blocks a downloaded script, review its contents before changing
your local execution policy.

The queue, collector, archive-recovery, and upload screens require a compatible
worker API and a token issued by that server's operator. **The private Boha
administration/backend service is not part of this release.** There is no
preconfigured public worker account. The examples contain an empty token and
loopback URL; do not commit your completed settings.

Automatic updates and legacy-server migration are disabled in this source
release. Get reviewed changes from the Boha repository. Maintainers may
configure their own HTTPS update manifest/archive and use the included
verified updater after reviewing those sources.

The optional `unit-backfill-analyzer.ps1` tool requires your own `-ApiBase`
and encrypted local settings. Run `tools/configure-unit-backfill.ps1`
to save its token for the current Windows user; it does not share the main
analyzer's settings.

## Checks before sharing

~~~powershell
node --test .\test\*.test.mjs
node .\scripts\check-public-source.mjs
~~~

The source checker reports filenames and finding categories without printing
matching credentials. It rejects private files, binary/runtime bundles,
common credential formats, literal credentials, and credential-bearing URLs.
It can additionally compare against known private settings without copying them:

~~~powershell
node .\scripts\check-public-source.mjs --private-config 'C:\Private\worker.json'
~~~

This scans the release files, not Git history or your entire computer.
See [SECURITY.md](SECURITY.md) for the publication boundary.

## Thank you

Thank you to everyone who played, tested, built, and spent time together.
I hope these tools remain useful and become the starting point for something
new. Take care, and enjoy the next game.

— MaWay2000
