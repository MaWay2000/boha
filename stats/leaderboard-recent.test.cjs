const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, 'live-stats.js'), 'utf8');

function loadMatchRenderers(context) {
  context.URLSearchParams = URLSearchParams;
  context.modCatalog = {'92e4e53bc6638a83c6d3c2791342230cc7993bc6d52f801e35bfab93bf3f00e6': {
    name: '2x Module Cost Mod', summary: 'Raises module prices.'
  }};
  vm.runInContext(source.slice(source.indexOf('function renderMatchMod('), source.indexOf('function getMatchTeamPowerDifference(')), context);
  vm.runInContext(source.slice(source.indexOf('function renderMegaWinStar('), source.indexOf('function renderRecentMatchMap(')), context);
  vm.runInContext(source.slice(source.indexOf('function renderReplayAnalysisLink('), source.indexOf('function formatDate(')), context);
  context.getMatchTeamStrengths = game => game.teams;
  context.getUpsetWinningTeams = () => [];
}

test('map links supply the full name to the styled tooltip and keep the match filter target', () => {
  const context = vm.createContext({
    escapeHtml: value => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;'),
    getMapMatchesUrl: name => `index.html?matchesMap=${encodeURIComponent(name)}`,
  });
  vm.runInContext(source.slice(source.indexOf('function renderMapFilterLink('), source.indexOf('function renderMapProfileLinks(')), context);
  const link = context.renderMapFilterLink('Mero "Oval" & Trap', 'Mero…', 'stats-recent-map-name');
  assert.match(link, /data-map-tooltip="Mero &quot;Oval&quot; &amp; Trap"/);
  assert.match(link, /href="index\.html\?matchesMap=Mero%20%22Oval%22%20%26%20Trap"/);
  assert.doesNotMatch(link, /\stitle=/);
  assert.match(link, />Mero…<\/a>/);
});

