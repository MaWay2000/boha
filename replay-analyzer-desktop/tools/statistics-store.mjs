#!/usr/bin/env node

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const DATABASE_NAME = 'analyzer-statistics.sqlite';
const databases = new Map();

function databaseFor(dataDirectory) {
  const directory = resolve(dataDirectory);
  if (databases.has(directory)) return databases.get(directory);
  const database = new DatabaseSync(join(directory, DATABASE_NAME));
  database.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
  database.exec(`
    CREATE TABLE IF NOT EXISTS analyzer_events (
      event_key TEXT PRIMARY KEY,
      occurred_at TEXT NOT NULL,
      event_type TEXT NOT NULL,
      match_id INTEGER NULL,
      result_status TEXT NULL,
      error_category TEXT NULL,
      error_code TEXT NULL,
      error_message TEXT NULL
    );
    CREATE INDEX IF NOT EXISTS ix_analyzer_events_occurred_at
      ON analyzer_events (occurred_at);
    CREATE INDEX IF NOT EXISTS ix_analyzer_events_type
      ON analyzer_events (event_type);
    CREATE TABLE IF NOT EXISTS analyzer_event_exclusions (
      event_key TEXT PRIMARY KEY,
      excluded_at TEXT NOT NULL,
      reason TEXT NOT NULL
    );
  `);
  const columns = new Set([...database.prepare('PRAGMA table_info(analyzer_events)').iterate()].map((column) => column.name));
  if (!columns.has('error_category')) database.exec('ALTER TABLE analyzer_events ADD COLUMN error_category TEXT NULL');
  if (!columns.has('error_code')) database.exec('ALTER TABLE analyzer_events ADD COLUMN error_code TEXT NULL');
  if (!columns.has('error_message')) database.exec('ALTER TABLE analyzer_events ADD COLUMN error_message TEXT NULL');
  databases.set(directory, database);
  return database;
}

