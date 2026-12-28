#!/usr/bin/env node
import {isArcMwMod,augmentArcMwAnalysis,auditArcMwV156} from './replay-arc-mw.mjs';
import {readArcMwOutcome,ARC_MW_OUTCOME_MOD} from './replay-arc-mw-outcome.mjs';
import {replayPacketTail,stalledAtPacketTail} from './replay-packet-tail.mjs';

import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { decodeReplayNetwork } from './decode-replay-network.mjs';
import replayTelemetry from './replay-telemetry.cjs';
import {replayModHashes,installReplayMods,canInstallReplayTelemetry} from './replay-mods.mjs';
import {installTowerDefenseObserver,readTowerDefenseOutcome,readNativeTowerDefenseOutcome,TD_NATIVE_MODS} from './replay-td-outcome.mjs';
import {installArcPositionRecorder} from './replay-arc-positions.mjs';
import {readNativeTelemetry} from './replay-native-telemetry.mjs';
import {scanReplayFile} from './replay-virus-scan.mjs';

const ANALYZER_VERSION = '3.4.13';

function buildUnitProduction(recordedNetwork) {
  if (!recordedNetwork || recordedNetwork.error || !Array.isArray(recordedNetwork.productionTimeline)) {
    return null;
  }

  const production = {};
  for (const event of recordedNetwork.productionTimeline) {
    const player = Number(event?.player);
    const design = event?.design;
    if (!Number.isInteger(player) || player < 0 || player > 31 || !design) continue;

    const weaponIds = Array.isArray(design.weapons)
      ? design.weapons.map((weapon) => Number(weapon)).filter(Number.isInteger).slice(0, 16)
      : [];
    const signature = [
      design.droidType,
      design.body,
      design.brain,
      design.propulsion,
      design.repairUnit,
      design.ecm,
      design.sensor,
      design.construct,
    ].map((value) => Number(value) || 0).concat(weaponIds.join(',')).join(':');
    const playerKey = String(player);
    const units = production[playerKey] ||= {};
    if (!units[signature]) {
      units[signature] = {
        signature,
        name: String(design.templateName || 'Unknown unit').slice(0, 255),
        bodyId: Number.isInteger(Number(design.body)) ? Number(design.body) : null,
        propulsionId: Number.isInteger(Number(design.propulsion)) ? Number(design.propulsion) : null,
        weaponIds,
        count: 0,
      };
    }
    units[signature].count++;
  }

  return Object.fromEntries(
    Object.entries(production).map(([player, units]) => [player, Object.values(units)]),
  );
}
const SCRIPT_DIRECTORY = dirname(fileURLToPath(import.meta.url));
const ANALYZER_MOD_DIRECTORY = resolve(SCRIPT_DIRECTORY, '..', 'analyzer-mod');
const SNAPSHOT_INTERVAL_SECONDS = Math.min(60, Math.max(5,
  Number(process.env.WZ_SNAPSHOT_INTERVAL_SECONDS) || 15));
const GAME_TIME_STALL_SECONDS = 60;
const REPLAY_END_GRACE_SECONDS = 15;
const TIME_LIMIT_DRAW_TOLERANCE_MILLISECONDS = 5000;
const MAP_DATABASE_ORIGIN = 'https://maps.wz2100.net';
const MAP_DOWNLOAD_MAX_BYTES = 64 * 1024 * 1024;

function outputResult(result, pretty = false) {
  const output = `${JSON.stringify(result, null, pretty ? 2 : 0)}\n`;
  if (process.env.WZ_ANALYSIS_OUTPUT_PATH) {
    writeFileSync(process.env.WZ_ANALYSIS_OUTPUT_PATH, output, 'utf8');
  } else {
    process.stdout.write(output);
  }
}

function fail(message, details = undefined) {
  const result = { status: 'error', error: message };
  if (details) result.details = details;
  outputResult(result, true);
  process.exitCode = 1;
}

function findWarzone() {
  const candidates = [
    process.env.WZ2100_BIN,
    process.platform === 'win32'
      ? join(process.env.LOCALAPPDATA || '', 'Microsoft', 'WindowsApps', 'warzone2100.exe')
      : null,
    process.platform === 'win32' ? 'warzone2100.exe' : 'warzone2100',
  ].filter(Boolean);

  return candidates.find((candidate) => !candidate.includes('\\') && !candidate.includes('/') || existsSync(candidate));
}

function extractExtendedReport(logText) {
  const match = logText.match(/__REPORTextended__(.*?)__ENDREPORTextended__/s);
  if (!match) return null;
  return JSON.parse(match[1]);
}

function extractPeriodicReports(logText) {
  return [...logText.matchAll(/__REPORT__(.*?)__ENDREPORT__/gs)].map((match) => JSON.parse(match[1]));
}

function extractTacticalFrames(debugText) {
  return [...debugText.matchAll(/__WZTACTICAL__(.*?)__ENDWZTACTICAL__/gs)].map((match) => JSON.parse(match[1]));
}

