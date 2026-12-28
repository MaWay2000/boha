import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, writeFileSync, mkdirSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes} from 'node:crypto';
import {scanText, scanDirectory, collectPrivateValues} from '../scripts/check-public-source.mjs';

test('detects an embedded saved token without including it in findings', () => {
  const value = randomBytes(24).toString('hex');
  const known = collectPrivateValues({account:{token:value}});
  const findings = scanText('const saved = ' + JSON.stringify(value) + ';', known);
  assert.ok(findings.includes('known-private-value'));
  assert.ok(!JSON.stringify(findings).includes(value));
  assert.deepEqual(scanText('{"token": ""}'), []);
});
test('detects literal credentials, credential formats and credential-bearing URLs', () => {
  const value = randomBytes(24).toString('hex');
  assert.ok(scanText('const token = "' + value + '";').includes('literal-credential'));
  const github = ['ghp', value].join('_');
  assert.ok(scanText(github).includes('credential-signature'));
  assert.ok(scanText('https://user:' + value + '@example.invalid/api').includes('url-credentials'));
  assert.ok(scanText('https://example.invalid/api?token=' + value).includes('url-secret-query'));
  assert.deepEqual(scanText('{"token": "YOUR_WORKER_TOKEN"}'), []);
});
test('rejects private data, backups and binaries before publication', () => {
  const directory = mkdtempSync(join(tmpdir(), 'boha-public-source-'));
  try {
    writeFileSync(join(directory, 'worker.json'), '{}');
    writeFileSync(join(directory, 'worker.log'), 'private runtime data');
    writeFileSync(join(directory, 'old.ps1.bak'), 'backup');
    writeFileSync(join(directory, 'node.exe'), Buffer.from([0,1,2]));
    mkdirSync(join(directory, 'examples'));
    writeFileSync(join(directory, 'examples', 'worker.example.json'), '{"token":""}');
    const result = scanDirectory(directory);
    assert.equal(result.findings.length, 4);
    assert.ok(result.findings.every(finding => finding.category === 'private-path'));
    assert.deepEqual(result.files, ['examples/worker.example.json']);
  } finally { rmSync(directory, {recursive:true, force:true}); }
});