function parseTimestamp(value) {
  const timestamp = String(value || '').trim();
  if (/^\d{4}-\d{2}-\d{2}T/.test(timestamp)) {
    const parsed = new Date(timestamp);
    return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
  }
  const legacy = timestamp.match(/^(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/);
  if (!legacy) return null;
  const now = new Date();
  const parsed = new Date(
    now.getFullYear(),
    Number(legacy[1]) - 1,
    Number(legacy[2]),
    Number(legacy[3]),
    Number(legacy[4]),
    Number(legacy[5])
  );
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

export function parseStatisticsLine(line) {
  const match = String(line || '').match(/^\[([^\]]+)\]\s*(.*)$/);
  if (!match) return null;
  const occurredAt = parseTimestamp(match[1]);
  if (!occurredAt) return null;
  const message = match[2];
  let eventType = null;
  let matchId = null;
  let resultStatus = null;
  let errorCategory = null;
  let errorCode = null;
  let errorMessage = null;
  const classify = (evidence, error, fallback) => {
    const code = String(evidence || fallback || 'unknown').trim().toLowerCase();
    const text = String(error || '').trim();
    if (code === 'replay_identity_mismatch') return ['Archive', code, text];
    if (code === 'replay_source_unavailable') return ['Archive', code, text];
    if (code === 'incomplete') return ['Replay result', code, text];
    if (code === 'unknown') return ['Replay result', code, text];
    if (/timed?\s*out|timeout|etimedout/i.test(text)) return ['Timeout', code, text];
    if (/exited with code|crash|access violation|signal/i.test(text)) return ['Engine crash', code, text];
    if (/http\s*(?:408|429|5\d\d)|service unavailable|fetch failed|econn|unable to connect/i.test(text)) return ['Server / network', code, text];
    if (/submit|upload|pending result/i.test(text)) return ['Result upload', code, text];
    if (/parse|invalid|wzrp header/i.test(text)) return ['Replay parse', code, text];
    return ['Worker / engine', code, text];
  };
  const accepted = message.match(/^(?:Result|Saved result) accepted\. (\{.*\})$/);
  if (accepted) {
    try {
      const details = JSON.parse(accepted[1]);
      resultStatus = String(details.status || '');
      eventType = resultStatus === 'confirmed' ? 'Done' : 'NotDone';
      const parsedMatchId = Number(details.matchId);
      if (Number.isInteger(parsedMatchId) && parsedMatchId > 0) matchId = parsedMatchId;
      if (resultStatus && resultStatus !== 'confirmed') {
        [errorCategory, errorCode, errorMessage] = classify(details.evidence, details.error, resultStatus);
      }
    } catch {
      return null;
    }
  } else if (/^(?:Result upload deferred|Pending result still retrying)\./.test(message)) {
    eventType = 'Retry';
    const detailsMatch = message.match(/(\{.*\})$/);
    let details = {};
    try { if (detailsMatch) details = JSON.parse(detailsMatch[1]); } catch {}
    [errorCategory, errorCode, errorMessage] = classify('result_upload_retry', details.reason, 'result_upload_retry');
  } else if (/^Worker cycle failed\./.test(message)) {
    eventType = 'WorkerError';
    const detailsMatch = message.match(/(\{.*\})$/);
    let details = {};
    try { if (detailsMatch) details = JSON.parse(detailsMatch[1]); } catch {}
    [errorCategory, errorCode, errorMessage] = classify('worker_cycle_failed', details.error, 'worker_cycle_failed');
  } else {
    return null;
  }
  return {
    eventKey: createHash('sha256').update(String(line), 'utf8').digest('hex'),
    occurredAt,
    eventType,
    matchId,
    resultStatus,
    errorCategory,
    errorCode,
    errorMessage,
  };
}

function insertEvent(database, event) {
  if (database.prepare('SELECT 1 FROM analyzer_event_exclusions WHERE event_key = ?').get(event.eventKey)) {
    return 0;
  }
  return Number(database.prepare(`
    INSERT OR IGNORE INTO analyzer_events
      (event_key, occurred_at, event_type, match_id, result_status, error_category, error_code, error_message)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(event_key) DO UPDATE SET
      error_category = COALESCE(excluded.error_category, analyzer_events.error_category),
      error_code = COALESCE(excluded.error_code, analyzer_events.error_code),
      error_message = COALESCE(excluded.error_message, analyzer_events.error_message)
    WHERE analyzer_events.error_category IS NULL AND excluded.error_category IS NOT NULL
  `).run(
    event.eventKey,
    event.occurredAt,
    event.eventType,
    event.matchId,
    event.resultStatus,
    event.errorCategory,
    event.errorCode,
    event.errorMessage
  ).changes || 0);
}

export function excludeStatisticsEvents(dataDirectory, eventType, localDate, reason) {
  const database = databaseFor(dataDirectory);
  const type = String(eventType || '').trim();
  const date = String(localDate || '').trim();
  if (!['Done', 'NotDone', 'Retry', 'WorkerError'].includes(type)) {
    throw new Error(`Unsupported statistics event type: ${type || '(empty)'}.`);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error(`Invalid statistics exclusion date: ${date || '(empty)'}.`);
  }
  const targets = [...database.prepare(`
    SELECT event_key, occurred_at
    FROM analyzer_events
    WHERE event_type = ?
  `).iterate(type)].filter((event) => localDateKey(event.occurred_at) === date);
  const exclude = database.prepare(`
    INSERT OR IGNORE INTO analyzer_event_exclusions (event_key, excluded_at, reason)
    VALUES (?, ?, ?)
  `);
  const remove = database.prepare('DELETE FROM analyzer_events WHERE event_key = ?');
  database.exec('BEGIN IMMEDIATE');
  try {
    const excludedAt = new Date().toISOString();
    for (const event of targets) {
      exclude.run(event.event_key, excludedAt, String(reason || 'Removed from statistics history.'));
      remove.run(event.event_key);
    }
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
  return targets.length;
}

export function capStatisticsEvents(dataDirectory, eventType, localDate, maximum, reason) {
  const database = databaseFor(dataDirectory);
  const type = String(eventType || '').trim();
  const date = String(localDate || '').trim();
  const limit = Number(maximum);
  if (!['Done', 'NotDone', 'Retry', 'WorkerError'].includes(type)) {
    throw new Error(`Unsupported statistics event type: ${type || '(empty)'}.`);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error(`Invalid statistics cap date: ${date || '(empty)'}.`);
  }
  if (!Number.isInteger(limit) || limit < 0) {
    throw new Error(`Invalid statistics cap: ${maximum}.`);
  }
  const events = [...database.prepare(`
    SELECT event_key, occurred_at
    FROM analyzer_events
    WHERE event_type = ?
    ORDER BY occurred_at DESC
  `).iterate(type)].filter((event) => localDateKey(event.occurred_at) === date);
  const targets = events.slice(limit);
  const exclude = database.prepare(`
    INSERT OR IGNORE INTO analyzer_event_exclusions (event_key, excluded_at, reason)
    VALUES (?, ?, ?)
  `);
  const remove = database.prepare('DELETE FROM analyzer_events WHERE event_key = ?');
  database.exec('BEGIN IMMEDIATE');
  try {
    const excludedAt = new Date().toISOString();
    for (const event of targets) {
      exclude.run(event.event_key, excludedAt, String(reason || `Capped ${type} statistics at ${limit}.`));
      remove.run(event.event_key);
    }
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
  return targets.length;
}

export function recordStatisticsLine(dataDirectory, line) {
  const event = parseStatisticsLine(line);
  if (!event) return 0;
  return insertEvent(databaseFor(dataDirectory), event);
}

export function statisticsLogPaths(dataDirectory) {
  return readdirSync(dataDirectory)
    .filter((name) => /^worker\.log(?:\.\d+)?$/.test(name))
    .sort((left, right) => {
      const number = (name) => name === 'worker.log' ? 0 : Number(name.slice('worker.log.'.length));
      return number(right) - number(left);
    })
    .map((name) => join(dataDirectory, name));
}

export function importLogFiles(dataDirectory) {
  const database = databaseFor(dataDirectory);
  let imported = 0;
  database.exec('BEGIN IMMEDIATE');
  try {
    for (const logPath of statisticsLogPaths(dataDirectory)) {
      if (!existsSync(logPath)) continue;
      for (const line of readFileSync(logPath, 'utf8').split(/\r?\n/)) {
        const event = parseStatisticsLine(line);
        if (event) imported += insertEvent(database, event);
      }
    }
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
  return imported;
}

function localDateKey(isoTimestamp) {
  const value = new Date(isoTimestamp);
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Published BOHA host outcomes supplement the worker history without rewriting it.
function hostOutcomes(directory) {
  const results = new Map();
  try {
    const file = join(directory, 'local-api', 'hosted-wzstats', 'storage', 'host-outcomes.json');
    const feed = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
    if (feed.schema !== 1 || !Array.isArray(feed.lastRefuge)) return results;
    const reasons = {held:'Base defended', left:'Player left', timeout:'Time expired', lost:'Mission failed'};
    for (const game of feed.lastRefuge) {
      if (!Number.isSafeInteger(game?.matchId) || game.matchId <= 0) continue;
      const match = /^refuge:(held|left|timeout|lost):(Start|Alpha|Bravo|Charlie|Delta|Base):(\d+)$/.exec(game.reason);
      if (!match || game.result !== (match[1] === 'held' ? 'winner' : 'loser')) continue;
      results.set(game.matchId, results.has(game.matchId) ? null : {
        status: game.result, category: 'Host result', code: game.reason,
        reason: 'Last Refuge - ' + reasons[match[1]] + ' (' + match[2] + ', waves ' + match[3] + ')',
      });
    }
    for (const game of Array.isArray(feed.missionTwo) ? feed.missionTwo : []) {
      if (!Number.isSafeInteger(game?.matchId) || game.matchId <= 0) continue;
      const match = /^dead-air:(rescued|transmitted|left|lost):(Base|Alpha|Bravo|Charlie|Delta|Extraction)$/.exec(game.reason);
      if (!match) continue;
      const [, outcome, stage] = match;
      if ((outcome === 'rescued' && stage !== 'Extraction') || (outcome === 'transmitted' && stage !== 'Bravo')) continue;
      if (game.result !== (['rescued','transmitted'].includes(outcome) ? 'winner' : 'loser')) continue;
      const labels = {rescued:'Extraction complete', transmitted:'Transmission complete', ...reasons};
      results.set(game.matchId, results.has(game.matchId) ? null : {
        status: game.result, category: 'Host result', code: game.reason,
        reason: 'Last Refuge - Mission 2 - ' + labels[outcome] + ' (' + stage + ')',
      });
    }
  } catch { return new Map(); }
  return results;
}

export function readDailyStatistics(dataDirectory, maximumDays = 30) {
  const database = databaseFor(dataDirectory);
  const outcomes = hostOutcomes(dataDirectory);
  // Preserve the original events and their keys, including pre-upgrade history.
  const incomplete = event => event.event_type === 'NotDone' && event.result_status === 'incomplete';
  const recovered = event => event.event_type === 'NotDone' && event.result_status === 'unknown' &&
    event.error_code === 'no_final_winner_state' && outcomes.get(event.match_id);
  const daily = new Map();
  for (const event of database.prepare(`
    SELECT occurred_at, event_type, match_id, result_status, error_code FROM analyzer_events
    WHERE event_type <> 'Done'
    UNION ALL
    SELECT MIN(occurred_at) AS occurred_at, 'Done' AS event_type, match_id, NULL, NULL
    FROM analyzer_events
    WHERE event_type = 'Done' AND match_id IS NOT NULL
    GROUP BY match_id
    UNION ALL
    SELECT occurred_at, event_type, match_id, result_status, error_code FROM analyzer_events
    WHERE event_type = 'Done' AND match_id IS NULL
    ORDER BY occurred_at
  `).iterate()) {
    const date = localDateKey(event.occurred_at);
    if (!daily.has(date)) {
      daily.set(date, { Date: date, Done: 0, NotDone: 0, Incomplete: 0, Recovered: 0, Retry: 0, WorkerError: 0 });
    }
    const row = daily.get(date);
    if (recovered(event)) row.Recovered += 1;
    else if (incomplete(event)) row.Incomplete += 1;
    else if (Object.hasOwn(row, event.event_type)) row[event.event_type] += 1;
  }
  const allRows = [...daily.values()].sort((left, right) => left.Date.localeCompare(right.Date));
  const days = Math.max(1, Math.min(3660, Number(maximumDays) || 30));
  const rows = allRows.slice(-days);
  const includedDates = new Set(rows.map((row) => row.Date));
  const groupedErrors = new Map();
  for (const event of database.prepare(`
    SELECT occurred_at, event_type, match_id, result_status, error_category, error_code, error_message
    FROM analyzer_events
    WHERE error_category IS NOT NULL
    ORDER BY occurred_at
  `).iterate()) {
    if (incomplete(event) || recovered(event) || !includedDates.has(localDateKey(event.occurred_at))) continue;
    const key = `${event.error_category}\u0000${event.error_code || 'unknown'}`;
    const group = groupedErrors.get(key) || { Category: event.error_category, Code: event.error_code || 'unknown', Count: 0, LatestError: '' };
    group.Count += 1;
    if (event.error_message) group.LatestError = event.error_message;
    groupedErrors.set(key, group);
  }
  const errorGroups = [...groupedErrors.values()].sort((left, right) => right.Count - left.Count || left.Category.localeCompare(right.Category));
  const recoveredDetails = [];
  const incompleteDetails = [];
  const notDoneDetails = [...database.prepare(`
    SELECT occurred_at, event_type, match_id, result_status, error_category, error_code, error_message
    FROM analyzer_events
    WHERE event_type = 'NotDone'
    ORDER BY occurred_at DESC
  `).iterate()].filter(event => {
    if (incomplete(event)) {
      incompleteDetails.push({
        occurredAt:event.occurred_at, matchId:event.match_id, status:'incomplete',
        category:'Incomplete replay', code:event.error_code || 'incomplete',
        reason:event.error_message || (event.error_code === 'replay_ended_without_final_report'
          ? 'Replay ended before Warzone produced a final report.' : 'The replay analysis was incomplete.'),
      });
      return false;
    }
    const result = recovered(event);
    if (!result) return true;
    recoveredDetails.push({occurredAt:event.occurred_at, matchId:event.match_id, ...result});
    return false;
  }).map((event) => ({
    occurredAt: event.occurred_at,
    matchId: event.match_id,
    status: event.result_status || 'unknown',
    category: event.error_category || 'Replay result',
    code: event.error_code || event.result_status || 'unknown',
    reason: event.error_message || 'No detailed reason was recorded.',
  }));
  const totals = rows.reduce((result, row) => {
    result.Done += row.Done;
    result.NotDone += row.NotDone;
    result.Incomplete += row.Incomplete;
    result.Recovered += row.Recovered;
    result.Retry += row.Retry;
    result.WorkerError += row.WorkerError;
    return result;
  }, { Done: 0, NotDone: 0, Incomplete: 0, Recovered: 0, Retry: 0, WorkerError: 0 });
  return {
    database: join(resolve(dataDirectory), DATABASE_NAME),
    activeDays: allRows.length,
    displayedDays: rows.length,
    rows,
    totals,
    errorGroups,
    notDoneDetails, recoveredDetails, incompleteDetails,
  };
}

export function closeStatisticsDatabases() {
  for (const database of databases.values()) database.close();
  databases.clear();
}

export function backupStatisticsDatabase(dataDirectory, destination) {
  const database = databaseFor(dataDirectory);
  const target = resolve(destination);
  rmSync(target, { force: true });
  database.exec(`VACUUM INTO '${target.replaceAll("'", "''")}'`);
  return target;
}

export function validateStatisticsDatabase(databasePath) {
  const database = new DatabaseSync(resolve(databasePath), { readOnly: true });
  try {
    const result = database.prepare('PRAGMA integrity_check').get();
    return String(result?.integrity_check || '').toLowerCase() === 'ok';
  } finally {
    database.close();
  }
}

function option(name, fallback = null) {
  const prefix = `--${name}=`;
  const value = process.argv.find((argument) => argument.startsWith(prefix));
  return value ? value.slice(prefix.length) : fallback;
}

const isMain = process.argv[1]
  && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) {
  try {
    const checkDatabase = option('check-db');
    if (checkDatabase) {
      process.stdout.write(`${JSON.stringify({ valid: validateStatisticsDatabase(checkDatabase) })}\n`);
      process.exitCode = 0;
    } else {
    const dataDirectory = resolve(option('data-dir', process.cwd()));
    const imported = importLogFiles(dataDirectory);
    const excludeEventType = option('exclude-event-type');
    const excludeLocalDate = option('exclude-local-date');
    const excluded = excludeEventType || excludeLocalDate
      ? excludeStatisticsEvents(
          dataDirectory,
          excludeEventType,
          excludeLocalDate,
          option('exclude-reason', 'Removed from statistics history.')
        )
      : 0;
    const capEventType = option('cap-event-type');
    const capLocalDate = option('cap-local-date');
    const capCount = option('cap-count');
    const capped = capEventType || capLocalDate || capCount !== null
      ? capStatisticsEvents(
          dataDirectory,
          capEventType,
          capLocalDate,
          Number(capCount),
          option('cap-reason', 'Capped statistics history.')
        )
      : 0;
    const summary = readDailyStatistics(dataDirectory, Number(option('days', '30')));
    const backupPath = option('backup');
    const backup = backupPath ? backupStatisticsDatabase(dataDirectory, backupPath) : null;
    process.stdout.write(`${JSON.stringify({ ...summary, imported, excluded, capped, backup })}\n`);
    closeStatisticsDatabases();
    }
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  }
}
