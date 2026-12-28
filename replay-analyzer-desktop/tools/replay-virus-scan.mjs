import { createReadStream, appendFileSync, existsSync, lstatSync, mkdirSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { basename, dirname, join, resolve } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

export const SCAN_PROFILE = 'defender-file-scan-v1';

export class ReplayScanError extends Error {
  constructor(message, receipt) {
    super(message);
    this.name = 'ReplayScanError';
    this.code = 'REPLAY_SCAN_BLOCKED';
    this.scanReceipt = receipt;
  }
}

export function findDefenderScanner() {
  if (process.platform !== 'win32') throw new Error('Microsoft Defender file scanning is unavailable on this operating system.');
  const root = join(process.env.ProgramData || 'C:\\ProgramData', 'Microsoft', 'Windows Defender', 'Platform');
  const candidates = [join(root, 'CurrentVersion', 'MpCmdRun.exe')];
  if (existsSync(root)) {
    const versions = readdirSync(root).filter(name => /^\d+(?:\.\d+){3}-\d+$/.test(name))
      .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
    candidates.push(...versions.map(name => join(root, name, 'MpCmdRun.exe')));
  }
  candidates.push(join(process.env.ProgramFiles || 'C:\\Program Files', 'Windows Defender', 'MpCmdRun.exe'));
  const scanner = candidates.find(file => existsSync(file) && lstatSync(file).isFile());
  if (!scanner) throw new Error('Microsoft Defender scanner was not found. The file was not cleared for processing.');
  return scanner;
}

export function runScannerProcess(executable, args, { timeoutMs = 120000, maxOutputBytes = 65536 } = {}) {
  return new Promise((resolveScan, rejectScan) => {
    let child, timer, settled = false, outputBytes = 0, stdout = '', stderr = '';
    const finish = (error, result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (error) rejectScan(error); else resolveScan(result);
    };
    const abort = reason => {
      child?.kill();
      finish(new Error(reason));
    };
    try { child = spawn(executable, args, { windowsHide: true, shell: false, stdio: ['ignore', 'pipe', 'pipe'] }); }
    catch (error) { finish(error); return; }
    const collect = (chunk, stream) => {
      if (settled) return;
      outputBytes += chunk.length;
      if (outputBytes > maxOutputBytes) { abort('Virus scan output exceeded its limit.'); return; }
      if (stream === 'stdout') stdout += chunk.toString('utf8'); else stderr += chunk.toString('utf8');
    };
    child.stdout.on('data', chunk => collect(chunk, 'stdout'));
    child.stderr.on('data', chunk => collect(chunk, 'stderr'));
    child.once('error', error => finish(error));
    child.once('close', (exitCode, signal) => finish(null, { exitCode, signal, stdout, stderr }));
    timer = setTimeout(() => abort('Virus scan timed out; the file was not cleared for processing.'), timeoutMs);
  });
}

async function fileIdentity(file) {
  const info = lstatSync(file);
  if (!info.isFile() || info.isSymbolicLink()) throw new Error('Virus scanning requires an ordinary file.');
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  const after = lstatSync(file);
  if (info.ino !== after.ino || info.size !== after.size || info.mtimeMs !== after.mtimeMs || info.ctimeMs !== after.ctimeMs) {
    throw new Error('The file changed while its identity was checked.');
  }
  return { sha256: hash.digest('hex'), bytes: after.size, inode: after.ino, modified: after.mtimeMs, changed: after.ctimeMs };
}

function audit(receipt, auditPath) {
  try {
    mkdirSync(dirname(auditPath), { recursive: true });
    appendFileSync(auditPath, JSON.stringify(receipt) + '\n', 'utf8');
  } catch (error) {
    process.stderr.write('Virus scan audit could not be saved: ' + error.message + '\n');
  }
}

export async function scanReplayFile(filePath, options = {}) {
  const file = resolve(filePath);
  const auditPath = options.auditPath || join(process.env.LOCALAPPDATA || homedir(), 'BohaReplayAnalyzer', 'security', 'file-scans.jsonl');
  const receipt = { profile: SCAN_PROFILE, provider: 'Microsoft Defender', file: basename(file), checkedAt: new Date().toISOString(), status: 'blocked' };
  try {
    const before = await fileIdentity(file);
    receipt.sha256 = before.sha256;
    receipt.bytes = before.bytes;
    const scanner = options.scannerPath || findDefenderScanner();
    const execute = options.execute || runScannerProcess;
    const result = await execute(scanner, ['-Scan', '-ScanType', '3', '-File', file, '-DisableRemediation'], { timeoutMs: options.timeoutMs ?? 120000 });
    receipt.exitCode = result.exitCode;
    if (result.exitCode !== 0 || result.signal) {
      receipt.diagnostic = (result.stdout + '\n' + result.stderr).trim().slice(-2000);
      throw new Error('Microsoft Defender did not clear this file (exit ' + result.exitCode + '). A threat may have been found or the scan failed.');
    }
    const after = await fileIdentity(file);
    if (Object.keys(before).some(key => before[key] !== after[key])) throw new Error('The file changed during the virus scan; processing was blocked.');
    receipt.status = 'clean';
    audit(receipt, auditPath);
    return receipt;
  } catch (error) {
    receipt.error = error.message || 'Virus scanning failed.';
    audit(receipt, auditPath);
    throw new ReplayScanError(receipt.error, receipt);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.length !== 3) throw new Error('Usage: node replay-virus-scan.mjs <file>');
    console.log(JSON.stringify(await scanReplayFile(process.argv[2])));
  } catch (error) {
    console.log(JSON.stringify({ status: 'blocked', error: error.message, ...(error.scanReceipt || {}) }));
    process.exitCode = 1;
  }
}
