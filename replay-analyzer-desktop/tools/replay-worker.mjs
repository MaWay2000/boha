#!/usr/bin/env node

import { appendFileSync, closeSync, createWriteStream, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { constants as osConstants, homedir, setPriority, tmpdir } from 'node:os';
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { get as httpGet } from 'node:http';
import { get as httpsGet } from 'node:https';
import { pipeline } from 'node:stream/promises';
import { gzipSync } from 'node:zlib';
import { importLogFiles, recordStatisticsLine } from './statistics-store.mjs';
import {selectNativeReplayEngine} from './replay-native-engine.mjs';
import {replayModHashes,replayModReferences} from './replay-mods.mjs';
import {scanReplayFile} from './replay-virus-scan.mjs';

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const analyzerPath = join(scriptDirectory, 'analyze-replay-outcome.mjs');
const compatibilityMapPath = join(scriptDirectory, 'version-compatibility.json');
const analyzerModPath = resolve(scriptDirectory, '..', 'analyzer-mod', 'multiplay', 'script', 'mods', 'init.js');
const once = process.argv.includes('--once');
const retryFailed = process.argv.includes('--retry-failed');
const ignoreFailed = process.argv.includes('--ignore-failed');
const retryMissing = process.argv.includes('--retry-missing');
const workerIdOption = process.argv.find((argument) => argument.startsWith('--worker-id='));
const workerId = String(workerIdOption ? workerIdOption.slice('--worker-id='.length) : '1')
  .replace(/[^a-zA-Z0-9_-]/g, '') || '1';
const configOption = process.argv.find((argument) => argument.startsWith('--config='));
const configPath = resolve(configOption
  ? configOption.slice('--config='.length)
  : join(process.env.LOCALAPPDATA || homedir(), 'BohaReplayAnalyzer', 'worker.json'));

function parsePositiveInt(value, fallback, minimum = 1) {
  const parsed = Number.parseInt(String(value), 10);
  if (!Number.isFinite(parsed) || parsed < minimum) return fallback;
  return parsed;
}

function loadConfig() {
  if (!existsSync(configPath)) {
    throw new Error(`Worker configuration not found: ${configPath}`);
  }
  const config = JSON.parse(readFileSync(configPath, 'utf8').replace(/^\uFEFF/, ''));
  const baseUrl = new URL(String(config.baseUrl || ''));
  const isSecure = baseUrl.protocol === 'https:';
  const isLocalHttp = baseUrl.protocol === 'http:'
    && ['127.0.0.1', 'localhost', '::1'].includes(baseUrl.hostname);
  if (!isSecure && !isLocalHttp) {
    throw new Error('Worker baseUrl must use HTTPS, except for a loopback-only local server.');
  }
  if (!config.token || !config.warzonePath) {
    throw new Error('Worker configuration requires token and warzonePath.');
  }
  return {
    baseUrl: baseUrl.toString().replace(/\/$/, ''),
    token: String(config.token),
    warzonePath: resolve(String(config.warzonePath)),
    pollSeconds: Math.max(
      15,
      parsePositiveInt(process.env.WZ_POLL_SECONDS, parsePositiveInt(config.pollSeconds, 300, 15), 15)
    ),
    retrySeconds: Math.max(
      5,
      parsePositiveInt(process.env.WZ_RETRY_SECONDS, parsePositiveInt(config.retrySeconds, 30, 5), 5)
    ),
  };
}

const ANALYZER_VERSION = (() => {
  const source = readFileSync(join(scriptDirectory, 'analyze-replay-outcome.mjs'), 'utf8');
  const match = source.match(/ANALYZER_VERSION\s*=\s*['"]([^'"]+)['"]/);
  return match?.[1] ?? '3.3.0';
})();
const config = loadConfig();
const logDirectory = dirname(configPath);
mkdirSync(logDirectory, { recursive: true });
const logPath = join(logDirectory, 'worker.log');
const progressPath = join(logDirectory, `progress-${workerId}.json`);
const interfaceSettingsPath = join(logDirectory, 'interface-settings.json');
const pendingDirectory = join(logDirectory, workerId === '1' ? 'pending' : `pending-${workerId}`);
const jobClaimDirectory = join(logDirectory, 'job-claims');
const lockPath = join(logDirectory, `worker-${workerId}.lock`);
const maxPendingResultAttempts = parsePositiveInt(process.env.WZ_MAX_PENDING_RESULT_ATTEMPTS, 5, 1);
const restartAfter503Failures = parsePositiveInt(process.env.WZ_RESTART_AFTER_503_FAILURES, 3, 2);
const maxLogBytes = 5 * 1024 * 1024;
const maxLogBackups = 12;
mkdirSync(pendingDirectory, { recursive: true });
mkdirSync(jobClaimDirectory, { recursive: true });

function rotateLogIfNeeded() {
  if (workerId !== '1') return;
  try {
    if (!existsSync(logPath) || statSync(logPath).size < maxLogBytes) return;
    for (let index = maxLogBackups; index >= 1; index -= 1) {
      const sourcePath = index === 1 ? logPath : `${logPath}.${index - 1}`;
      if (!existsSync(sourcePath)) continue;
      const backupPath = `${logPath}.${index}`;
      rmSync(backupPath, { force: true });
      renameSync(sourcePath, backupPath);
    }
  } catch (error) {
    if (error?.code !== 'ENOENT') {
      process.stderr.write(`Worker log rotation failed: ${error.message}\n`);
    }
  }
}

function log(message, details = undefined) {
  const workerDetails = { workerId, ...(details || {}) };
  const line = `[${new Date().toISOString()}] ${message} ${JSON.stringify(workerDetails)}`;
  process.stdout.write(`${line}\n`);
  rotateLogIfNeeded();
  appendFileSync(logPath, `${line}\n`, 'utf8');
  try {
    recordStatisticsLine(logDirectory, line);
  } catch (error) {
    process.stderr.write(`Statistics event write failed: ${error.message}\n`);
  }
}

function processExists(processId) {
  if (!Number.isInteger(processId) || processId <= 0) return false;
  try {
    process.kill(processId, 0);
    return true;
  } catch {
    return false;
  }
}

function processIsMatchingWorker(processId) {
  if (!processExists(processId)) return false;
  if (process.platform !== 'win32') return true;
  try {
    const commandLine = execFileSync('powershell.exe', [
      '-NoProfile',
      '-NonInteractive',
      '-Command',
      `(Get-CimInstance Win32_Process -Filter 'ProcessId = ${processId}').CommandLine`,
    ], {
      encoding: 'utf8',
      timeout: 5000,
      windowsHide: true,
    }).trim();
    return commandLine.includes('replay-worker.mjs')
      && commandLine.includes(`--worker-id=${workerId}`);
  } catch {
    // Preserve the lock if Windows cannot verify its owner safely.
    return true;
  }
}

function acquireWorkerLock() {
  const createLock = () => {
    const handle = openSync(lockPath, 'wx');
    writeFileSync(handle, JSON.stringify({ pid: process.pid, startedAt: new Date().toISOString() }), 'utf8');
    closeSync(handle);
  };
  try {
    createLock();
  } catch (error) {
    if (error?.code !== 'EEXIST') throw error;
    let ownerPid = 0;
    try {
      ownerPid = Number(JSON.parse(readFileSync(lockPath, 'utf8')).pid) || 0;
    } catch {
    }
    if (processIsMatchingWorker(ownerPid)) {
      log('Replay worker already running.', { ownerPid });
      return false;
    }
    rmSync(lockPath, { force: true });
    createLock();
  }
  return true;
}

function releaseWorkerLock() {
  try {
    const ownerPid = Number(JSON.parse(readFileSync(lockPath, 'utf8')).pid) || 0;
    if (ownerPid === process.pid) rmSync(lockPath, { force: true });
  } catch {
  }
}

function applySavedPriority() {
  const priorities = {
    Low: osConstants.priority.PRIORITY_LOW,
    'Below normal': osConstants.priority.PRIORITY_BELOW_NORMAL,
    Normal: osConstants.priority.PRIORITY_NORMAL,
    High: osConstants.priority.PRIORITY_HIGH,
  };
  let selected = 'Below normal';
  try {
    const settings = JSON.parse(readFileSync(interfaceSettingsPath, 'utf8').replace(/^\uFEFF/, ''));
    if (Object.hasOwn(priorities, settings.priority)) selected = settings.priority;
  } catch {
  }
  try {
    setPriority(0, priorities[selected]);
  } catch (error) {
    log('Could not apply saved priority.', { priority: selected, error: error.message });
  }
  return selected;
}

function sleep(milliseconds) {
  return new Promise((resolveSleep) => setTimeout(resolveSleep, milliseconds));
}

function writeProgress(details) {
  writeFileSync(progressPath, JSON.stringify({
    updatedAt: new Date().toISOString(),
    ...details,
  }), 'utf8');
}

async function request(path, options = {}) {
  const response = await fetch(`${config.baseUrl}${path}`, {
    ...options,
    signal: options.signal || AbortSignal.timeout(120_000),
    headers: {
      Authorization: `Bearer ${config.token}`,
      'User-Agent': 'MaWay2000-replay-worker/1.0',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  });
  const text = await response.text();
  let payload = {};
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      const contentType = String(response.headers.get('content-type') || 'unknown');
      const preview = text.replace(/\s+/g, ' ').trim().slice(0, 160);
      throw new Error(
        `Server returned HTTP ${response.status} with a non-JSON response `
        + `(${contentType})${preview ? `: ${preview}` : '.'}`,
      );
    }
  }
  if (!response.ok) {
    throw new Error(`Server returned HTTP ${response.status}: ${payload.error || text}`);
  }
  return payload;
}