function readTacticalFrames(logsDir) {
  if (!existsSync(logsDir)) return [];
  return readdirSync(logsDir)
    .filter((name) => /^(?:init|maway-arc-positions)\.\d+\.log$/i.test(name))
    .flatMap((name) => extractTacticalFrames(readFileSync(join(logsDir, name), 'utf8')))
    .sort((left, right) => left.time - right.time);
}

function readReplayTelemetry(logsDir, complete, durationMilliseconds, nativeTelemetry) {
  const texts = existsSync(logsDir) ? readdirSync(logsDir)
    .filter((name) => /^(?:init|maway-arc-events)\.\d+\.log$/i.test(name))
    .map((name) => readFileSync(join(logsDir, name), 'utf8')) : [];
  const parsed = replayTelemetry.parseLogs(texts);
  return replayTelemetry.compile(parsed.records, { complete, durationMilliseconds,
    malformedRecords: parsed.malformedRecords, nativeTelemetry });
}


function prepareEngineReplay(replayBuffer) {
  if (replayBuffer.length < 12 || replayBuffer.readUInt32BE(0) !== 0x575a7270) {
    return { buffer: replayBuffer, omittedModHashes: [], gameTimeLimitMinutes: null };
  }
  const headerLength = replayBuffer.readUInt32BE(4);
  const header = JSON.parse(replayBuffer.subarray(8, 8 + headerLength).toString('utf8'));
  const rawGameTimeLimitMinutes = Number(header.gameOptions?.game?.gameTimeLimitMinutes);
  const gameTimeLimitMinutes = Number.isFinite(rawGameTimeLimitMinutes) && rawGameTimeLimitMinutes >= 0
    ? rawGameTimeLimitMinutes
    : null;
  const requiredModHashes = replayModHashes(replayBuffer);
  const humanIndexes = (header.gameOptions?.['netplay.players'] || []).flatMap((player, index) =>
    player.allocated === true && player.ai < 0 && player.isSpectator !== true ? [index] : []);
  return {buffer:replayBuffer,omittedModHashes:[],requiredModHashes,gameTimeLimitMinutes,hasMapMod:header.gameOptions?.game?.isMapMod===true,humanIndexes,gameVersion:header.gameOptions?.versionString};
}

function isTimeLimitDraw(players, elapsedMilliseconds, gameTimeLimitMinutes, replayIncomplete) {
  if (replayIncomplete || !Number.isFinite(gameTimeLimitMinutes) || gameTimeLimitMinutes <= 0
      || !Number.isFinite(elapsedMilliseconds)) return false;
  const limitMilliseconds = gameTimeLimitMinutes * 60 * 1000;
  const endedAtTimeLimit = Math.abs(elapsedMilliseconds - limitMilliseconds)
    <= TIME_LIMIT_DRAW_TOLERANCE_MILLISECONDS;
  if (!endedAtTimeLimit) return false;
  const competitors = players.filter((player) => player.state !== 'spectator');
  return competitors.length > 0
    && competitors.every((player) => !['winner', 'loser'].includes(player.state));
}

function writeAnalyzerProgress(details) {
  const progressPath = process.env.WZ_PROGRESS_PATH;
  if (!progressPath) return;
  let queue = null;
  try {
    queue = JSON.parse(process.env.WZ_QUEUE_STATUS_JSON || 'null');
  } catch {
  }
  writeFileSync(progressPath, JSON.stringify({
    state: 'analyzing',
    updatedAt: new Date().toISOString(),
    matchId: Number(process.env.WZ_MATCH_ID) || null,
    source: process.env.WZ_MATCH_SOURCE || null,
    map: process.env.WZ_MATCH_MAP || null,
    queue,
    ...details,
  }), 'utf8');
}

function latestGameTime(logsDir) {
  if (!existsSync(logsDir)) return null;
  const logName = readdirSync(logsDir).find((name) => /^gamelog_.*\.log$/i.test(name));
  if (!logName) return null;
  const buffer = readFileSync(join(logsDir, logName));
  const tail = buffer.subarray(Math.max(0, buffer.length - 1024 * 1024)).toString('utf8');
  const reports = extractPeriodicReports(tail);
  return reports.at(-1)?.gameTime ?? null;
}

function hasCompleteExtendedReport(logsDir) {
  if (!existsSync(logsDir)) return false;
  const logName = readdirSync(logsDir).find((name) => /^gamelog_.*\.log$/i.test(name));
  if (!logName) return false;
  const buffer = readFileSync(join(logsDir, logName));
  const tail = buffer.subarray(Math.max(0, buffer.length - 1024 * 1024)).toString('utf8');
  return tail.includes('__ENDREPORTextended__');
}

function findMissingReplayMap(run, debugPath) {
  let diagnostics = String(run?.stderr || '');
  if (existsSync(debugPath)) {
    diagnostics += `\n${readFileSync(debugPath, 'utf8').slice(-32000)}`;
  }
  const match = diagnostics.match(
    /Missing map used for replay:\s*"([^"\r\n]+)"\s*\(hash:\s*([a-f0-9]{64})\)/i,
  );
  if (!match) return null;
  return { name: match[1].trim(), hash: match[2].toLowerCase() };
}

