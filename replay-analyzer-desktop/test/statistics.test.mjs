import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {parseStatisticsLine, recordStatisticsLine, readDailyStatistics, closeStatisticsDatabases} from '../tools/statistics-store.mjs';
import {replayPacketTail, stalledAtPacketTail} from '../tools/replay-packet-tail.mjs';

test('statistics keep confirmed, incomplete and retry evidence separate and deduplicate accepted replays', () => {
  const directory = mkdtempSync(join(tmpdir(), 'boha-statistics-'));
  const at = '2026-01-02T12:00:00.000Z';
  const confirmed = '[' + at + '] Result accepted. ' + JSON.stringify({matchId:1,status:'confirmed'});
  const duplicate = '[2026-01-02T12:01:00.000Z] Saved result accepted. ' + JSON.stringify({matchId:1,status:'confirmed'});
  const incomplete = '[' + at + '] Result accepted. ' + JSON.stringify({matchId:2,status:'incomplete',evidence:'replay_ended_without_final_report'});
  const retry = '[' + at + '] Result upload deferred. ' + JSON.stringify({matchId:3,reason:'HTTP 503'});
  try {
    for (const line of [confirmed, confirmed, duplicate, incomplete, retry]) recordStatisticsLine(directory, line);
    const result = readDailyStatistics(directory);
    assert.equal(result.totals.Done, 1);
    assert.equal(result.totals.Incomplete, 1);
    assert.equal(result.totals.NotDone, 0);
    assert.equal(result.totals.Retry, 1);
    assert.equal(result.incompleteDetails.length, 1);
    assert.equal(parseStatisticsLine('not a valid statistics event'), null);
  } finally {
    closeStatisticsDatabases();
    rmSync(directory, {recursive:true, force:true});
  }
});
test('malformed packet tails cannot establish an outcome, and stalls must match recorded timing', () => {
  assert.equal(replayPacketTail(Buffer.alloc(32)), null);
  const proof = {lastPacketTimeMilliseconds:60000,footerTimeMilliseconds:120000};
  assert.equal(stalledAtPacketTail(null,60000), false);
  assert.equal(stalledAtPacketTail(proof,60000,15,120000), true);
  assert.equal(stalledAtPacketTail(proof,20000,15,120000), false);
  assert.equal(stalledAtPacketTail(proof,60000,15,180000), false);
});