test('right panel switches between recent matches, a profile and selected-player no-data state', () => {
  const heading = {textContent: ''};
  const context = vm.createContext({
    playerGamesElement: {innerHTML: '', closest: () => null}, playerGamesTitleElement: {innerHTML: ''},
    playerGamesMetaElement: {textContent: ''}, playerGamesActionsElement: {innerHTML: ''},
    playerRecentLabelElement: {}, playerRecentTableElement: {}, leaderboardRecentMatchesElement: {},
    playerProfileElement: {innerHTML: ''}, document: {querySelector: () => heading},
    activeExpandedAccountKey: null, expandedAccounts: new Set(), selectedLeaderboard: '2v2',
    getAccountExpandKey: account => account.id, escapeHtml: value => String(value),
    resetPlayerGamesView() {}, renderPlayerProfile(account) { context.profile = account; },
    renderPlayerRankMenu: () => '', bindPlayerRankMenu() {}, filterVisibleAccounts: accounts => accounts,
    visiblePlayerGameCount: 20, activeExpandedPlayerGameKey: null,
    getPlayerGameKey: game => game.id,
    renderPlayerGameActions() {},
    comparePlayerGames: (left, right) => right.endDate - left.endDate,
    getPlayerGameOutcome: () => ({label: 'Won', className: 'stats-win'}),
    getReplaySource: () => ({replayUrl: 'https://replay.test/game.wzrp', label: 'Bohan', pageUrl: ''}),
    getReplayAnalyzerUrl: () => 'replay-analyzer.html',
    renderMatchup(game, options) { context.matchupOptions = options; return '<div class="stats-team-inline-power">Team roster</div>'; },
    renderMapFilterLink: name => `<a class="stats-recent-map-name" href="#${name}">${name}</a>`,
    formatMatchDate: () => '2026.11.24',
    formatMatchTime: () => '2:53 AM', formatDuration: () => '26:00',
    bindCopyButtons() {}, bindPlayerGameJumpLinks() {}
  });
  const banStart = source.indexOf('function isBannedAccount(');
  vm.runInContext(source.slice(banStart, source.indexOf('function filterVisibleAccounts(', banStart)), context);
  loadMatchRenderers(context);
  vm.runInContext(source.slice(source.indexOf('function renderPlayerGames('), source.indexOf('function setPlayerGameRowExpanded(')), context);
  const player = {id: 'one', name: 'Player', mainPublicKey: 'player-key', games: []};
  context.renderPlayerGames([player]);
  assert.equal(context.leaderboardRecentMatchesElement.hidden, false);
  assert.equal(context.playerRecentTableElement.hidden, true);
  assert.equal(context.profile, null);
  assert.equal(heading.textContent, 'Recent matches');
  assert.match(context.playerGamesTitleElement.innerHTML, /2v2/);
  context.activeExpandedAccountKey = 'one';
  context.renderPlayerGames([player]);
  assert.equal(context.leaderboardRecentMatchesElement.hidden, true);
  assert.equal(context.playerRecentTableElement.hidden, false);
  assert.equal(context.profile, player);
  player.games.push({id: 'game', endDate: 1, mapName: 'NTW', duration: 1560,
    teams: [{players: [{account: player, eloDelta: 1.65}]}]});
  context.playerGamesElement.querySelectorAll = () => [];
  context.renderPlayerGames([player]);
  assert.equal(context.matchupOptions.variant, 'inline-power');
  assert.equal(context.matchupOptions.highlightedAccountKey, 'one');
  assert.equal(context.matchupOptions.clickablePlayerTiles, true);
  assert.match(context.playerGamesElement.innerHTML, /stats-matchup"><div class="stats-team-inline-power">Team roster/);
  assert.match(context.playerGamesElement.innerHTML, /<td class="stats-recent-match-meta">\s*<div class="stats-recent-map-heading"><a class="stats-recent-map-name" href="#NTW">NTW<\/a><\/div>\s*<span class="stats-recent-map-duration" tabindex="0" data-text-tooltip="Match duration">26:00<\/span>\s*<span class="stats-recent-match-date">\s*<span class="stats-date-day">2026\.11\.24<\/span>\s*<span class="stats-date-time">2:53 AM<\/span>\s*<\/span>\s*<\/td>/);
  assert.match(context.playerGamesElement.innerHTML, /stats-player-match-summary">[\s\S]*?>Won<\/span>[\s\S]*?>\+1\.65<\/span>\s*<\/div>\s*<\/td>\s*<td class="stats-matchup">/);
  assert.match(context.playerGamesElement.innerHTML, /aria-label="Analyze match"[^>]*><img src="assets\/match-analysis-scan\.png"/);
  assert.doesNotMatch(context.playerGamesElement.innerHTML, /stats-player-game-detail-row/);
  assert.equal((context.playerGamesElement.innerHTML.match(/<td(?:\s|>)/g) || []).length, 4);
  context.renderPlayerGames([], [player]);
  assert.equal(context.leaderboardRecentMatchesElement.hidden, true);
  assert.match(context.playerGamesTitleElement.innerHTML, /No data/);
  assert.match(context.playerProfileElement.innerHTML, /No data for Player/);
  assert.doesNotMatch(context.playerProfileElement.innerHTML, /data-profile-nicknames/);
  context.activeExpandedAccountKey = null;
  context.renderPlayerGames([player]);
  assert.equal(context.leaderboardRecentMatchesElement.hidden, false);
  assert.equal(context.profile, null);
});

function matchFixture(sidebar) {
  const actions = [];
  const context = vm.createContext({
    matchesElement: {innerHTML: '', querySelectorAll: () => []}, leaderboardRecentMatchesElement: sidebar ? {hidden: false} : null,
    matchesSourceElement: sidebar ? null : {}, arcRecentGames: [], mergeRecentGames: (main, arc) => [...main, ...arc],
    renderMatchMapOptions() {}, getActiveMatchFilterCount: () => 1, matchFilterCountElement: null,
    matchesSearchQuery: 'keep', normalizeSearchQuery: value => value,
    matchesRecentGameSearch: (game, query) => !query || game.mapName.includes(query),
    matchesAdvancedFilters: game => game.allowed,
    compareMatches: (a, b) => b.endDate - a.endDate, visibleMatchCount: 2,
    INITIAL_MATCH_LIMIT: 30, MATCH_LIMIT_STEP: 50,
    renderMapSummary() {}, renderMatchActions: (...values) => actions.push(values),
    getReplaySource: game => ({replayUrl: game.replayUrl, label: 'Replay source', pageUrl: 'https://source.test/'}),
    escapeHtml: value => String(value), formatMatchDate: value => String(value), formatMatchTime: () => 'time',
    renderRecentMatchMap: game => game.mapName, renderMapFilterLink: name => name,
    formatDuration: value => String(value), renderMatchup: () => 'players',
    getReplayAnalyzerUrl: url => 'analyzer?replay=' + url
  });
  loadMatchRenderers(context);
  vm.runInContext(source.slice(source.indexOf('function renderMatches('), source.indexOf('function getSuccessfulMapPlayers(')), context);
  return {context, actions};
}

test('desktop sidebar extends past the first batch and stops at the last whole row', () => {
  const {context, actions} = matchFixture(true);
  const children = [];
  let tableBottom = 3049;
  const insert = (html) => {
    for (const _ of html.matchAll(/<tr>/g)) {
      const height = children.length % 2 ? 80 : 60;
      const bottom = (children.at(-1)?.getBoundingClientRect().bottom ?? 50) + height;
      const row = {
        querySelectorAll: () => [],
        getBoundingClientRect: () => ({bottom}),
        remove: () => children.splice(children.indexOf(row), 1)
      };
      children.push(row);
    }
  };
  context.matchesElement = {
    children,
    querySelectorAll: () => children,
    get lastElementChild() { return children.at(-1); },
    set innerHTML(html) { children.length = 0; insert(html); },
    insertAdjacentHTML: (_, html) => insert(html)
  };
  context.window = {matchMedia: () => ({matches: true})};
  context.ranksElement = {closest: () => ({getBoundingClientRect: () => ({bottom: tableBottom})})};
  context.visibleMatchCount = 30;
  const games = Array.from({length: 90}, (_, endDate) => ({
    mapName: 'Map', endDate, duration: 300000, replayUrl: 'https://source.test/replay'
  }));

  context.renderMatches(games);
  assert.deepEqual(actions.at(-1), [90, 42]);
  assert.equal(children.at(-1).getBoundingClientRect().bottom, 2990);
  tableBottom = 250;
  context.renderMatches(games);
  assert.deepEqual(actions.at(-1), [90, 3]);
  context.visibleMatchCount = 33;
  context.renderMatches(games);
  assert.deepEqual(actions.at(-1), [90, 33]);
  context.visibleMatchCount = 30;
  context.window.matchMedia = () => ({matches: false});
  context.renderMatches(games);
  assert.deepEqual(actions.at(-1), [90, 30]);
});

test('leaderboard recents use the supplied category, sorting, pagination and working Analyze metadata', () => {
  const {context, actions} = matchFixture(true);
  const game = (mapName, endDate) => ({mapName, endDate, duration: 300000, allowed: false, sourceLabel: 'WaveHoster', replayUrl: 'https://source.test/' + mapName});
  context.renderMatches([game('old', 1), game('newest', 3), game('middle', 2)]);
  assert.deepEqual(actions[0], [3, 2]);
  assert.match(context.matchesElement.innerHTML, /newest/);
  assert.match(context.matchesElement.innerHTML, /middle/);
  assert.doesNotMatch(context.matchesElement.innerHTML, />old/);
  assert.ok(context.matchesElement.innerHTML.indexOf('newest') < context.matchesElement.innerHTML.indexOf('middle'));
  assert.match(context.matchesElement.innerHTML, /data-replay-analyzer-url="https:\/\/source.test\/newest"/);
  assert.match(context.matchesElement.innerHTML, /aria-label="Analyze match"[^>]*><img src="assets\/match-analysis-scan\.png"/);
  assert.match(context.matchesElement.innerHTML, /<td class="stats-recent-match-meta">\s*<div class="stats-recent-map-heading">newest<\/div>\s*<span class="stats-recent-map-duration" tabindex="0" data-text-tooltip="Match duration">300000<\/span>\s*<span class="stats-recent-match-date">\s*<span class="stats-date-day">3<\/span>\s*<span class="stats-date-time">time<\/span>\s*<\/span>\s*<\/td>/);
  assert.doesNotMatch(context.matchesElement.innerHTML, /WaveHoster|class="stats-duration"/);
  assert.equal((context.matchesElement.innerHTML.match(/<td(?:\s|>)/g) || []).length, 6);
  const previous = context.matchesElement.innerHTML;
  context.leaderboardRecentMatchesElement.hidden = true;
  context.renderMatches([]);
  assert.equal(context.matchesElement.innerHTML, previous);
  assert.equal(actions.length, 1);
});

test('the separate Recent Matches page retains its search and advanced filters', () => {
  const {context, actions} = matchFixture(false);
  context.renderMatches([
    {mapName: 'keep', endDate: 3, allowed: true, replayUrl: 'https://source.test/one'},
    {mapName: 'keep blocked', endDate: 2, allowed: false},
    {mapName: 'other', endDate: 1, allowed: true}
  ]);
  assert.deepEqual(actions[0], [1, 1]);
  assert.match(context.matchesElement.innerHTML, /source.test\/one/);
  assert.match(context.matchesElement.innerHTML, />Analyze<\/a>/);
  assert.doesNotMatch(context.matchesElement.innerHTML, /blocked|other/);
  assert.match(context.matchesElement.innerHTML, /class="stats-duration"/);
  assert.equal((context.matchesElement.innerHTML.match(/<td(?:\s|>)/g) || []).length, 6);
});

test('Recent Matches adds 50 to the number actually shown and labels the final batch', () => {
  let click;
  const actions = {
    innerHTML: '',
    querySelector() {
      return this.innerHTML.includes('statsMatchesLoadMore')
        ? {addEventListener: (_, listener) => { click = listener; }} : null;
    },
  };
  const context = vm.createContext({matchesActionsElement: actions, visibleMatchCount: 30,
    render: () => context.renderMatchActions(76, context.visibleMatchCount)});
  const start = source.indexOf('function renderMatchActions(');
  vm.runInContext(source.match(/const MATCH_LIMIT_STEP = \d+;/)[0] +
    source.slice(start, source.indexOf('function render()', start)), context);
  context.renderMatchActions(76, 19);
  assert.match(actions.innerHTML, /Show 50 more/);
  click();
  assert.equal(context.visibleMatchCount, 69);
  assert.match(actions.innerHTML, /Show 7 more/);
  click();
  assert.equal(context.visibleMatchCount, 76);
  assert.match(actions.innerHTML, /Showing 76 of 76 matches/);
  assert.doesNotMatch(actions.innerHTML, /statsMatchesLoadMore/);
});

test('recent matches show Mod with a readable tooltip and a link to the exact archive', () => {
  const {context} = matchFixture(true);
  const hash = Object.keys(context.modCatalog)[0];
  context.renderMatches([{mapName: 'Mero_OvalTrap', endDate: 3, mods: hash, duration: 1542000}]);
  const html = context.matchesElement.innerHTML;
  assert.match(html, new RegExp(`href="\\./\\?tab=mods&mod=${hash}" target="_top"`));
  assert.match(html, />Mod<span[^>]*>2x Module Cost Mod · Raises module prices\./);
  assert.doesNotMatch(html, new RegExp(`>${hash}<`));
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'mods', `${hash}.json`), 'utf8'));
  assert.equal(data.hash, hash);
  assert.equal(data.stockVersion, '4.7.0');
  assert.ok(data.changes.some(change => change.item === 'Factory Module'
    && change.fields.some(([field, stock, mod]) => field === 'buildPower' && stock === 100 && mod === 200)));
});