function getMapCacheDirectory() {
  if (process.env.WZ_MAP_CACHE_DIR) return resolve(process.env.WZ_MAP_CACHE_DIR);
  if (process.env.LOCALAPPDATA) {
    return join(process.env.LOCALAPPDATA, 'BohaReplayAnalyzer', 'maps');
  }
  return join(tmpdir(), 'BohaReplayAnalyzer-maps');
}

async function recoverMissingReplayMap(missingMap, workDir) {
  const recovery = {
    status: 'unavailable',
    requestedName: missingMap.name,
    requestedHash: missingMap.hash,
    source: MAP_DATABASE_ORIGIN,
  };
  try {
    const cacheDirectory = getMapCacheDirectory();
    const cachePath = join(cacheDirectory, `${missingMap.hash}.wz`);
    if (existsSync(cachePath)) {
      const cachedMap = readFileSync(cachePath);
      const cachedHash = createHash('sha256').update(cachedMap).digest('hex');
      if (cachedMap.length <= MAP_DOWNLOAD_MAX_BYTES && cachedHash === missingMap.hash) {
        const workMapsDirectory = join(workDir, 'maps');
        mkdirSync(workMapsDirectory, { recursive: true });
        cpSync(cachePath, join(workMapsDirectory, `${missingMap.hash}.wz`));
        return {
          status: 'installed',
          requestedName: missingMap.name,
          databaseName: missingMap.name,
          requestedHash: missingMap.hash,
          source: 'cache',
        };
      }
    }

    const infoResponse = await fetch(
      `${MAP_DATABASE_ORIGIN}/api/v1/maps/${missingMap.hash}/info.json`,
      { redirect: 'follow', signal: AbortSignal.timeout(15000) },
    );
    if (infoResponse.status === 404) {
      return { ...recovery, reason: 'The exact map hash is not available in the map database.' };
    }
    if (!infoResponse.ok) {
      return { ...recovery, reason: `Map database returned HTTP ${infoResponse.status}.` };
    }

    const mapInfo = await infoResponse.json();
    const download = mapInfo?.download;
    if (String(download?.hash || '').toLowerCase() !== missingMap.hash) {
      return { ...recovery, reason: 'Map database returned a different map hash.' };
    }
    const repository = String(download?.repo || '');
    const downloadPath = String(download?.path || '');
    const pathParts = downloadPath.split('/');
    const announcedBytes = Number(download?.size);
    if (!/^(?:[2-9]p|10p)$/.test(repository)
        || pathParts.length < 2
        || pathParts.some((part) => !part || part === '.' || part === '..' || /[\\?#]/.test(part))
        || !Number.isSafeInteger(announcedBytes)
        || announcedBytes <= 0
        || announcedBytes > MAP_DOWNLOAD_MAX_BYTES) {
      return { ...recovery, reason: 'Map database returned unsafe download metadata.' };
    }

    let source = 'cache';
    if (!existsSync(cachePath) || statSync(cachePath).size !== announcedBytes) {
      const downloadUrl = `https://github.com/Warzone2100/maps-${repository}/releases/download/${pathParts.map(encodeURIComponent).join('/')}`;
      const mapResponse = await fetch(downloadUrl, {
        redirect: 'follow',
        signal: AbortSignal.timeout(60000),
      });
      if (!mapResponse.ok) {
        return { ...recovery, reason: `Official map download returned HTTP ${mapResponse.status}.` };
      }
      const mapBuffer = Buffer.from(await mapResponse.arrayBuffer());
      if (mapBuffer.length !== announcedBytes || mapBuffer.length > MAP_DOWNLOAD_MAX_BYTES) {
        return { ...recovery, reason: 'Downloaded map size did not match the database record.' };
      }
      mkdirSync(cacheDirectory, { recursive: true });
      const temporaryCachePath = `${cachePath}.tmp`;
      writeFileSync(temporaryCachePath, mapBuffer);
      rmSync(cachePath, { force: true });
      renameSync(temporaryCachePath, cachePath);
      source = 'download';
    }

    const workMapsDirectory = join(workDir, 'maps');
    mkdirSync(workMapsDirectory, { recursive: true });
    cpSync(cachePath, join(workMapsDirectory, `${missingMap.hash}.wz`));
    return {
      status: 'installed',
      requestedName: missingMap.name,
      databaseName: String(mapInfo.name || missingMap.name),
      requestedHash: missingMap.hash,
      source,
    };
  } catch (error) {
    return {
      ...recovery,
      reason: error instanceof Error ? error.message : String(error),
    };
  }
}

function terminateProcessTree(child) {
  if (!child || !Number.isInteger(child.pid) || child.pid <= 0) return;
  if (process.platform === 'win32') {
    const killer = spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], {
      windowsHide: true,
      stdio: 'ignore',
    });
    const fallback = () => {
      try {
        if (!child.killed) child.kill();
      } catch {
      }
    };
    killer.once('error', fallback);
    killer.once('close', (status) => {
      if (status !== 0) fallback();
    });
    return;
  }
  child.kill('SIGKILL');
}

