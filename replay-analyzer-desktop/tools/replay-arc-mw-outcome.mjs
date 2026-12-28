// Only this audited runtime has the single-human/player-0 wave rules below.
export const ARC_MW_OUTCOME_MOD='0a192b2209eb541aff24c8789e1fb7108c2e7890454f4b3a46eb02a4844e33ce';
export const ARC_MW_RUNTIME_SHA='c1518186545702e6d1aadfda30b0826a80b65bed0c2a1fc380a2b50712a58ae3';
export const ARC_MW_OUTCOME_OBSERVER=`
(function () {
 var original = mmwaves_finish;
 mmwaves_finish = function (won) {
  var ended = mmwaves_ended;
  var result = original.apply(this, arguments);
  if (!ended && mmwaves_ended && typeof won === "boolean")
   dump("BOHA_WAVES: scripted result " + (won ? "victory" : "defeat") + " at " + gameTime);
  return result;
 };
})();
`;
export function readArcMwOutcome({required,observer,texts,humanIndexes,players,elapsedMilliseconds,incomplete,modsMounted,cheated}) {
 if(required.length!==1||required[0]!==ARC_MW_OUTCOME_MOD||incomplete||!modsMounted||cheated
   ||observer?.modHash!==required[0]||observer.originalRuntimeSha256!==ARC_MW_RUNTIME_SHA
   ||humanIndexes.length!==1||!Number.isFinite(elapsedMilliseconds))return null;
 const human=players.find(p=>p.index===humanIndexes[0]);
 if(!human||human.position!==0||!['contender','winner','loser'].includes(human.state))return null;
 const events=[];
 for(const text of texts)for(const m of text.matchAll(/BOHA_WAVES: scripted result (victory|defeat) at (\d+)/g)){
  const time=Number(m[2]);if(time<0||time>elapsedMilliseconds+1000)return null;
  events.push({player:human.index,win:m[1]==='victory',time,reason:'script'});
 }
 if(events.some(e=>e.win!==events[0].win))return null;
 let event=events.sort((a,b)=>a.time-b.time)[0];
 const left=human.leftAtMilliseconds;
 if(Number.isFinite(left)&&left>0&&left<=elapsedMilliseconds&&(!event||left<event.time))
  event={player:human.index,win:false,time:left,reason:'departure'};
 if(!event)return null;
 const state=event.win?'winner':'loser';
 if(human.state!=='contender'&&human.state!==state)return null;
 human.state=state;
 return {profile:'arc-mw-final-state-v1',modHash:required[0],script:'multiplay/script/mods/init.js',sourceSha256:ARC_MW_RUNTIME_SHA,humanIndexes,events:[event]};
}
