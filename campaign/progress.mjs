import {refugeResult} from '../stats/wavehoster-data.mjs?v=20261214-refuge';

const stages = [['Start','Alpha','Bravo','Charlie','Delta','Base'],
                ['Base','Delta','Charlie','Bravo','Alpha','Extraction']];

export function campaignProfiles({groups, games}) {
  const builds = new Map(groups.map(g => [g.id, g]));
  const profiles = new Map();
  for (const game of games) {
    const group = builds.get(game.group);
    const mission = group?.label === 'Last Refuge - Mission 1' && group.mods.length === 1 &&
      game.map === 'LastRefuge' + group.modVersion ? 0 :
      group?.label === 'Last Refuge - Mission 2' && group.mods.length === 2 && game.map.startsWith('Echo') ? 1 : -1;
    if (mission < 0) continue;
    const outcome = refugeResult(game);
    if (!outcome || outcome.result === 'unknown') continue;
    const player = game.participants[0];
    if (!player.id) continue;
    const date = Date.parse(game.startedAt) || 0;
    const profile = profiles.get(player.id) ?? {name:player.name, names:new Set(), last:0, best:[null,null]};
    profiles.set(player.id,profile);
    profile.names.add(player.name);
    if (date >= profile.last) {
      profile.last = date;
      profile.name = player.name;
    }
    const [, , stage, waves] = player.resultReason.split(':');
    const won = outcome.result === 'winner';
    const rank = won ? 10000 : stages[mission].indexOf(stage) * 1000 + Number(waves || 0);
    const previous = profile.best[mission];
    if (!previous || rank > previous.rank || (rank === previous.rank && date > previous.date)) {
      profile.best[mission] = {won, rank, date, label:won ? 'Completed' : outcome.label};
    }
  }
  const score = p => (p.best[1]?.rank ?? -1) * 10002 + (p.best[0]?.rank ?? -1);
  return [...profiles.values()].sort((a,b) => score(b) - score(a) || b.last - a.last);
}
