const assert = require('node:assert/strict');
const {test} = require('node:test');
const {createHash} = require('node:crypto');
const bytes = Buffer.from('WZrp test replay');
const sha = createHash('sha256').update(bytes).digest('hex');
const relay = `https://onit.lt/wzstats/arc-battlefield.php?replay=1&sha=${sha}`;
const old = `https://desktop-0467j9q.tail41fd3a.ts.net/wzstats/api/v1/replays/${sha}`;
const baseUrl = 'https://maway2000.github.io/boha/replay-analyzer.html';
const waveId = '20261124_012350_8502';
const clean = () => ({ok: true, arrayBuffer: async () => Uint8Array.from(bytes).buffer});
const index = (games) => ({ok: true, json: async () => ({format: 1, source: 'WaveHoster', games})});
const load = () => import('./replay-download.mjs');

test('existing stored BOHA links download through the public relay without a private request', async () => {
  const {downloadReplay} = await load();
  const calls = [];
  const result = await downloadReplay(old, {baseUrl, fetcher: async url => { calls.push(String(url)); return clean(); }});
  assert.deepEqual(calls, [relay]);
  assert.equal(result.sha256, sha);
  assert.deepEqual(Buffer.from(result.bytes), bytes);
});

test('new public links verify the replay checksum', async () => {
  const {downloadReplay} = await load();
  const result = await downloadReplay(relay, {baseUrl, fetcher: async () => clean()});
  assert.equal(result.sha256, sha);
});

test('a checksum mismatch never reaches parsing', async () => {
  const {downloadReplay} = await load();
  await assert.rejects(downloadReplay(old, {baseUrl, fetcher: async url => String(url) === relay
    ? {ok: true, arrayBuffer: async () => new Uint8Array([0]).buffer} : index([])}), /checksum/);
});

test('a scan block cannot fall back to another source', async () => {
  const {downloadReplay} = await load();
  let calls = 0;
  await assert.rejects(downloadReplay(old, {baseUrl, fetcher: async () => { calls++; return {ok: false, status: 422}; }}), /virus scan/);
  assert.equal(calls, 1);
});

test('a real WaveHoster ID can recover a missing stored replay', async () => {
  const {downloadReplay} = await load();
  const calls = [];
  const result = await downloadReplay(old, {baseUrl, fetcher: async url => {
    calls.push(String(url));
    if (calls.length === 1) return {ok: false, status: 404};
    if (calls.length === 2) return index([{id: waveId, replaySha256: sha}]);
    return clean();
  }});
  assert.equal(calls.at(-1), `https://api.wavehoster.net/v1/replays/${waveId}`);
  assert.equal(result.replayId, waveId);
});

test('BOHA IDs are never sent to the WaveHoster API', async () => {
  const {downloadReplay} = await load();
  const calls = [];
  await assert.rejects(downloadReplay(old, {baseUrl, fetcher: async url => {
    calls.push(String(url));
    return calls.length === 1 ? {ok: false, status: 404}
      : index([{id: 'boha-B5-20261201_025318_multiplay_p13', replaySha256: sha}]);
  }}), /404/);
  assert(calls.every(url => !url.includes('api.wavehoster.net')));
});

test('WaveHoster download failures use the checksum from the public index', async () => {
  const {downloadReplay} = await load();
  const calls = [];
  const result = await downloadReplay(`https://api.wavehoster.net/v1/replays/${waveId}`, {baseUrl, fetcher: async url => {
    calls.push(String(url));
    if (calls.length === 1) throw new TypeError('NetworkError');
    if (calls.length === 2) return index([{id: waveId, replaySha256: sha}]);
    return clean();
  }});
  assert.equal(calls.at(-1), relay);
  assert.equal(result.sha256, sha);
});

test('Bohan transfer-decoding failures use an allowlisted published match', async () => {
  const {downloadReplay} = await load();
  const calls = [];
  await downloadReplay('https://warzone2100.retropaganda.info/replays/1791721516542.wzrp', {baseUrl, fetcher: async url => {
    calls.push(String(url));
    if (calls.length === 1) throw new TypeError('NetworkError');
    if (String(url).includes('?match=')) return {ok: false, status: 404};
    if (String(url).includes('matches.json')) return {ok: true, json: async () => ({matches: [{id: 42, source_match_id: '1791721516542', replay_sha256: sha}]})};
    return clean();
  }});
  assert.equal(calls.at(-1), relay + '&research=42');
});

test('a new Bohan replay recovers through the live public lookup before any saved index', async () => {
  const {downloadReplay} = await load();
  const calls = [];
  const replayId = '1796278367983';
  const result = await downloadReplay(`https://warzone2100.retropaganda.info/replays/${replayId}.wzrp`, {baseUrl, fetcher: async url => {
    calls.push(String(url));
    if (calls.length === 1) throw new TypeError('NetworkError');
    if (String(url).includes('?match=')) return {ok: true,json: async()=>({replaySha256: sha,
      match: {id: 9909,source: 'bohan',source_match_id: replayId,replay_sha256: sha}})};
    assert(!String(url).includes('matches.json'));
    return clean();
  }});
  assert.equal(calls.at(-1), relay + '&research=9909');
  assert.equal(result.sha256, sha);
});

test('unrelated origins do not trigger recovery requests', async () => {
  const {downloadReplay} = await load();
  let calls = 0;
  await assert.rejects(downloadReplay('https://other.invalid/replays/1791721516542.wzrp', {baseUrl, fetcher: async () => { calls++; throw new TypeError('NetworkError'); }}), /NetworkError/);
  assert.equal(calls, 1);
});

test('invalid checksums and non-HTTP inputs never trigger a request', async () => {
  const {downloadReplay, publicReplayUrl} = await load();
  assert.throws(() => publicReplayUrl('../private'), /checksum/);
  assert.throws(() => publicReplayUrl(sha, -1), /match/);
  await assert.rejects(downloadReplay('file:///private', {fetcher: () => { throw new Error('must not fetch'); }}), /HTTP/);
});