async function publicRequest(path) {
  const apiBaseUrl = config.baseUrl.replace(/\/worker$/, '');
  if (apiBaseUrl === config.baseUrl) {
    throw new Error('Worker baseUrl must end with /worker.');
  }
  const response = await fetch(`${apiBaseUrl}${path}`, {
    signal: AbortSignal.timeout(30_000),
    headers: {
      Accept: 'application/json',
      'User-Agent': 'MaWay2000-replay-worker/1.0',
    },
  });
  const text = await response.text();
  let payload;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new Error(`Public API returned HTTP ${response.status} with invalid JSON.`);
  }
  if (!response.ok) {
    throw new Error(`Public API returned HTTP ${response.status}: ${payload.error || text}`);
  }
  return payload;
}

function failedMatchIdsFromLocalHistory() {
  const ids = new Set();
  const historyPaths = readdirSync(logDirectory)
    .filter((name) => /^worker\.log(?:\.\d+)?$/.test(name))
    .map((name) => join(logDirectory, name));
  for (const historyPath of historyPaths) {
    if (!existsSync(historyPath)) continue;
    const history = readFileSync(historyPath, 'utf8');
    const pattern = /(?:Saved )?Result accepted\. \{[^\r\n]*?"matchId":(\d+)[^\r\n]*?"status":"error"/g;
    for (const match of history.matchAll(pattern)) ids.add(Number(match[1]));
  }
  return [...ids].filter(Number.isInteger).sort((left, right) => left - right);
}

async function retryFailedFromLocalHistory() {
  const matchIds = failedMatchIdsFromLocalHistory();
  if (matchIds.length === 0) {
    throw new Error('No failed replay IDs were found in the local worker history.');
  }
  const status = await request('/status');
  const analyzerVersion = String(status.queue?.targetAnalyzerVersion || ANALYZER_VERSION);
  let retried = 0;
  let skippedConfirmed = 0;
  const failures = [];
  for (const matchId of matchIds) {
    try {
      const detail = await publicRequest(`/matches/${matchId}`);
      const match = detail.match;
      if (!match?.replay_sha256) throw new Error('Match detail has no replay SHA-256.');
      if (match.telemetry?.engineAnalysis?.status === 'confirmed') {
        skippedConfirmed++;
        continue;
      }
      await request('/results', {
        method: 'POST',
        body: JSON.stringify({
          matchId,
          attempts: 0,
          analysis: {
            status: 'unknown',
            evidence: 'local_retry_reset',
            analyzerVersion,
            replay: { sha256: match.replay_sha256 },
            game: { version: null },
          },
        }),
      });
      retried++;
    } catch (error) {
      failures.push({ matchId, error: error instanceof Error ? error.message : String(error) });
    }
  }
  if (retried === 0 && failures.length > 0) {
    throw new Error(`Local retry fallback failed for all ${failures.length} replay jobs.`);
  }
  return {
    retried,
    skippedConfirmed,
    failedToRequeue: failures.length,
    queue: (await request('/status')).queue || null,
  };
}

function compressedResultRequest(pendingPath) {
  return request('/results', {
    method: 'POST',
    body: gzipSync(readFileSync(pendingPath)),
    headers: { 'Content-Encoding': 'gzip' },
  });
}

function writeProgressError(errorMessage) {
  let previous = {};
  try {
    previous = JSON.parse(readFileSync(progressPath, 'utf8'));
    delete previous.updatedAt;
  } catch {
  }
  writeProgress({
    ...previous,
    state: 'error',
    error: errorMessage,
  });
}

function jobClaimPath(matchId) {
  return join(jobClaimDirectory, `${Number(matchId)}.lock`);
}

function acquireLocalJobClaim(matchId) {
  const claimPath = jobClaimPath(matchId);
  const createClaim = () => {
    const handle = openSync(claimPath, 'wx');
    try {
      writeFileSync(handle, JSON.stringify({
        pid: process.pid,
        workerId,
        matchId: Number(matchId),
        claimedAt: new Date().toISOString(),
      }), 'utf8');
    } finally {
      closeSync(handle);
    }
  };

  try {
    createClaim();
    return true;
  } catch (error) {
    if (error?.code !== 'EEXIST') throw error;
    let ownerPid = 0;
    try {
      ownerPid = Number(JSON.parse(readFileSync(claimPath, 'utf8')).pid) || 0;
    } catch {
    }
    if (processExists(ownerPid)) return false;
    rmSync(claimPath, { force: true });
    createClaim();
    return true;
  }
}

function releaseLocalJobClaim(matchId) {
  const claimPath = jobClaimPath(matchId);
  try {
    const ownerPid = Number(JSON.parse(readFileSync(claimPath, 'utf8')).pid) || 0;
    if (ownerPid === process.pid) rmSync(claimPath, { force: true });
  } catch {
  }
}

async function repairLegacyDuplicate(payload, pendingPath) {
  const analysis = payload.analysis || {};
  const repairResult = await request('/results', {
    method: 'POST',
    body: JSON.stringify({
      matchId: Number(payload.matchId),
      attempts: 1,
      analysis: {
        status: 'incomplete',
        evidence: 'worker_duplicate_state_repair',
        analyzerVersion: analysis.analyzerVersion,
        replay: { sha256: analysis.replay?.sha256 },
        game: { version: analysis.game?.version },
      },
    }),
  });
  if (repairResult.accepted !== true) {
    throw new Error('Server rejected the duplicate-state repair marker.');
  }
  const accepted = await compressedResultRequest(pendingPath);
  if (accepted.duplicate === true) {
    throw new Error('Server left the replay in a duplicate queue state after repair.');
  }
  return accepted;
}

function loadCompatibilityMap() {
  const payload = JSON.parse(readFileSync(compatibilityMapPath, 'utf8').replace(/^\uFEFF/, ''));
  if (payload?.schemaVersion !== 1 || !Array.isArray(payload.profiles)) {
    throw new Error('Version compatibility map is invalid.');
  }
  return payload.profiles.map((profile) => ({
    id: String(profile.id || ''),
    exactVersions: Array.isArray(profile.exactVersions) ? profile.exactVersions.map(String) : [],
    patterns: Array.isArray(profile.versionPatterns) ? profile.versionPatterns.map((value) => new RegExp(String(value), 'i')) : [],
    queueVersions: Array.isArray(profile.queueVersions) ? profile.queueVersions.map(String) : [],
  }));
}

const compatibilityProfiles = loadCompatibilityMap();

function compatibleProfileId(version) {
  const value = String(version || '').trim();
  const exact = compatibilityProfiles.find((profile) => profile.exactVersions.includes(value));
  if (exact) return exact.id;
  return compatibilityProfiles.find((profile) => profile.patterns.some((pattern) => pattern.test(value)))?.id || null;
}

function loadEnabledGameVersions() {
  let settings = null;
  try {
    settings = JSON.parse(readFileSync(interfaceSettingsPath, 'utf8').replace(/^\uFEFF/, ''));
  } catch {
  }
  const savedVersions = settings?.gameVersions;
  if (!savedVersions || typeof savedVersions !== 'object') {
    return { '4.7.0': config.warzonePath };
  }
  const enabledVersions = {};
  for (const [version, versionSettings] of Object.entries(savedVersions)) {
    const executablePath = String(versionSettings?.path || '').trim();
    if (version.trim() && versionSettings?.enabled === true && executablePath) {
      enabledVersions[version] = resolve(executablePath);
    }
  }
  return enabledVersions;
}

const engineIdentityCache = new Map();

function engineExecutableIdentity(profile, executablePath) {
  const cacheKey = `${profile}\u0000${executablePath}`;
  if (engineIdentityCache.has(cacheKey)) return engineIdentityCache.get(cacheKey);
  let productVersion = null;
  if (process.platform === 'win32') {
    try {
      productVersion = execFileSync('powershell.exe', [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        '& { param([string] $Path) (Get-Item -LiteralPath $Path).VersionInfo.ProductVersion }',
        executablePath,
      ], {
        encoding: 'utf8',
        timeout: 10_000,
        windowsHide: true,
      }).trim() || null;
    } catch {
    }
  }
  const identity = {
    profile,
    executable: basename(executablePath),
    productVersion,
    sha256: createHash('sha256').update(readFileSync(executablePath)).digest('hex'),
  };
  engineIdentityCache.set(cacheKey, identity);
  return identity;
}

function enabledQueueVersions(enabledProfiles) {
  const versions = new Set();
  for (const profile of compatibilityProfiles) {
    if (enabledProfiles[profile.id]) profile.queueVersions.forEach((version) => versions.add(version));
  }
  return [...versions];
}

function useServerCompatibleAnalyzerVersion(analysis, targetVersion) {
  const implementationVersion = String(analysis?.analyzerVersion || ANALYZER_VERSION);
  const serverVersion = String(targetVersion || '').trim();
  // The 3.4.x cores retain the 3.3.1 result contract. Tower Defense observations
  // have a separate server-validated proof and advertised worker capability.
  // Preserve the compatibility marker so ordinary completed history is not
  // unnecessarily requeued, while retaining the real implementation ID.
  if (['3.4.0','3.4.1','3.4.2','3.4.3','3.4.4','3.4.5','3.4.6','3.4.7','3.4.8','3.4.9','3.4.10','3.4.11','3.4.12','3.4.13'].includes(implementationVersion) && serverVersion === '3.3.1') {
    analysis.analyzerCoreVersion = implementationVersion;
    analysis.analyzerVersion = serverVersion;
  }
  return analysis;
}

function loadPendingSort() {
  try {
    const settings = JSON.parse(readFileSync(interfaceSettingsPath, 'utf8').replace(/^\uFEFF/, ''));
    const pendingSort = String(settings?.pendingSort || 'shortest');
    if (['newest', 'oldest', 'shortest', 'longest'].includes(pendingSort)) return pendingSort;
  } catch {
  }
  return 'shortest';
}

function validateLocalAnalyzer() {
  const missing = [analyzerPath, analyzerModPath].filter((path) => !existsSync(path));
  if (missing.length > 0) {
    throw new Error(`Local analyzer files are missing: ${missing.join(', ')}`);
  }
}

async function submitPendingResult(pendingPath) {
  let payload;
  try {
    payload = JSON.parse(readFileSync(pendingPath, 'utf8'));
  } catch (error) {
    const quarantinedPath = `${pendingPath}.failed`;
    renameSync(pendingPath, quarantinedPath);
    return {
      accepted: null,
      payload: null,
      error: error instanceof Error ? error.message : String(error),
      quarantined: true,
    };
  }
  payload.analysis = compactAnalysis(payload.analysis);
  payload.attempts = Number(payload.attempts || 0);
  writeFileSync(pendingPath, JSON.stringify(payload), 'utf8');
  try {
    let accepted = await compressedResultRequest(pendingPath);
    if (accepted.duplicate === true
        && accepted.workerStateRepaired !== true
        && payload.analysis?.status !== 'error') {
      log('Repairing stale queue state reported by the legacy server.', {
        matchId: Number(payload.matchId),
      });
      accepted = await repairLegacyDuplicate(payload, pendingPath);
    }
    rmSync(pendingPath, { force: true });
    return { accepted, payload, error: null };
  } catch (error) {
    payload.attempts = (Number(payload.attempts || 0) || 0) + 1;
    if (payload.attempts >= maxPendingResultAttempts) {
      const quarantinedPath = `${pendingPath}.${payload.attempts}.failed.json`;
      renameSync(pendingPath, quarantinedPath);
      return {
        accepted: null,
        payload,
        error: error instanceof Error ? error.message : String(error),
        quarantined: true,
      };
    }
    writeFileSync(pendingPath, JSON.stringify(payload), 'utf8');
    return {
      accepted: null,
      payload,
      error: error instanceof Error ? error.message : String(error),
      quarantined: false,
    };
  }
}

async function downloadReplay(url, destination, redirectCount = 0) {
  const replayUrl = new URL(url);
  const request = replayUrl.protocol === 'https:' ? httpsGet : httpGet;
  await new Promise((resolveDownload, rejectDownload) => {
    const clientRequest = request(replayUrl, {
      headers: { 'User-Agent': 'MaWay2000-replay-worker/1.0' },
    }, (response) => {
      const status = Number(response.statusCode || 0);
      const location = response.headers.location;
      if (status >= 300 && status < 400 && location) {
        response.resume();
        if (redirectCount >= 5) {
          rejectDownload(new Error('Replay download exceeded the redirect limit.'));
          return;
        }
        resolveDownload(downloadReplay(new URL(location, replayUrl).toString(), destination, redirectCount + 1));
        return;
      }
      if (status < 200 || status >= 300) {
        response.resume();
        const error = new Error(`Replay download returned HTTP ${status}.`);
        error.statusCode = status;
        rejectDownload(error);
        return;
      }
      const announcedBytes = Number(response.headers['content-length']);
      if (Number.isFinite(announcedBytes) && announcedBytes > 512 * 1024 * 1024) {
        response.resume();
        rejectDownload(new Error('Replay exceeds the 512 MiB worker limit.'));
        return;
      }
      pipeline(response, createWriteStream(destination)).then(resolveDownload, rejectDownload);
    });
    clientRequest.setTimeout(60_000, () => clientRequest.destroy(new Error('Replay download timed out.')));
    clientRequest.on('error', rejectDownload);
  });
}

async function analyzeReplay(replayPath, job, warzonePath) {
  const analyzerPath = join(scriptDirectory, 'analyze-replay-outcome.mjs');
  const analysisOutputPath = join(dirname(replayPath), 'analysis.json');
  const child = spawn(process.execPath, [analyzerPath, replayPath], {
    env: {
      ...process.env,
      WZ2100_BIN: warzonePath,
      WZ_PROGRESS_PATH: progressPath,
      WZ_REPLAY_DURATION_MS: String(Number(job.duration_ms) || ''),
      WZ_MATCH_ID: String(Number(job.id)),
      WZ_MATCH_SOURCE: String(job.source || ''),
      WZ_MATCH_MAP: String(job.map || ''),
      WZ_QUEUE_STATUS_JSON: JSON.stringify(job.queue || {}),
      WZ_REPLAY_MODS_JSON: JSON.stringify(job.mods || []),
      WZ_ANALYSIS_OUTPUT_PATH: analysisOutputPath,
    },
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let stdout = '';
  let stderr = '';
  let processError = null;
  child.stdout.on('data', (chunk) => {
    stdout = `${stdout}${chunk.toString('utf8')}`.slice(-1024 * 1024);
  });
  child.stderr.on('data', (chunk) => {
    stderr = `${stderr}${chunk.toString('utf8')}`.slice(-4000);
  });
  child.on('error', (error) => {
    processError = error;
  });
  const timeout = setTimeout(() => child.kill(), 31 * 60 * 1000);
  const result = await new Promise((resolveResult) => {
    child.once('close', (status, signal) => resolveResult({ status, signal }));
  });
  clearTimeout(timeout);
  if (processError) throw processError;
  let payload;
  try {
    payload = JSON.parse(existsSync(analysisOutputPath)
      ? readFileSync(analysisOutputPath, 'utf8')
      : stdout);
  } catch {
    throw new Error(`Analyzer returned invalid JSON (exit ${result.status}). ${stderr.trim().slice(-500)}`.trim());
  }
  if (result.status !== 0 || payload.status === 'error') {
    const error = new Error(payload.error || `Analyzer exited with code ${result.status}.`);
    if (payload.details?.stage === 'virus_scan') {
      error.code = 'REPLAY_SCAN_BLOCKED';
      error.scanReceipt = payload.details.fileScan;
    } else {
      error.engineFailure = replayEngineFailureReceipt(payload.details, result);
    }
    throw error;
  }
  return payload;
}

function replayEngineFailureReceipt(details, result) {
  const receipt = {};
  const exitCode = details?.exitCode ?? result.status;
  const signal = details?.signal ?? result.signal;
  const summary = details?.message;
  if (Number.isSafeInteger(exitCode)) receipt.exitCode = exitCode;
  if (typeof signal === 'string' && /^SIG[A-Z0-9]{1,14}$/.test(signal)) receipt.signal = signal;
  if (typeof summary === 'string' && /^(?:Game time was unchanged for \d{1,5} seconds at \d{1,12} ms|Warzone replay analysis timed out|Warzone did not start replay playback within two minutes)\.$/.test(summary)) {
    receipt.summary = summary;
  }
  const mapRecoveryStatus = details?.mapRecovery?.status;
  if (mapRecoveryStatus === 'installed' || mapRecoveryStatus === 'unavailable') receipt.mapRecoveryStatus = mapRecoveryStatus;
  return receipt;
}

function resultLogError(analysis) {
  return [analysis?.error, analysis?.details?.engineFailure?.summary].filter(Boolean).join(' ') || null;
}

function compactAnalysis(analysis) {
  const recordedNetwork = analysis?.extended?.recordedNetwork;
  const snapshots = analysis?.extended?.snapshots;
  const positionFrames = analysis?.extended?.tacticalReplay?.positionFrames;
  if ((!recordedNetwork || typeof recordedNetwork !== 'object')
      && !Array.isArray(snapshots)
      && !Array.isArray(positionFrames)) return analysis;
  const compacted = { ...analysis.extended };
  if (analysis.extended?.telemetry?.schemaVersion === 1) {
    compacted.telemetryEncoding = 'gzip+base64';
    compacted.telemetryGzipBase64 = gzipSync(JSON.stringify(analysis.extended.telemetry)).toString('base64');
    compacted.telemetry = undefined;
  }
  if (recordedNetwork && typeof recordedNetwork === 'object') {
    const json = JSON.stringify(recordedNetwork);
    compacted.recordedNetworkEncoding = 'gzip+base64';
    compacted.recordedNetworkCounts = Object.fromEntries(Object.entries(recordedNetwork)
      .filter(([, value]) => Array.isArray(value))
      .map(([name, value]) => [name, value.length]));
    compacted.recordedNetworkGzipBase64 = gzipSync(json).toString('base64');
    compacted.recordedNetwork = undefined;
  }
  if (Array.isArray(snapshots)) {
    compacted.snapshotsEncoding = 'gzip+base64';
    compacted.snapshotsCount = snapshots.length;
    compacted.snapshotsGzipBase64 = gzipSync(JSON.stringify(snapshots)).toString('base64');
    compacted.snapshots = undefined;
  }
  if (Array.isArray(positionFrames)) {
    compacted.tacticalReplay = {
      ...compacted.tacticalReplay,
      positionFramesEncoding: 'gzip+base64',
      positionFramesCount: positionFrames.length,
      positionFramesGzipBase64: gzipSync(JSON.stringify(positionFrames)).toString('base64'),
      positionFrames: undefined,
    };
  }
  return {
    ...analysis,
    extended: compacted,
  };
}

async function processNextJob() {
  validateLocalAnalyzer();
  const enabledGameVersions = loadEnabledGameVersions();
  const enabledVersionNames = enabledQueueVersions(enabledGameVersions);
  const pendingSort = loadPendingSort();
  const sourceFilter = process.env.WZ_WORKER_SOURCE_FILTER === 'wavehoster' ? '&sources=wavehoster' : '';
  const response = await request(`/jobs?limit=5&features=verified-replay-mods-v1,local-bohan-mod-cache-v1,td-outcomes-v1,mod-finalizers-v2,mod-finalizers-v3&workerId=${encodeURIComponent(`worker-${workerId}`)}&gameVersions=${encodeURIComponent(enabledVersionNames.join(','))}&pendingSort=${encodeURIComponent(pendingSort)}${sourceFilter}`);
  const jobs = Array.isArray(response.jobs) ? response.jobs : [];
  const queue = response.queue || null;
  const job = jobs[0];
  if (!job) {
    writeProgress({ state: 'idle', queue });
    return 'idle';
  }
  const matchId = Number(job.id);
  if (!acquireLocalJobClaim(matchId)) {
    log('Skipping replay already claimed by another local worker.', { matchId });
    writeProgress({ state: 'idle', queue });
    return 'duplicate';
  }

  try {
  job.queue = queue;
  const gameVersion = String(job.game_version || '');
  const sourceGameVersion = String(job.source_game_version || gameVersion);
  const engineProfile = compatibleProfileId(sourceGameVersion) || compatibleProfileId(gameVersion);
  const configuredWarzonePath = engineProfile ? enabledGameVersions[engineProfile] : null;
  if (!configuredWarzonePath) {
    throw new Error(`Replay version ${sourceGameVersion || gameVersion || 'unknown'} maps to engine profile ${engineProfile || 'none'}, which is not enabled or configured.`);
  }
  let nativeEngine = selectNativeReplayEngine(job, engineProfile, configuredWarzonePath, configPath);
  let warzonePath = nativeEngine.path;
  let engineIdentity = engineExecutableIdentity(engineProfile, warzonePath);
  if (nativeEngine.reason) log('Using configured engine; native telemetry is unavailable.', {reason:nativeEngine.reason});
  const pendingPath = join(pendingDirectory, `${Number(job.id)}.json`);
  if (existsSync(pendingPath)) {
    log('Skipping replay while its previous result is still pending upload.', { matchId });
    writeProgress({ state: 'idle', queue });
    return 'pending';
  }

  const jobProgress = {
    state: 'analyzing',
    matchId: Number(job.id),
    source: job.source,
    map: job.map,
    gameVersion,
    sourceGameVersion,
    engineProfile,
    engineExecutableVersion: engineIdentity.productVersion,
    elapsedMilliseconds: 0,
    totalMilliseconds: Number(job.duration_ms) || null,
    phase: 'downloading',
    queue,
  };
  writeProgress(jobProgress);
  log('Analyzing replay.', {
    matchId: Number(job.id),
    source: job.source,
    map: job.map,
    gameVersion,
    sourceGameVersion,
    engineProfile,
    warzonePath,
    durationMilliseconds: jobProgress.totalMilliseconds,
  });
  const workDirectory = mkdtempSync(join(tmpdir(), 'maway2000-worker-'));
  const replayPath = join(workDirectory, 'match.wzrp');
  try {
    let analysis;
    let replayFileScan;
    try {
      await downloadReplay(job.replay_url, replayPath);
    } catch (error) {
      const statusCode = Number(error?.statusCode || 0);
      if (statusCode === 409) {
        analysis = {
          status: 'error',
          evidence: 'replay_identity_mismatch',
          replay: { sha256: job.replay_sha256 },
          error: 'Archived replay bytes are unavailable because the upstream replay content changed.',
          analyzerVersion: ANALYZER_VERSION,
        };
      } else if (statusCode === 410) {
        analysis = {
          status: 'error',
          evidence: 'replay_source_unavailable',
          replay: { sha256: job.replay_sha256 },
          error: 'Archived replay bytes are no longer available locally or from the original source.',
          analyzerVersion: ANALYZER_VERSION,
        };
      } else {
        throw error;
      }
    }
    if (!analysis) {
      writeProgress({ ...jobProgress, phase: 'scanning' });
      try {
        replayFileScan = await scanReplayFile(replayPath);
        log('Replay virus scan passed.', { matchId, sha256: replayFileScan.sha256 });
      } catch (error) {
        analysis = {
          status: 'error', evidence: 'replay_virus_scan_blocked',
          replay: { sha256: job.replay_sha256 }, error: error.message,
          analyzerVersion: ANALYZER_VERSION,
          details: { fileScan: error.scanReceipt, stage: 'virus_scan' },
        };
        log('Replay blocked by virus scan.', { matchId, error: error.message });
      }
    }
    if (!analysis) {
      const downloadedSha256 = createHash('sha256').update(readFileSync(replayPath)).digest('hex');
      if (downloadedSha256 !== String(job.replay_sha256 || '').toLowerCase()) {
        analysis = {
          status: 'error',
          evidence: 'replay_identity_mismatch',
          replay: { sha256: job.replay_sha256 },
          error: `Downloaded replay SHA-256 ${downloadedSha256} does not match the archived job SHA-256 ${job.replay_sha256}.`,
          analyzerVersion: ANALYZER_VERSION,
        };
      }
    }
    try {
      if (!analysis) {
        if(job.source==='wavehoster'){
          job.mods=replayModReferences(replayModHashes(readFileSync(replayPath)),job.mods,job.source);
          nativeEngine=selectNativeReplayEngine(job,engineProfile,configuredWarzonePath,configPath);
          warzonePath=nativeEngine.path;
          engineIdentity=engineExecutableIdentity(engineProfile,warzonePath);
        }
        try { analysis = await analyzeReplay(replayPath, job, warzonePath); }
        catch (error) { if (!nativeEngine.native || error.code === 'REPLAY_SCAN_BLOCKED') throw error; analysis = {status:'error'}; }
        if (nativeEngine.native && analysis.status === 'error') {
          log('Retrying with the configured engine after native telemetry playback failed.', {matchId});
          warzonePath = configuredWarzonePath;
          engineIdentity = engineExecutableIdentity(engineProfile, warzonePath);
          analysis = await analyzeReplay(replayPath, job, warzonePath);
          analysis.details = {...analysis.details, nativeTelemetryFallback:true};
        } else if (nativeEngine.native) analysis.details = {...analysis.details, nativeEngineReceipt:nativeEngine.receipt};
      }
    } catch (error) {
      validateLocalAnalyzer();
      analysis = {
        status: 'error',
        evidence: error.code === 'REPLAY_SCAN_BLOCKED' ? 'replay_virus_scan_blocked' : 'worker_error',
        replay: { sha256: job.replay_sha256 },
        error: error instanceof Error ? error.message : String(error),
        analyzerVersion: ANALYZER_VERSION,
        ...(error.code === 'REPLAY_SCAN_BLOCKED' ? { details: { stage: 'virus_scan', fileScan: error.scanReceipt } }
          : error.engineFailure ? { details: { engineFailure: error.engineFailure } } : {}),
      };
    }
    if (replayFileScan) analysis.details = { ...analysis.details, replayFileScan };
    // Record both the configured engine profile and the exact source version
    // that selected its executable. The server uses this to mark JB jobs done
    // instead of repeatedly treating an accepted result as engine-mismatched.
    analysis.engine = { ...engineIdentity, sourceGameVersion };
    analysis = useServerCompatibleAnalyzerVersion(analysis, queue?.targetAnalyzerVersion);
    const temporaryPendingPath = `${pendingPath}.tmp`;
    analysis = compactAnalysis(analysis);
    const pendingPayload = { matchId: Number(job.id), attempts: 1, analysis };
    writeFileSync(temporaryPendingPath, JSON.stringify(pendingPayload), 'utf8');
    renameSync(temporaryPendingPath, pendingPath);
    const result = await submitPendingResult(pendingPath);
    if (!result.accepted) {
      if (result.quarantined) {
        log('Result quarantined after repeated submit failures.', {
          matchId: Number(job.id),
          reason: result.error,
        });
      } else {
        log('Result upload deferred; will retry from pending queue.', {
          matchId: Number(job.id),
          reason: result.error,
          attempts: result.payload?.attempts,
        });
      }
      writeProgress({
        ...jobProgress,
        state: 'error',
        phase: 'finalizing',
        error: result.error,
      });
    } else {
      log('Result accepted.', {
        matchId: Number(job.id),
        status: analysis.status,
        evidence: analysis.evidence || null,
        error: resultLogError(analysis),
        players: result.accepted.updatedPlayers,
        published: result.accepted.published,
        duplicate: result.accepted.duplicate === true,
      });
      writeProgress({
        ...jobProgress,
        state: 'completed',
        elapsedMilliseconds: analysis.game?.elapsedMilliseconds ?? jobProgress.totalMilliseconds,
        phase: 'complete',
      });
      if (result.accepted.duplicate === true) return 'duplicate';
    }
  } finally {
    const safePrefix = join(tmpdir(), 'maway2000-worker-');
    if (workDirectory.startsWith(safePrefix)) rmSync(workDirectory, { recursive: true, force: true });
  }
  } finally {
    releaseLocalJobClaim(matchId);
  }
  return 'processed';
}

async function submitPendingResults() {
  const pendingFiles = readdirSync(pendingDirectory).filter((name) => /^\d+\.json$/.test(name));
  for (const name of pendingFiles) {
    const pendingPath = join(pendingDirectory, name);
    const result = await submitPendingResult(pendingPath);
    if (!result.accepted) {
      if (result.quarantined) {
        log('Pending result quarantined.', {
          matchId: Number(result.payload?.matchId || 0),
          reason: result.error,
        });
      } else if (result.error) {
        log('Pending result still retrying.', {
          matchId: Number(result.payload?.matchId || 0),
          attempts: result.payload?.attempts,
          reason: result.error,
        });
      }
      continue;
    }
    log('Saved result accepted.', {
      matchId: Number(result.payload?.matchId || 0),
      status: result.payload?.analysis?.status,
      evidence: result.payload?.analysis?.evidence || null,
      error: resultLogError(result.payload?.analysis),
      players: result.accepted.updatedPlayers,
      published: result.accepted.published,
    });
  }
}

try {
  importLogFiles(logDirectory);
} catch (error) {
  process.stderr.write(`Statistics history import failed: ${error.message}\n`);
}
const selectedPriority = applySavedPriority();
log('Replay worker started.', {
  once,
  pollSeconds: config.pollSeconds,
  retrySeconds: config.retrySeconds,
  priority: selectedPriority,
  config: configPath,
});
if (retryFailed) {
  try {
    const result = await request('/retry-failed', {
      method: 'POST',
      body: '{}',
      signal: AbortSignal.timeout(30_000),
    });
    log('Failed replay jobs queued for retry.', { retried: result.retried });
    writeProgress({ state: 'idle', queue: result.queue || null });
  } catch (error) {
    const endpointError = error instanceof Error ? error.message : String(error);
    log('Retry endpoint unavailable; using local history fallback.', { error: endpointError });
    try {
      const result = await retryFailedFromLocalHistory();
      log('Failed replay jobs queued for retry.', {
        retried: result.retried,
        skippedConfirmed: result.skippedConfirmed,
        failedToRequeue: result.failedToRequeue,
        fallback: true,
      });
      writeProgress({ state: 'idle', queue: result.queue || null });
    } catch (fallbackError) {
      log('Could not retry failed replay jobs.', {
        error: fallbackError instanceof Error ? fallbackError.message : String(fallbackError),
        endpointError,
      });
      process.exitCode = 1;
    }
  }
  process.exit();
}
if (retryMissing) {
  try {
    const result = await request('/retry-missing', {
      method: 'POST',
      body: '{}',
      signal: AbortSignal.timeout(30_000),
    });
    log('404 replay downloads queued for retry.', { retried: result.retried });
    writeProgress({ state: 'idle', queue: result.queue || null });
  } catch (error) {
    log('Could not retry 404 replay downloads.', {
      error: error instanceof Error ? error.message : String(error),
    });
    process.exitCode = 1;
  }
  process.exit();
}
if (ignoreFailed) {
  try {
    const result = await request('/ignore-failed', {
      method: 'POST',
      body: '{}',
      signal: AbortSignal.timeout(30_000),
    });
    log('Failed replay jobs moved to ignored.', { ignored: result.ignored });
    writeProgress({ state: 'idle', queue: result.queue || null });
  } catch (error) {
    log('Could not move failed replay jobs to ignored.', {
      error: error instanceof Error ? error.message : String(error),
    });
    process.exitCode = 1;
  }
  process.exit();
}

if (!acquireWorkerLock()) process.exit(0);
process.on('exit', (code) => {
  log('Replay worker exited.', { code });
  releaseWorkerLock();
});
process.on('uncaughtException', (error) => {
  log('Replay worker uncaught exception.', { error: error instanceof Error ? error.stack : String(error) });
  process.exit(1);
});
process.on('unhandledRejection', (error) => {
  log('Replay worker unhandled rejection.', { error: error instanceof Error ? error.stack : String(error) });
  process.exit(1);
});
process.on('SIGINT', () => process.exit(130));
process.on('SIGTERM', () => process.exit(143));

let consecutiveFailures = 0;
let consecutiveServiceUnavailableFailures = 0;
do {
  try {
    await submitPendingResults();
    const outcome = await processNextJob();
    consecutiveFailures = 0;
    consecutiveServiceUnavailableFailures = 0;
    if (once) break;
    if (outcome === 'pending') {
      await sleep(config.retrySeconds * 1000);
    } else if (outcome === 'idle' || outcome === 'duplicate') {
      await sleep(config.pollSeconds * 1000);
    }
  } catch (error) {
    consecutiveFailures += 1;
    const errorMessage = error instanceof Error ? error.message : String(error);
    const isServiceUnavailable = /(?:\bHTTP\s*503\b|\(503\)|\b503\s*Service\s+Unavailable\b)/i.test(errorMessage);
    consecutiveServiceUnavailableFailures = isServiceUnavailable
      ? consecutiveServiceUnavailableFailures + 1
      : 0;
    const retryDelaySeconds = Math.min(600, config.retrySeconds * (2 ** Math.min(4, consecutiveFailures - 1)))
      + Math.floor(Math.random() * 6);
    log('Worker cycle failed.', {
      error: errorMessage,
      consecutiveFailures,
      consecutiveServiceUnavailableFailures,
      retryDelaySeconds,
    });
    writeProgressError(errorMessage);
    if (once) {
      process.exitCode = 1;
      break;
    }
    if (consecutiveServiceUnavailableFailures >= restartAfter503Failures) {
      log('Worker exiting for automatic restart after repeated HTTP 503 responses.', {
        consecutiveServiceUnavailableFailures,
        restartAfter503Failures,
      });
      process.exitCode = 75;
      break;
    }
    await sleep(retryDelaySeconds * 1000);
  }
} while (true);