async function runWarzone(warzone, args, workDir, packetTail) {
  const logsDir = join(workDir, 'logs');
  const debugPath = join(workDir, 'warzone.log');
  const totalMilliseconds = Number(process.env.WZ_REPLAY_DURATION_MS) || null;
  const startedAt = Date.now();
  const child = spawn(warzone, args, {
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, WZ_REPLAY_TELEMETRY_FILE: join(workDir, 'native-telemetry.jsonl') },
  });
  let stderr = '';
  let processError = null;
  let timedOut = false;
  let replayLoadError = null;
  let replayCompleted = false;
  let replayIncomplete = false;
  let lastGameTime = -1;
  let lastProgressAt = startedAt;
  let terminationRequested = false;
  const stopWarzone = () => {
    if (terminationRequested) return;
    terminationRequested = true;
    terminateProcessTree(child);
  };

  child.stderr.on('data', (chunk) => {
    stderr = `${stderr}${chunk.toString('utf8')}`.slice(-4000);
  });
  child.stdout.resume();
  child.on('error', (error) => {
    processError = error;
  });

  const progressTimer = setInterval(() => {
    try {
      if (existsSync(debugPath)) {
        const debugTail = readFileSync(debugPath, 'utf8').slice(-16000);
        if (/Could not load replay file|Failed to load a save game/i.test(debugTail)) {
          replayLoadError = 'Warzone rejected the replay before playback started.';
          stopWarzone();
          return;
        }
      }
      const now = Date.now();
      if (hasCompleteExtendedReport(logsDir)) {
        replayCompleted = true;
        writeAnalyzerProgress({
          elapsedMilliseconds: lastGameTime >= 0 ? lastGameTime : null,
          totalMilliseconds,
          phase: 'finalizing',
        });
        stopWarzone();
        return;
      }
      const gameTime = latestGameTime(logsDir);
      if (Number.isFinite(gameTime) && gameTime !== lastGameTime) {
        lastGameTime = gameTime;
        lastProgressAt = now;
        writeAnalyzerProgress({ elapsedMilliseconds: gameTime, totalMilliseconds, phase: 'replay' });
      } else if (lastGameTime >= 0) {
        const nearReplayEnd = Number.isFinite(totalMilliseconds)
          && totalMilliseconds - lastGameTime <= SNAPSHOT_INTERVAL_SECONDS * 1000 + 2000;
        const stallSeconds = nearReplayEnd ? REPLAY_END_GRACE_SECONDS : GAME_TIME_STALL_SECONDS;
        if (now - lastProgressAt >= stallSeconds * 1000) {
          if (nearReplayEnd || stalledAtPacketTail(packetTail, lastGameTime, SNAPSHOT_INTERVAL_SECONDS, totalMilliseconds)) {
            replayIncomplete = true;
          } else {
            replayLoadError = `Game time was unchanged for ${stallSeconds} seconds at ${lastGameTime} ms.`;
          }
          stopWarzone();
        }
      } else if (lastGameTime < 0 && Date.now() - startedAt > 2 * 60 * 1000) {
        replayLoadError = 'Warzone did not start replay playback within two minutes.';
        stopWarzone();
      }
    } catch {
      // A partially written log record will be retried on the next update.
    }
  }, 1500);

  const timeout = setTimeout(() => {
    timedOut = true;
    stopWarzone();
  }, 30 * 60 * 1000);

  const completion = await new Promise((resolveCompletion) => {
    child.once('close', (status, signal) => resolveCompletion({ status, signal }));
  });
  clearInterval(progressTimer);
  clearTimeout(timeout);

  return {
    ...completion,
    replayCompleted,
    replayIncomplete,
    error: processError
      || (replayLoadError ? new Error(replayLoadError) : null)
      || (timedOut ? new Error('Warzone replay analysis timed out.') : null),
    stderr,
  };
}

function normalizeSnapshotPlayer(player) {
  return {
    position: player.position,
    state: player.usertype || 'unknown',
    score: player.score ?? null,
    kills: player.kills ?? null,
    structureKills: player.structureKills ?? null,
    droidsBuilt: player.droidsBuilt ?? null,
    droidsLost: player.droidsLost ?? null,
    droidsAlive: player.droids ?? null,
    structuresBuilt: player.structuresBuilt ?? null,
    structuresLost: player.structuresLost ?? null,
    structuresAlive: player.structs ?? null,
    researchComplete: player.researchComplete ?? null,
    power: player.power ?? null,
    oilRigs: player.oilRigs ?? null,
    healthPercent: player.hp ?? null,
    experience: player.summExp ?? null,
    recentPowerLost: player.recentPowerLost ?? null,
    recentDroidPowerLost: player.recentDroidPowerLost ?? null,
    recentStructurePowerLost: player.recentStructurePowerLost ?? null,
    recentPowerWon: player.recentPowerWon ?? null,
    recentResearchPerformance: player.recentResearchPerformance ?? null,
    recentResearchPotential: player.recentResearchPotential ?? null,
  };
}

