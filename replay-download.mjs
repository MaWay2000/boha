const relay = 'https://onit.lt/wzstats/arc-battlefield.php';
const storedOrigin = 'https://desktop-0467j9q.tail41fd3a.ts.net';
const waveOrigin = 'https://api.wavehoster.net';
const bohanOrigin = 'https://warzone2100.retropaganda.info';
const hashPattern = /^[a-f0-9]{64}$/;
const waveIdPattern = /^\d{8}_\d{6}_\d+$/;
const maxBytes = 64 * 1024 * 1024;

export function publicReplayUrl(sha, matchId) {
  if (!hashPattern.test(sha)) throw new Error('Invalid replay checksum.');
  const url = new URL(relay);
  url.searchParams.set('replay', '1');
  url.searchParams.set('sha', sha);
  if (matchId != null) {
    if (!Number.isSafeInteger(matchId) || matchId < 1) throw new Error('Invalid published match.');
    url.searchParams.set('research', String(matchId));
  }
  return url.href;
}

export async function downloadReplay(value, {fetcher = fetch, baseUrl = import.meta.url, onProgress = () => {}} = {}) {
  const url = new URL(value);
  if (!['https:', 'http:'].includes(url.protocol)) throw new Error('Replay URLs must use HTTP or HTTPS.');
  const id = /(?:^|\/)(\d{8}_\d{6}_\d+)(?:\.wzrp)?$/.exec(url.pathname)?.[1]
    || /(\d{10,})(?:\.wzrp)?$/.exec(url.pathname)?.[1] || '';
  const storedHash = url.origin === storedOrigin
    ? /^\/wzstats\/api\/v1\/replays\/([a-f0-9]{64})$/.exec(url.pathname)?.[1]
    : url.origin === new URL(relay).origin && url.pathname === new URL(relay).pathname
      && url.searchParams.get('replay') === '1' ? url.searchParams.get('sha') : '';

  async function download(href, expectedHash, replayId = id) {
    onProgress('Downloading replay…');
    const response = await fetcher(href, {signal: AbortSignal.timeout(30000), credentials: 'omit'});
    if (response.status === 422) {
      const error = new Error('The replay virus scan did not clear this file. Download and analysis were blocked.');
      error.code = 'REPLAY_SCAN_BLOCKED';
      throw error;
    }
    if (!response.ok) throw new Error(`Replay download failed with HTTP ${response.status}.`);
    if (Number(response.headers?.get('content-length')) > maxBytes) throw new Error('Replay exceeds the download size limit.');
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength > maxBytes) throw new Error('Replay exceeds the download size limit.');
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const sha256 = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
    if (expectedHash && sha256 !== expectedHash) throw new Error('The downloaded replay does not match the saved replay checksum.');
    return {bytes, sha256, replayId};
  }

  async function waveGame(predicate) {
    for (const indexUrl of [new URL('stats/published/wavehoster.json', baseUrl), `${relay}?feed=1`]) {
      try {
        const response = await fetcher(indexUrl, {cache: 'no-store', signal: AbortSignal.timeout(8000), credentials: 'omit'});
        if (!response.ok) continue;
        const index = await response.json();
        const game = index.format === 1 && index.source === 'WaveHoster'
          && Array.isArray(index.games) && index.games.find(item => hashPattern.test(item.replaySha256 || '') && predicate(item));
        if (game) return game;
      } catch (_) { /* A saved index may remain available while the live feed is down. */ }
    }
    return null;
  }

  if (storedHash) {
    if (!hashPattern.test(storedHash)) throw new Error('Invalid replay checksum.');
    const matchId = url.searchParams.has('research') ? Number(url.searchParams.get('research')) : null;
    try { return await download(publicReplayUrl(storedHash, matchId), storedHash); }
    catch (error) {
      if (error.code === 'REPLAY_SCAN_BLOCKED') throw error;
      // Only real WaveHoster IDs can be recovered from its upstream API.
      const game = await waveGame(item => item.replaySha256 === storedHash && waveIdPattern.test(item.id));
      if (!game) throw error;
      return download(`${waveOrigin}/v1/replays/${game.id}`, storedHash, game.id);
    }
  }

  try { return await download(url.href); }
  catch (error) {
    if (error.code === 'REPLAY_SCAN_BLOCKED') throw error;
    if (url.origin === waveOrigin && /^\/v1\/replays\/\d{8}_\d{6}_\d+$/.test(url.pathname)) {
      const game = await waveGame(item => item.id === id);
      if (game) return download(publicReplayUrl(game.replaySha256), game.replaySha256, game.id);
    }
    if (url.origin === bohanOrigin && /^\/replays\/\d+\.wzrp$/.test(url.pathname)) {
      let live;
      try {
        const response = await fetcher(`${relay}?match=${id}`,
          {cache: 'no-store', signal: AbortSignal.timeout(10000), credentials: 'omit'});
        if (response.ok) live = await response.json();
      } catch (_) { /* The saved publication remains available during a relay outage. */ }
      const current = live?.match;
      if (current?.source === 'bohan' && Number.isSafeInteger(current.id) && current.id > 0
          && String(current.source_match_id) === id && hashPattern.test(live.replaySha256 || '')
          && current.replay_sha256 === live.replaySha256) {
        return download(publicReplayUrl(live.replaySha256, current.id), live.replaySha256);
      }
      const response = await fetcher(new URL('stats/published/matches.json', baseUrl),
        {cache: 'no-store', signal: AbortSignal.timeout(10000), credentials: 'omit'});
      if (response.ok) {
        const index = await response.json();
        const match = (index.matches || []).find(item => String(item.source_match_id) === id
          && hashPattern.test(item.replay_sha256 || '') && Number.isSafeInteger(item.id) && item.id > 0);
        if (match) return download(publicReplayUrl(match.replay_sha256, match.id), match.replay_sha256);
      }
    }
    throw error;
  }
}