test('only the standalone list includes Arc games; the main rankings sidebar stays within its category', () => {
  for (const sidebar of [true, false]) {
    const {context} = matchFixture(sidebar);
    context.matchesSearchQuery = '';
    context.arcRecentGames = [{mapName: 'Arc game', endDate: 4, allowed: true,
      replayUrl: 'https://source.test/arc', arcMatch: {leaderboardUrl: 'index.html?tab=wavehoster'}}];
    context.renderMatches([{mapName: 'Main game', endDate: 3, allowed: true, replayUrl: 'https://source.test/main'}]);
    assert.match(context.matchesElement.innerHTML, /Main game/);
    assert.equal(context.matchesElement.innerHTML.includes('Arc game'), !sidebar);
    if (!sidebar) assert.match(context.matchesElement.innerHTML, /tab=wavehoster.*Arc Mod/);
  }
});


test('replay votes share the content ID across sources and retain the Analyze link', () => {
  const ctx = vm.createContext({escapeHtml:String, getReplayAnalyzerUrl: url => 'watch?url=' + url});
  loadMatchRenderers(ctx);
  const hash = 'abc1'.repeat(16);
  const source = {replayUrl:'https://example.test/1.wzrp',label:'Bohan',pageUrl:''};
  for (const game of [{replayUrl:'https://example.test/replays/'+hash+'?v=1'}, {replaySha256:hash.toUpperCase()}]) {
    const html = ctx.renderReplayVotes(game,source,true);
    assert.ok(html.startsWith('<replay-vote data-replay="'+hash+'"><a '));
    assert.match(html,/aria-label="Analyze match"/);
  }
  assert.doesNotMatch(ctx.renderReplayVotes({},source,true),/replay-vote/);
  assert.doesNotMatch(ctx.renderReplayVotes({replaySha256:hash},{...source,replayUrl:''},true),/replay-vote/);
});
