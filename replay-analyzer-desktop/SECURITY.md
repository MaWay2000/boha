# Source publication boundary

Publish only the reviewed source tree. Runtime data belongs outside it.

Do not include completed worker/settings files, tokens, passwords, databases,
logs, queue/pending files, replay archives, reports, personal player data,
native-engine receipts, mod caches, executable runtimes, or backup copies.
The installed analyzer and its data must never be copied wholesale into Git.

Examples contain an empty token and illustrative paths. Supply credentials
locally through setup; do not place a token in a URL or commit it to source.
Worker credentials are stored in the user's local data directory, not in this
repository. Treat those settings as sensitive and restrict access to them.
The optional backfill tool stores its token encrypted for the Windows user.

Before publication, run the source scanner, syntax checks, and automated tests.
When available, pass known private configuration files to the scanner to
check for exact credential values; it never prints those values.
Automated scanning reduces the chance of accidental disclosure but cannot
establish that every possible secret or privacy issue has been identified.

The scanner does not inspect old Git commits. If a live credential has already
been published, revoke or rotate it; deleting the current copy is insufficient.

Game replays, player telemetry, maps, mods, and database exports can contain
personal or third-party material. Keep them out of source releases and apply
the repository's existing public-data rules before publishing results.

The queue API, moderation/administration services, and this PC's configuration
are excluded. No backend credentials or public-worker access are provided.
