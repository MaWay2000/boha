const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, 'live-stats.js'), 'utf8');
const context = vm.createContext({
  URLSearchParams,
  getTeamStrengthPercent: team => team.strength,
  getNormalizedTeamUserType: (_, team) => team.result,
  getTeamToneClass: () => 'tone', getTeamStrengthToneClass: () => 'tone',
  getPlayerPowerLabel: account => `${account.power}%`,
  getPlayerPowerPercent: account => account.power,
  getNumericGlobalRank: account => Number.isFinite(account?.power) ? 1 : null,
  globalTooltipAccounts: new Map([['winner0', {elo: 1824.52, games: Array(10).fill({}), winCount: 7}]]),
  getAccountExpandKey: account => account.name,
  getAccountDisplayStats: account => ({wins: account.winCount}),
  formatRecordPercentage: (wins, games) => `${Math.round(100 * wins / games)}%`,
  isBannedAccount: account => Boolean(account?.banned),
  renderMapFilterLink: (name, label, className) => `<a class="${className}" href="#map">${label}</a>`,
  formatDuration: () => '33:09',
  formatMatchDate: () => '2026.12.03',
  formatMatchTime: () => '9:17 PM',
  escapeHtml: value => String(value).replaceAll('"', '&quot;')
});
vm.runInContext(
  source.slice(source.indexOf('function getMatchTeamStrengths('), source.indexOf('function getMatchTeamPowerDifference('))
  + source.slice(source.indexOf('function getPlayerTooltipStats('), source.indexOf('function getLastUpdateTime(')),
  context
);
function team(size, strength, result) {
  return {strength, result, players: Array.from({length:size}, (_,i)=>({account:{name:result+i,power:strength}}))};
}
test('1v1 matchup layouts keep personal percentages and hide duplicate team-power labels', () => {
  const winner = team(1, 43, 'winner'), loser = team(1, 57, 'loser');
  winner.players[0].account.power = 78;
  loser.players[0].account.power = 25;
  const game = {mapName: 'RO_1v1Full', ratingMethod: 'maway-v1', teams: [winner, loser, {players: []}]};
  const map = context.renderRecentMatchMap(game);
  assert.match(map, /RO_1v1Full<\/a><span class="stats-mega-win-star"[^>]*aria-label="Mega win"[^>]*>&#9733;<\/span>/);
  const compact = context.renderCompactMatchCell(game);
  assert.match(compact, /RO_1v1Full<\/a><\/div>\s*<span class="stats-recent-map-duration" tabindex="0" data-text-tooltip="Match duration">33:09<span class="stats-mega-win-star"/);
  assert.equal((map.match(/class="stats-mega-win-star"/g) || []).length, 1);
  assert.doesNotMatch(context.renderRecentMatchMap({...game, teams: [team(1, 60, 'winner'), team(1, 40, 'loser')]}), /stats-mega-win-star/);
  for (const variant of ['chips','tiles','inline-power']) {
    const html = context.renderMatchup(game,{variant,includePlayerPower:variant !== 'inline-power'});
    assert.doesNotMatch(html,/Team power|class="stats-team-strength/);
    if (variant === 'inline-power') {
      assert.doesNotMatch(html, /\[\d+%\]/);
      assert.doesNotMatch(html, /class="stats-mega-win-star"/);
      const playerPower = Array.from(html.matchAll(/--player-power-fill: (\d+)%/g), match => Number(match[1]));
      assert.deepEqual(playerPower, [78, 25]);
      const [, encodedStats] = html.match(/data-player-stats="([^"]+)"/);
      assert.deepEqual(JSON.parse(encodedStats.replaceAll('&quot;', '"')), [
        ['Rank', '#1', 94],
        ['Player strength', '78%', 94],
        ['ELO', '1824.52', 120],
        ['Games', '10', 'activity'],
        ['Win rate', '70%', 84]
      ]);
      assert.doesNotMatch(html, /title="Player strength/);
      assert.doesNotMatch(html, /Mega win!|class="stats-upset-victory"/);
    } else {
      assert.match(html,/winner0\s*\[78%\]/);
      assert.match(html,/loser0\s*\[25%\]/);
      assert.match(html,/Mega win!/);
    }
    const fills = Array.from(html.matchAll(/--team-power-fill: (\d+)%/g), match => Number(match[1]));
    assert.deepEqual(fills, variant === 'inline-power' ? [78, 25] : []);
  }
});

test('inline power keeps full rosters and colored bars without numeric badges', () => {
  const teams = [team(5, 60, 'winner'), team(5, 80, 'loser')];
  const options = {variant: 'inline-power', showVersus: false};
  const html = context.renderMatchup({teams}, options);
  assert.doesNotMatch(html, /class="stats-team-strength"/);
  const pills = Array.from(html.matchAll(/class="stats-team stats-team-inline-power tone stats-team-power-fill" style="--team-power-fill: (\d+)%; --team-power-hue: (\d+)">\s*<div class="stats-team-roster">([\s\S]*?)<\/div>/g));
  assert.equal(pills.length, 2);
  for (const [index, [_, fill, hue, roster]] of pills.entries()) {
    assert.equal(Number(fill), teams[index].strength);
    assert.equal(Number(hue), [72, 96][index]);
    assert.equal((roster.match(/class="stats-team-player"/g) || []).length, 5);
    assert.ok(roster.includes(`${teams[index].result}4`));
    assert.doesNotMatch(roster, /\[\d+%\]/);
  }
  const uneven = context.renderMatchup({teams: [team(2, 58, 'winner'), team(3, 97, 'loser')]}, options);
  assert.match(uneven, /--team-power-fill: 58%/);
  assert.match(uneven, /--team-power-fill: 97%/);
  assert.doesNotMatch(uneven, /class="stats-team-strength"/);
  const rated = context.renderMatchup({teams, ratingMethod: 'maway-v1'}, options);
  assert.match(rated, /--team-power-fill: 60%/);
  assert.match(rated, /--team-power-fill: 80%/);
  assert.doesNotMatch(rated, /chance|class="stats-team-strength/);
  assert.doesNotMatch(context.renderMatchup({teams: [team(5, null, 'winner')]}, options), /--team-power-fill/);
});
test('team matches and multiplayer FFA retain their team strength labels', () => {
  for (const teams of [[team(2,60,'winner'),team(2,80,'loser')],[team(1,60,'winner'),team(1,80,'loser'),team(1,70,'loser')]]) {
    for (const variant of ['chips','tiles']) {
      assert.equal((context.renderMatchup({teams},{variant}).match(/Team power:/g)||[]).length,teams.length);
    }
  }
});

test('modded match chips use a unique ranked nickname when the replay slot has no key', () => {
  const fixture = vm.createContext({
    URLSearchParams,
    getNormalizedTeamUserType: (_, team) => team.userType,
    getTeamToneClass: () => 'tone',
    getAccountExpandKey: account => account.mainPublicKey || account.name,
    isBannedAccount: account => Boolean(account.banned),
    escapeHtml: value => String(value).replaceAll('"', '&quot;'),
    globalRankMap: new Map([['kt-key', 1], ['chef-key', 2]]),
    globalTooltipAccounts: new Map()
  });
  vm.runInContext(
    source.slice(source.indexOf('function getNumericGlobalRank('), source.indexOf('function getTeamStrengthToneClass('))
    + source.slice(source.indexOf('function getMatchTeamStrengths('), source.indexOf('function renderMegaWinStar('))
    + source.slice(source.indexOf('function getPlayerTooltipStats('), source.indexOf('function getLastUpdateTime(')),
    fixture
  );
  const ranked = (name, key) => ({name, mainPublicKey: key, publicKeys: new Set([key]), names: new Map([[name, 1]]), games: []});
  const kt = ranked('Kterlo', 'kt-key');
  const chef = ranked('Chef Polef', 'chef-key');
  fixture.globalTooltipAccounts.set('kt-key', kt);
  fixture.globalTooltipAccounts.set('chef-key', chef);
  fixture.globalAccountsByNickname = fixture.buildGlobalNicknameIndex([kt, chef]);
  const slots = [kt, chef].map(({name}) => ({nickname:name, account:{name, publicKeys:new Set()}}));
  const game = {mods: 'Recorded mod', teams: slots.map(player => ({players: [player]}))};
  const render = (record = game) => fixture.renderMatchup(record, {variant:'inline-power', linkToLeaderboard:true});
  const html = render();
  assert.match(html, /Rank: #1/);
  assert.match(html, /Rank: #2/);
  assert.match(html, /Rank matched by: Nickname/);
  assert.match(html, /--team-power-fill: 100%/);
  assert.doesNotMatch(render({...game, mods: ''}), /Rank: #/);
  slots[0].account.publicKeys.add('different-id');
  assert.doesNotMatch(render(), /Rank: #1/);
  slots[0].account.publicKeys.clear();
  fixture.globalAccountsByNickname = fixture.buildGlobalNicknameIndex([kt, chef, ranked('kterlo', 'other-key')]);
  assert.doesNotMatch(render(), /Rank: #1/);
  assert.match(render(), /Rank: #2/);
});

test('match metadata uses analyzer IDs or replay checksums, never source timestamps', () => {
  const sha = 'a'.repeat(64);
  const game = {id: 'bohan:1767536898695', sourceMatchId: '1767536898695'};
  assert.equal(context.renderMatchId(game), '');
  assert.equal(context.renderMatchId({...game, matchId: 12411}), '<replay-match-id>#12411</replay-match-id>');
  assert.equal(context.renderMatchId({...game, replayUrl: 'https://example.org/replays/' + sha}),
    '<replay-match-id data-replay="' + sha + '"></replay-match-id>');
  assert.equal(context.renderMatchId({matchId: -1, replaySha256: '"bad'}), '');
});