const replayArgument = process.argv[2];
if (!replayArgument) {
  fail('Usage: node analyze-replay-outcome.mjs <replay.wzrp>');
} else {
  const replayPath = resolve(replayArgument);
  if (!existsSync(replayPath)) {
    fail(`Replay not found: ${replayPath}`);
  } else {
    const warzone = findWarzone();
    if (!warzone) {
      fail('Warzone 2100 was not found. Set WZ2100_BIN to the executable path.');
    } else {
      const replayFileScan = await scanReplayFile(replayPath).catch(error => {
        fail(error.message, { stage: 'virus_scan', fileScan: error.scanReceipt });
        return null;
      });
      if (replayFileScan) {
      const replayBuffer = readFileSync(replayPath);
      if (createHash('sha256').update(replayBuffer).digest('hex') !== replayFileScan.sha256) {
        fail('The replay changed after its virus scan; processing was blocked.', { stage: 'virus_scan' });
      } else {
      const engineReplay = prepareEngineReplay(replayBuffer);
      let recordedNetwork = null;
      try {
        recordedNetwork = decodeReplayNetwork(replayBuffer);
      } catch (error) {
        recordedNetwork = { error: error.message || 'Replay network decoding failed.' };
      }
      const workDir = mkdtempSync(join(tmpdir(), 'wzstats-outcome-'));
      const replayDir = join(workDir, 'replay', 'multiplay');
      const analyzerScriptDir = join(workDir, 'multiplay');
      const debugPath = join(workDir, 'warzone.log');
      const startedAt = Date.now();

      try {
        mkdirSync(replayDir, { recursive: true });
        const modProof = await installReplayMods(replayBuffer, {
          references: JSON.parse(process.env.WZ_REPLAY_MODS_JSON || '[]'),
          cacheDirectory: process.env.WZ_REPLAY_MOD_CACHE || join(SCRIPT_DIRECTORY,'..','mod-cache'),
          workDirectory: workDir,
          source: process.env.WZ_MATCH_SOURCE,
        });
        const tdObserver = process.env.WZ_MATCH_SOURCE === 'wavehoster' && process.env.WZ_TD_OBSERVER !== '0'
          ? installTowerDefenseObserver({required: modProof.required, workDirectory: workDir, gameVersion: engineReplay.gameVersion, hasMapMod: engineReplay.hasMapMod}) : null;
        const tdNative = process.env.WZ_MATCH_SOURCE === 'wavehoster' && engineReplay.gameVersion === '4.7.0'
          && !engineReplay.hasMapMod && modProof.required.length === 1 && TD_NATIVE_MODS.includes(modProof.required[0]);
        // Mod scripts may use the same init.js path. Preserve their gameplay code.
        // Engine game reports remain available; optional telemetry is unavailable.
        const optionalTelemetry = canInstallReplayTelemetry(modProof.required, engineReplay.hasMapMod);
        if (optionalTelemetry) cpSync(join(ANALYZER_MOD_DIRECTORY, 'multiplay'), analyzerScriptDir, { recursive: true });
        let arcPositionRecorder=null,recorderUnavailable=null;
        const replaySource = process.env.WZ_MATCH_SOURCE;
        const useModRecorder = replaySource === 'wavehoster' || replaySource === 'bohan' || modProof.required.some(isArcMwMod);
        if (process.env.WZ_ARC_OBSERVER !== '0' && useModRecorder && !optionalTelemetry) {
          const observerPaths=['multiplay/script/rules/init.js','multiplay/script/mods/init.js','multiplay/script/mods/maway-arc-positions.js','multiplay/script/mods/maway-arc-events.js'];
          const before=new Map(observerPaths.map(relative=>{const file=join(workDir,relative);return [file,existsSync(file)?readFileSync(file):null];}));
          try{
            arcPositionRecorder=installArcPositionRecorder({required:modProof.required,workDirectory:workDir,gameVersion:engineReplay.gameVersion,
              hasMapMod:engineReplay.hasMapMod,enginePath:warzone});
            if(!arcPositionRecorder)recorderUnavailable='This engine or embedded-map script layout is not supported by the passive script recorder.';
          }catch(error){
            for(const [file,bytes]of before){if(bytes===null)rmSync(file,{force:true});else writeFileSync(file,bytes);}
            recorderUnavailable=error.message;
          }
        }
        writeFileSync(join(replayDir, 'probe.wzrp'), engineReplay.buffer);

        writeAnalyzerProgress({
          elapsedMilliseconds: 0,
          totalMilliseconds: Number(process.env.WZ_REPLAY_DURATION_MS) || null,
          phase: 'starting',
        });
        const warzoneArguments = [
          `--configdir=${workDir}`,
          ...(modProof.mounts||[]).map(mod=>`--mod_mp=${mod.name}`),
          '--loadreplay=probe',
          '--autogame',
          '--headless',
          '--nosound',
          '--noassert',
          `--debug=${process.env.WZ_REPLAY_DEBUG || 'error'}`,
          '--flush-debug-stderr',
          '--gamelog-output=log',
          `--gamelog-frameinterval=${SNAPSHOT_INTERVAL_SECONDS}`,
          `--debugfile=${debugPath}`,
        ];
        const packetTail = replayPacketTail(replayBuffer);
        let run = await runWarzone(warzone, warzoneArguments, workDir, packetTail);
        let mapRecovery = null;
        if (!run.replayCompleted && !run.replayIncomplete && (run.error || run.status !== 0)) {
          const missingMap = findMissingReplayMap(run, debugPath);
          if (missingMap) {
            writeAnalyzerProgress({
              elapsedMilliseconds: 0,
              totalMilliseconds: Number(process.env.WZ_REPLAY_DURATION_MS) || null,
              phase: 'downloading-map',
            });
            mapRecovery = await recoverMissingReplayMap(missingMap, workDir);
            if (mapRecovery.status === 'installed') {
              rmSync(join(workDir, 'logs'), { recursive: true, force: true });
              rmSync(join(workDir, 'cache'), { recursive: true, force: true });
              rmSync(debugPath, { force: true });
              run = await runWarzone(warzone, warzoneArguments, workDir, packetTail);
            }
          }
        }

        if (!run.replayCompleted && !run.replayIncomplete && (run.error || run.status !== 0)) {
          const failureMessage = mapRecovery?.status === 'unavailable'
            ? `Missing replay map "${mapRecovery.requestedName}" (${mapRecovery.requestedHash}) is not available in the official map database.`
            : 'Warzone could not complete the replay.';
          fail(failureMessage, {
            exitCode: run.status,
            signal: run.signal,
            message: run.error?.message,
            stderr: run.stderr?.trim().slice(-2000),
            mapRecovery,
          });
        } else {
          const logsDir = join(workDir, 'logs');
          const logName = existsSync(logsDir)
            ? readdirSync(logsDir).find((name) => /^gamelog_.*\.log$/i.test(name))
            : null;
          const logText = logName ? readFileSync(join(logsDir, logName), 'utf8') : '';
          const snapshots = extractPeriodicReports(logText);
          const finalReport = extractExtendedReport(logText);
          // A complete report may have been flushed while the watchdog stopped playback.
          if (finalReport && Array.isArray(finalReport.playerData)) run.replayIncomplete = false;
          const report = finalReport || (run.replayIncomplete ? snapshots.at(-1) : null);
          const tacticalFrames = readTacticalFrames(logsDir);

          if (!report || !Array.isArray(report.playerData)) {
            fail('Warzone completed without a final extended game report.');
          } else {
            writeAnalyzerProgress({
              elapsedMilliseconds: report.game?.timeGameEnd ?? report.gameTime ?? null,
              totalMilliseconds: Number(process.env.WZ_REPLAY_DURATION_MS) || (report.game?.timeGameEnd ?? report.gameTime ?? null),
              phase: 'finalizing',
            });
            const players = report.playerData.map((player) => ({
              index: player.index,
              position: player.position,
              name: player.name,
              publicKey: player.publicKey || null,
              team: player.team,
              state: player.usertype || 'unknown',
              leftAtMilliseconds: player.playerLeftGameTime ?? null,
              droidsAlive: player.droids ?? null,
              structuresAlive: player.structs ?? null,
              droidsBuilt: player.droidsBuilt ?? null,
              droidsLost: player.droidsLost ?? null,
              structuresBuilt: player.structuresBuilt ?? null,
              structuresLost: player.structuresLost ?? null,
              kills: player.kills ?? null,
              structureKills: player.structureKills ?? null,
              researchComplete: player.researchComplete ?? null,
              power: player.power ?? null,
              oilRigs: player.oilRigs ?? null,
              healthPercent: player.hp ?? null,
              experience: player.summExp ?? null,
              faction: player.faction ?? null,
              colour: player.colour ?? null,
              recentDroidPowerLost: player.recentDroidPowerLost ?? null,
              recentStructurePowerLost: player.recentStructurePowerLost ?? null,
              recentPowerLost: player.recentPowerLost ?? null,
              recentPowerWon: player.recentPowerWon ?? null,
              recentResearchPerformance: player.recentResearchPerformance ?? null,
              recentResearchPotential: player.recentResearchPotential ?? null,
              score: player.score ?? null,
            }));
            const elapsedMilliseconds = report.game?.timeGameEnd ?? report.gameTime ?? null;
            const timedDraw = !tdObserver && !tdNative && isTimeLimitDraw(
              players,
              Number(elapsedMilliseconds),
              engineReplay.gameTimeLimitMinutes,
              run.replayIncomplete,
            );
            if (timedDraw) {
              for (const player of players) {
                if (player.state !== 'spectator') player.state = 'contender';
              }
            }
            const winners = players.filter((player) => player.state === 'winner');
            const losers = players.filter((player) => player.state === 'loser');
            const loadedMods = String(report.game?.mods || '').split(',').map(value=>value.trim());
            const modsMounted = (modProof.mounts||[]).every(mod=>loadedMods.includes(mod.name)||loadedMods.includes(mod.hash));
            const outcomeOptions = {incomplete: run.replayIncomplete, modsMounted, cheated: report.game?.cheated === true};
            const arcMwOutcome=readArcMwOutcome({required:modProof.required,observer:arcPositionRecorder?.arcMw,
              texts:existsSync(logsDir)?readdirSync(logsDir).filter(name=>/^init\.\d+\.log$/i.test(name)).map(name=>readFileSync(join(logsDir,name),'utf8')):[],
              humanIndexes:engineReplay.humanIndexes||[],players,elapsedMilliseconds:Number(elapsedMilliseconds),...outcomeOptions});
            const tdOutcome = arcMwOutcome || (tdNative ? readNativeTowerDefenseOutcome(modProof.required, engineReplay.humanIndexes || [], players, outcomeOptions) : readTowerDefenseOutcome(
              existsSync(logsDir) ? readdirSync(logsDir).filter(name => /^init\.\d+\.log$/i.test(name)).map(name => readFileSync(join(logsDir, name), 'utf8')) : [],
              tdObserver, engineReplay.humanIndexes || [], players,
              outcomeOptions));
            const confirmed = modsMounted && (tdObserver || tdNative || modProof.required.includes(ARC_MW_OUTCOME_MOD) ? Boolean(tdOutcome) : (timedDraw || (!run.replayIncomplete && winners.length > 0 && losers.length > 0)));
            const nativeTelemetry = await readNativeTelemetry(join(workDir, 'native-telemetry.jsonl'), {
              complete: !run.replayIncomplete && modsMounted, durationMilliseconds: elapsedMilliseconds,
            });
            if (nativeTelemetry) nativeTelemetry.engineSha256 = createHash('sha256').update(readFileSync(warzone)).digest('hex');
            if (nativeTelemetry && !nativeTelemetry.complete) {
              process.stderr.write(`Native telemetry incomplete: ${JSON.stringify({rawRecords:nativeTelemetry.rawRecords,errors:nativeTelemetry.errors})}\n`);
            }
            const eventTelemetry = readReplayTelemetry(logsDir, modsMounted && !run.replayIncomplete
              && (optionalTelemetry || arcPositionRecorder?.eventRecorder?.allPlayerEventsVerified===true), elapsedMilliseconds, nativeTelemetry);

            const researchTimeline = (Array.isArray(report.researchComplete) ? report.researchComplete : []).map(event => ({timeMilliseconds:event.time ?? null,position:event.position ?? null,research:event.name ?? null,structureId:event.struct ?? null}));
            const arcMwAnalysis = arcPositionRecorder?.arcMw ? augmentArcMwAnalysis({players,researchTimeline,unitProduction:buildUnitProduction(recordedNetwork),telemetry:eventTelemetry}) : null;
            const result = {
              analyzerVersion: ANALYZER_VERSION,
              details: {replayFileScan,...(run.replayIncomplete && packetTail ? {replayCoverage:packetTail} : {}),modSupport:{profile:'automatic-verified-mods-v1',mounts:modProof.mounts||[],...(recorderUnavailable?{recorderUnavailable}:{})},...(mapRecovery ? {mapRecovery} : {}),
                ...(nativeTelemetry ? {nativeTelemetryCoverage:{profile:nativeTelemetry.profile,complete:eventTelemetry.native?.complete===true,rawRecords:nativeTelemetry.rawRecords,errors:nativeTelemetry.errors,eventCount:nativeTelemetry.events?.length}} : {}),
                ...(tdOutcome ? {modOutcome: tdOutcome} : {}), ...(arcPositionRecorder ? {arcPositionRecorder} : {})},
              unitProduction: arcMwAnalysis?.unitProduction ?? buildUnitProduction(recordedNetwork),
              status: !modsMounted ? 'error' : (run.replayIncomplete ? 'incomplete' : (confirmed ? 'confirmed' : 'unknown')),
              ...(!modsMounted ? {error:'Warzone did not confirm mounting every recorded replay mod.'} : {}),
              evidence: run.replayIncomplete
                ? 'replay_ended_without_final_report'
                : (confirmed
                    ? (tdOutcome ? (tdNative ? 'warzone_engine_td_final_state' : 'warzone_mod_script_final_state')
                        : mapRecovery?.status === 'installed'
                        ? 'warzone_engine_final_state_with_recovered_map'
                        : timedDraw
                        ? 'warzone_engine_time_limit_draw'
                        : engineReplay.omittedModHashes.length > 0
                        ? 'warzone_engine_final_state_without_unavailable_replay_mods'
                        : 'warzone_engine_final_state')
                    : 'no_final_winner_state'),
              replay: {
                file: basename(replayPath),
                sha256: createHash('sha256').update(replayBuffer).digest('hex'),
                engineReplayModified: false,
                requiredModHashes: modProof.required,
                verifiedModHashes: modProof.verified,
                loadedModHashes: modsMounted ? modProof.required : [],
                modsVerified: true,
                omittedModHashes: engineReplay.omittedModHashes,
                incomplete: run.replayIncomplete,
              },
              game: {
                version: report.game?.version ?? null,
                mods: report.game?.mods ?? null,
                modHashes: report.game?.modHashes ?? null,
                map: report.game?.mapName ?? null,
                mapHash: report.game?.mapHash ?? null,
                elapsedMilliseconds,
                gameTimeLimitMinutes: engineReplay.gameTimeLimitMinutes,
                timeLimitDraw: timedDraw,
                timeout: report.game?.timeout ?? null,
                cheated: report.game?.cheated ?? null,
              },
              teams: [...new Set(players.map((player) => player.team))].map((team) => ({
                team,
                state: players.find((player) => player.team === team)?.state || 'unknown',
                playerIndexes: players.filter((player) => player.team === team).map((player) => player.index),
              })),
              players: arcMwAnalysis?.players ?? players,
              extended: {
                telemetry: eventTelemetry,
                researchTimeline: arcMwAnalysis?.researchTimeline ?? researchTimeline,
                snapshots: snapshots.map((snapshot) => ({
                  timeMilliseconds: snapshot.gameTime ?? null,
                  players: (Array.isArray(snapshot.playerData) ? snapshot.playerData : []).map(normalizeSnapshotPlayer),
                })),
                frameIntervalSeconds: SNAPSHOT_INTERVAL_SECONDS,
                recordedNetwork,
                tacticalReplay: {
                  mode: tacticalFrames.length > 0 ? 'exact-object-positions' : 'commands-and-aggregate-snapshots',
                  exactObjectPositions: tacticalFrames.length > 0,
                  aggregateFrameIntervalSeconds: SNAPSHOT_INTERVAL_SECONDS,
                  positionFrameIntervalSeconds: tacticalFrames[0]?.interval ? tacticalFrames[0].interval / 1000 : null,
                  positionFrameSchema: tacticalFrames.length > 0 ? {
                    droids: ['id', 'player', 'x', 'y', 'health', 'droidType', 'order'],
                    structures: ['id', 'player', 'x', 'y', 'health', 'statType', 'status'],
                  } : null,
                  positionFrames: tacticalFrames,
                  commandEventCounts: recordedNetwork?.error ? null : {
                    production: recordedNetwork.productionTimeline?.length || 0,
                    construction: recordedNetwork.constructionOrders?.length || 0,
                    attack: recordedNetwork.attackOrders?.length || 0,
                    research: recordedNetwork.researchOrders?.length || 0,
                    departures: recordedNetwork.playerDepartures?.length || 0,
                  },
                },
                availability: {
                  researchTimeline: true,
                  aggregateSnapshots: true,
                  snapshotIntervalSeconds: SNAPSHOT_INTERVAL_SECONDS,
                  buildAndLossDeltasFromSnapshots: true,
                  exactUnitPositions: tacticalFrames.length > 0,
                  exactStructurePositions: tacticalFrames.length > 0,
                  commandDestinations: !recordedNetwork?.error,
                  individualUnitTypes: false,
                  individualWeaponStatistics: false,
                  damageDealt: eventTelemetry.availability.damage.available === true,
                  chatMessages: !recordedNetwork?.error,
                  exactDefeatReason: false,
                  remainingFactories: false,
                  inactivityDefeatDetails: false,
                  unitDesignsFromManufactureCommands: !recordedNetwork?.error,
                  constructionOrderTimeline: !recordedNetwork?.error,
                  attackOrderTimeline: !recordedNetwork?.error,
                  playerActivityFromCommands: !recordedNetwork?.error,
                },
              },
              analysisMilliseconds: Date.now() - startedAt,
            };
            const arcMwAcceptance=auditArcMwV156(result);
            if(arcMwAcceptance){
              result.details={...result.details,arcMwAcceptance};
              process.stderr.write(`Arc-Mw acceptance: ${JSON.stringify(arcMwAcceptance)}\n`);
            }
            outputResult(result);
          }
        }
      } catch(error) {
        fail(error.message||'Replay setup or playback failed.',{stage:error.code === 'REPLAY_SCAN_BLOCKED' ? 'virus_scan' : 'replay_setup_or_playback', ...(error.scanReceipt ? {fileScan:error.scanReceipt} : {})});
      } finally {
        const safePrefix = join(tmpdir(), 'wzstats-outcome-');
        if (process.env.WZ_KEEP_WORKDIR === '1') {
          process.stderr.write(`Analyzer work directory retained at ${workDir}\n`);
        } else if (workDir.startsWith(safePrefix)) {
          rmSync(workDir, { recursive: true, force: true });
        }
      }
      }
      }
    }
  }
}
