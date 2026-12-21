import {frontResult} from '../campaign/progress.mjs?v=mission3-board';
import {combineRulesets, modMedals} from './wavehoster-data.mjs?v=20261214-refuge';

export const frontName = 'Last Refuge - Mission 3';
export const frontId = 'mod:' + frontName;

// Reuse the normal mod ranking and alias rules without adding beta games to ALL.
function standings(games) {
  const measured = new Set();
  const groups = games.map(({participants: [player]}) => {
    const {id, name, score, kills, result} = player;
    if (kills !== null) measured.add(id);
    return {players: [{id, name, games: 1, identityVerified: true, bestScore: score, kills,
      wins: Number(result === 'winner'), losses: Number(result === 'loser')}]};
  });
  const board = combineRulesets({games, groups});
  for (const player of board.players) if (!measured.has(player.id)) player.kills = null;
  return board;
}

export function missionThree(runs) {
  const games = [];
  const seen = new Set();
  for (const run of runs) {
    if (!run || !/^[a-f0-9]{20}$/.test(run.id) || typeof run.name !== 'string' || !run.name.trim()) continue;
    const progress = frontResult(run);
    if (!progress) continue;
    const {id, name, startedAt, seconds} = run;
    const key = id + '-' + progress.date;
    if (seen.has(key)) continue;
    seen.add(key);
    const left = run.result === 'left';
    const result = progress.won ? 'winner' : 'loser';
    const label = (progress.won ? 'Victory' : left ? 'Left' : 'Defeated') + ' · ' + progress.point;
    // The host proves the outcome. A replay sample can only supply counters.
    const samples = Array.isArray(run.samples) && run.samples.every((row, i) =>
      Array.isArray(row) && row.length === 5 && row.every(Number.isSafeInteger) &&
      row[0] >= 0 && row[0] <= seconds && (!i || row[0] > run.samples[i-1][0]) &&
      row[2] >= 0 && row[3] >= 0) ? run.samples : [];
    const last = samples.at(-1);
    const measured = !left && last && seconds - last[0] <= 1;
    games.push({key, group: frontId, build: /^[a-f0-9]{12}$/.test(run.build) ? run.build : 'unknown',
      status: 'confirmed', startedAt, durationMilliseconds: seconds * 1000, players: [name],
      participants: [{id, name, result, score: measured ? last[1] : null, kills: measured ? last[2] : null}],
      outcome: {result, label, title: left ? 'Recorded departure counts as a defeat.' : progress.label},
      samples, left});
  }
  games.sort((a,b) => Date.parse(b.startedAt) - Date.parse(a.startedAt));
  const versions = new Map();
  for (const game of games) {
    if (!versions.has(game.build)) versions.set(game.build, []);
    versions.get(game.build).push(game);
  }
  const builds = [...versions].map(([id, batch]) => ({...standings(batch), id, groupIds: [id],
    firstPlayed: batch.at(-1).startedAt})).sort((a,b) => Date.parse(b.firstPlayed) - Date.parse(a.firstPlayed));
  const groups = [{...standings(games), id: frontId, name: frontName, builds}];
  const latest = Math.max(0, ...games.map(game => Date.parse(game.startedAt) + game.durationMilliseconds));
  return {games, groups, medals: modMedals(groups), latest: latest ? new Date(latest).toISOString() : null};
}
