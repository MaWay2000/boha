import {refugeResult} from '../stats/wavehoster-data.mjs?v=20261214-refuge';

const stages = [['Start','Alpha','Bravo','Charlie','Delta','Base'],
                ['Base','Delta','Charlie','Bravo','Alpha','Extraction']];

export function frontResult({stage,number,result,seconds,startedAt}) {
  const date = Date.parse(startedAt);
  if (!Number.isFinite(date) || !Number.isInteger(seconds) || seconds < 0 ||
      !Number.isInteger(number) || number < 0 || !['left','lost','won'].includes(result)) return;
  const won = result === 'won';
  if (won && stage !== 'nemesis') return;
  let rank, point;
  if (stage === 'hq' && number <= 18) {
    rank = number;
    point = number ? 'HQ assault ' + number + '/18' : 'HQ defense';
  } else if (stage === 'sites' && number <= 18) {
    rank = (number < 9 ? 20 : 50) + number;
    point = number + '/18 sites secured';
  } else if (stage === 'foundry' && number <= 16) {
    rank = 30 + number;
    point = number ? 'Foundry assault ' + number + '/16' : 'Foundry defense';
  } else if (stage === 'nemesis' && number === 18) {
    rank = won ? 10000 : 70;
    point = 'NEMESIS';
  } else return;
  return {date,won,rank,seconds,result,point,label:won ? 'Completed' : (result === 'left' ? 'Left · ' : 'Lost · ') + point};
}

export function campaignProfiles({groups, games}, runs = []) {
  const builds = new Map(groups.map(g => [g.id, g]));
  const profiles = new Map();
  function record(player, mission, attempt) {
    const profile = profiles.get(player.id) ?? {id:player.id,name:player.name,names:new Set(),last:0,best:[null,null,null],runs:[]};
    profiles.set(player.id,profile);
    profile.names.add(player.name);
    if (attempt.date >= profile.last) {
      profile.last = attempt.date;
      profile.name = player.name;
    }
    if (mission === 2) profile.runs.push(attempt);
    const previous = profile.best[mission];
    if (!previous || attempt.rank > previous.rank || (attempt.rank === previous.rank && attempt.date > previous.date)) {
      profile.best[mission] = attempt;
    }
  }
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
    const [, , stage, waves] = player.resultReason.split(':');
    const won = outcome.result === 'winner';
    const rank = won ? 10000 : stages[mission].indexOf(stage) * 1000 + Number(waves || 0);
    record(player,mission,{won,rank,date,label:won ? 'Completed' : outcome.label});
  }
  for (const run of runs) {
    if (!/^[0-9a-f]{20}$/.test(run?.id) || typeof run.name !== 'string' || !run.name.trim()) continue;
    const attempt = frontResult(run);
    if (attempt) record(run,2,attempt);
  }
  const byMission = (a,b,i) => (b.best[i]?.rank ?? -1) - (a.best[i]?.rank ?? -1);
  return [...profiles.values()].sort((a,b) => byMission(a,b,2) || byMission(a,b,1) || byMission(a,b,0) || b.last - a.last);
}
