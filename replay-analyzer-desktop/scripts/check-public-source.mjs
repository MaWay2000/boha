import {readFileSync, readdirSync, lstatSync} from 'node:fs';
import {dirname, join, relative, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const secretKey = /^(?:password|passwd|secret|workerToken|protectedToken|apiKey|clientSecret|accessToken|refreshToken|token|authorization|basicAuth)$/i;
const privatePath = /(?:^|\/)(?:\.git|node_modules|runtime|mod-cache|data|maps|reports|backups|job-claims|pending[^/]*|recovery-[^/]*)(?:\/|$)|(?:^|\/)(?:\.env(?:\..*)?|worker\.json|interface-settings\.json|settings\.json|native-engine\.json|notification-state\.json|software-version\.json|progress-[^/]*\.json|id_rsa|id_ed25519)$|\.(?:exe|dll|sqlite(?:3)?(?:-wal|-shm)?|db|log(?:\.\d+)?|jsonl|lock|bak|pem|pfx|p12|key|wzrp|wz|zip|7z)$/i;
const signatures = [
  /-----BEGIN (?:RSA |EC |OPENSSH |DSA |ENCRYPTED )?PRIVATE KEY-----/,
  /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})\b/,
  /\bsk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{35,}\b/,
  /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/,
  /\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}/,
  /https:\/\/(?:canary\.|ptb\.)?discord(?:app)?\.com\/api\/webhooks\/\d+\/[A-Za-z0-9_-]{25,}/,
  /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/,
];
const placeholder = /^(?:YOUR_[A-Z0-9_]+|REPLACE_[A-Z0-9_]+|EXAMPLE_[A-Z0-9_]+|TEST_ONLY_[A-Z0-9_]+|CHANGE_ME)$/;
export function collectPrivateValues(value, result = []) {
  if (!value || typeof value !== 'object') return result;
  for (const [key, child] of Object.entries(value)) {
    if (secretKey.test(key) && typeof child === 'string' && child.trim().length >= 6) result.push(child);
    if (child && typeof child === 'object') collectPrivateValues(child, result);
  }
  return result;
}
export function scanText(text, privateValues = []) {
  const findings = new Set();
  if (text.includes('\0')) findings.add('binary-content');
  if (signatures.some(pattern => pattern.test(text))) findings.add('credential-signature');
  if (privateValues.some(value => value && text.includes(value))) findings.add('known-private-value');
  const assigned = /(?<![?&\w])(?:["']?(?:password|passwd|secret|workerToken|protectedToken|apiKey|clientSecret|accessToken|refreshToken|token)["']?\s*[:=]\s*["'])([^"'\r\n]{6,})["']/gi;
  for (const match of text.matchAll(assigned)) {
    const literal = match[1];
    if (!placeholder.test(literal) && !/[$`\\]/.test(literal)) findings.add('literal-credential');
  }
  for (const match of text.matchAll(/https?:\/\/[^\s"'<>`]+/gi)) {
    try {
      const url = new URL(match[0]);
      if (url.username || url.password) findings.add('url-credentials');
      if ([...url.searchParams].some(([key, value]) => secretKey.test(key) && value && !/[$`\\]/.test(value))) findings.add('url-secret-query');
    } catch { /* Dynamic source expressions are reviewed separately. */ }
  }
  return [...findings].sort();
}
export function scanDirectory(root, privateValues = []) {
  const files = [];
  const findings = [];
  function visit(directory) {
    for (const name of readdirSync(directory).sort()) {
      const absolute = join(directory, name);
      const file = relative(root, absolute).replaceAll('\\', '/');
      const info = lstatSync(absolute);
      if (info.isSymbolicLink()) { findings.push({file, category:'symbolic-link'}); continue; }
      if (privatePath.test(file)) { findings.push({file, category:'private-path'}); continue; }
      if (info.isDirectory()) { visit(absolute); continue; }
      files.push(file);
      if (!/^(?:LICENSE|\.gitignore)$|(?:\.md|\.mjs|\.cjs|\.js|\.ps1|\.json)$/i.test(file)) {
        findings.push({file, category:'unexpected-file-type'});
        continue;
      }
      for (const category of scanText(readFileSync(absolute, 'utf8'), privateValues)) findings.push({file, category});
    }
  }
  visit(root);
  return {files, findings};
}
export function main(args = process.argv.slice(2)) {
  let directory = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const privateValues = [];
  for (let index = 0; index < args.length; index++) {
    if (args[index] === '--directory' && args[index + 1]) directory = resolve(args[++index]);
    else if (args[index] === '--private-config' && args[index + 1]) {
      // Do not print private filenames, configuration content, or parse errors.
      try { collectPrivateValues(JSON.parse(readFileSync(args[++index], 'utf8').replace(/^\uFEFF/, '')), privateValues); }
      catch { console.error('Could not read a supplied private configuration. No values were displayed.'); return 1; }
    } else { console.error('Usage: check-public-source.mjs [--directory path] [--private-config path]'); return 1; }
  }
  const result = scanDirectory(directory, privateValues);
  for (const finding of result.findings) console.error(finding.file + ': ' + finding.category + '; value suppressed.');
  if (result.findings.length) return 1;
  console.log('Public source checks passed (' + result.files.length + ' files; ' + privateValues.length + ' known private values compared).');
  return 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) process.exitCode = main();
