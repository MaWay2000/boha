import test from 'node:test';
import assert from 'node:assert/strict';
import {campaignProfiles} from './progress.mjs';

const groups = [
  {id:'one', label:'Last Refuge - Mission 1',mods:['a'],modVersion:35},
  {id:'two', label:'Last Refuge - Mission 2',mods:['b','c']}
];
function game(id, reason, result='loser') {
  const first = reason.startsWith('refuge:');
  return {group:first ? 'one' : 'two',map:first ? 'LastRefuge35' : 'Echo03x12',
    participants:[{id,name:'Player',result,resultReason:reason}], modsVerified:true,
    status:'stats-only',durationMilliseconds:1900000,startedAt:'2026-12-17T10:00:00Z'};
}
test('same nickname on different profiles does not combine campaign wins', () => {
  const rows = campaignProfiles({groups,games:[
    game('a','refuge:held:Base:24','winner'),game('b','dead-air:rescued:Extraction','winner')]});
  assert.equal(rows.length,2);
  assert.ok(!rows.some(p => p.best.every(m => m?.won)));
});
test('keeps best wave and reverse landing zone order, including after a rename', () => {
  const games = [game('a','refuge:lost:Base:17'),game('a','refuge:lost:Base:4'),
    game('a','dead-air:left:Alpha'),game('a','dead-air:lost:Delta')];
  games[0].participants[0].name='Old';
  const [p] = campaignProfiles({groups,games});
  assert.match(p.best[0].label,/Wave 17/);
  assert.match(p.best[1].label,/LZ Alpha/);
  assert.equal(p.names.size,2);
});
test('accepts verified legacy wins and ignores invalid and pending outcomes', () => {
  const games = [game('a','refuge:held:Base:30','winner'),game('a','dead-air:transmitted:Bravo','winner'),
    {...game('b','dead-air:rescued:Extraction','winner'),modsVerified:false},
    {...game('c','refuge:held:Base:30','winner'),durationMilliseconds:500},
    {...game('d','refuge:lost:Base:2',null),status:'pending'},
    {...game('e','refuge:lost:Base:3'),group:'unrelated'}];
  const rows = campaignProfiles({groups,games});
  assert.equal(rows.length,1);
  assert.ok(rows[0].best.every(m=>m?.won));
});
