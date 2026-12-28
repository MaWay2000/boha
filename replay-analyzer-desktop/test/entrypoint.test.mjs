import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const analyzer = fileURLToPath(new URL('../tools/analyze-replay-outcome.mjs', import.meta.url));

test('the standalone entry point loads its complete dependency set and returns usage as JSON', () => {
  const result = spawnSync(process.execPath, [analyzer], {encoding:'utf8',timeout:15000,windowsHide:true});
  assert.equal(result.status, 1);
  const message = JSON.parse(result.stdout);
  assert.equal(message.status, 'error');
  assert.match(message.error, /^Usage:/);
  assert.ok(!result.stderr.includes('ENOENT'));
});

test('Windows server configuration rejects remote HTTP, embedded credentials and URL query secrets', {skip:process.platform !== 'win32'}, () => {
  const gui = fileURLToPath(new URL('../tools/replay-analyzer-gui.ps1', import.meta.url));
  const command = [
    "$ErrorActionPreference='Stop'",
    "$tokens=$null; $errors=$null",
    "$ast=[System.Management.Automation.Language.Parser]::ParseFile($args[0],[ref]$tokens,[ref]$errors)",
    "$definition=$ast.Find({param($node) $node -is [System.Management.Automation.Language.FunctionDefinitionAst] -and $node.Name -eq 'Normalize-WorkerServerUrl'},$true)",
    "Invoke-Expression $definition.Extent.Text",
    "$script:legacyWorkerServerUrl=''; $script:localWorkerServerUrl='http://127.0.0.1/api'",
    "if ((Normalize-WorkerServerUrl 'https://example.invalid/api/') -ne 'https://example.invalid/api') { throw 'HTTPS normalization failed' }",
    "if ((Normalize-WorkerServerUrl 'http://127.0.0.1/api') -ne 'http://127.0.0.1/api') { throw 'Loopback normalization failed' }",
    "foreach($url in @('http://example.invalid/api',('https://'+'user:example'+'@example.invalid/api'),('https://example.invalid/api?'+'token=EXAMPLE_VALUE'),'https://example.invalid/api#fragment')) {",
    "  $rejected=$false; try { [void](Normalize-WorkerServerUrl $url) } catch { $rejected=$true }; if(-not $rejected) { throw 'Invalid server URL was accepted' }",
    "}",
    "'Server URL checks passed.'",
  ].join('\n');
  // Pass the path via a temporary process environment variable, not shell interpolation.
  const script = command.replace('$args[0]', '$env:BOHA_TEST_GUI_PATH');
  const result = spawnSync('powershell.exe', ['-NoProfile','-Command',script], {
    env:{...process.env,BOHA_TEST_GUI_PATH:gui},encoding:'utf8',timeout:15000,windowsHide:true,
  });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Server URL checks passed/);
});
