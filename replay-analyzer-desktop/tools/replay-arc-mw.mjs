import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {readZipMember} from './replay-td-outcome.mjs';
import {ARC_MW_OUTCOME_MOD,ARC_MW_OUTCOME_OBSERVER} from './replay-arc-mw-outcome.mjs';
export const arcMwMods=JSON.parse(readFileSync(new URL('./arc-mw-mod-library.json',import.meta.url),'utf8'));
export const isArcMwMod=hash=>arcMwMods.some(entry=>entry.hash===hash);
export function installArcMwObserver({hash,archive,workDirectory}) {
 const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
 if(sha(archive)!==hash)throw Error('Arc-Mw archive identity mismatch.');
 const runtimePath='multiplay/script/mods/init.js',original=readZipMember(archive,runtimePath,{optional:true});
 if(original===null)return null;
 const known=arcMwMods.find(entry=>entry.hash===hash)||arcMwMods.find(entry=>entry.runtimeSha256===sha(original));
 if(!known)return null;
 if(sha(original)!==known.runtimeSha256)throw Error('Arc-Mw runtime was not audited.');
 let source=original.toString('utf8');
 const spawn=known.spawnProfile==='lane-retry-v1'
  ? '    if (!droid) { mmwaves_retrySpawn(wave.number,spawn.lane); continue; } // A failed spawn spends no budget.'
  : '    if (!droid) continue; // Retry the same purchase; a failed spawn spends no budget.';
 const research='      completeResearch(topic.id, mmwaves_enemy);';
 if(source.split(spawn).length!==2||source.split(research).length!==2)throw Error('Arc-Mw observer anchors changed.');
 source=source.replace(spawn,()=>spawn+'\n    _mawayArcEvent_emit("unitSpawned", {object:_mawayArcEvent_object(droid),wave:wave.number});');
 source=source.replace(research,()=>research+'\n      if (getResearch(topic.id, mmwaves_enemy).done) _mawayArcEvent_emit("scriptResearchCompleted", {player:mmwaves_enemy,research:topic.id,slot:i + 1,role:slot.role,speed:slot.speed,powerSpent:0});');
 if(hash===ARC_MW_OUTCOME_MOD)source+='\n'+ARC_MW_OUTCOME_OBSERVER;
 const target=join(workDirectory,runtimePath);if(existsSync(target))throw Error('Another observer owns the Arc-Mw runtime.');
 mkdirSync(dirname(target),{recursive:true});writeFileSync(target,source);
 return {profile:'arc-mw-script-events-v1',modHash:hash,version:known.version,...(known.hash!==hash?{inheritedRuntimeFrom:known.hash}:{}),originalRuntimeSha256:sha(original),observedRuntimeSha256:sha(Buffer.from(source)),script:runtimePath};
}
export function augmentArcMwAnalysis({players,researchTimeline,unitProduction,telemetry}) {
 if(!telemetry?.complete)return {players,researchTimeline,unitProduction};
 const byPlayer=new Map(telemetry.players.map(p=>[p.player,p]));
 players=players.map(p=>{const t=byPlayer.get(p.index);return t?{...p,factoryDroidsBuilt:p.droidsBuilt,scriptSpawnedDroids:t.spawnedUnits,droidsBuilt:p.droidsBuilt==null?null:p.droidsBuilt+t.spawnedUnits,scriptResearchComplete:t.scriptCompletedResearch}:p;});
 const keys=new Set(researchTimeline.map(e=>[e.position,e.research,e.timeMilliseconds].join(':')));
 researchTimeline=[...researchTimeline];unitProduction=structuredClone(unitProduction||{});const seenUnits=new Set();
 for(const e of telemetry.events){
  if(e.type==='scriptResearchCompleted'){
   const p=players.find(p=>p.index===e.player);if(!p)continue;const key=[p.position,e.research,e.timeMilliseconds].join(':');
   if(!keys.has(key)){keys.add(key);researchTimeline.push({timeMilliseconds:e.timeMilliseconds,position:p.position,research:e.research,structureId:null,source:'script',slot:e.slot,role:e.role,speed:e.speed,powerSpent:0});}
  }
  if(e.type==='unitSpawned'&&!seenUnits.has(e.object.id)){
   seenUnits.add(e.object.id);const name=String(e.object.name||'Wave unit').replace(/^MapMaker wave \d+: /,''),signature='script:'+name;
   const list=unitProduction[String(e.object.player)]||=[];let entry=list.find(d=>d.signature===signature);
   if(!entry){entry={signature,name,bodyId:null,propulsionId:null,weaponIds:[],count:0,source:'script-spawn'};list.push(entry);}entry.count++;
  }
 }
 researchTimeline.sort((a,b)=>a.timeMilliseconds-b.timeMilliseconds||a.position-b.position);
 return {players,researchTimeline,unitProduction};
}

// This acceptance check runs on every audited v156/v157 analysis.
// An unresolved winner does not invalidate complete combat/economy observations.
export function auditArcMwV156(analysis) {
 const proof=analysis.replay||{};
 if(!Array.isArray(proof.requiredModHashes)||proof.requiredModHashes.length!==1)return null;
 const known=arcMwMods.find(entry=>entry.hash===proof.requiredModHashes[0]&&['v156','v157','v158','v159','v160'].includes(entry.version));
 if(!known)return null;
 const hash=known.hash;
 const observer=analysis.details?.arcPositionRecorder,telemetry=analysis.extended?.telemetry;
 const exact=list=>Array.isArray(list)&&list.length===1&&list[0]===hash;
 const spawnEvents=(telemetry?.events||[]).filter(e=>e.type==='unitSpawned');
 const researchEvents=(telemetry?.events||[]).filter(e=>e.type==='scriptResearchCompleted');
 const checks={
  exactMod:proof.modsVerified===true&&proof.engineReplayModified===false&&exact(proof.verifiedModHashes)&&exact(proof.loadedModHashes),
  auditedRuntime:observer?.arcMw?.modHash===hash&&observer.arcMw.originalRuntimeSha256===known.runtimeSha256,
  completedReplay:proof.incomplete===false&&analysis.game?.timeout===false&&analysis.game?.cheated===false,
  eventScope:observer?.eventRecorder?.allPlayerEventsVerified===true,
  completeScriptTelemetry:telemetry?.complete===true,
  nativeTelemetry:analysis.details?.nativeTelemetryCoverage?.complete===true&&telemetry?.native?.complete===true,
  spawnObservation:analysis.game?.elapsedMilliseconds<180000||spawnEvents.length>0,
  spawnAccounting:spawnEvents.every(e=>(analysis.players||[]).some(p=>p.index===e.object.player))&&
   (analysis.players||[]).filter(p=>spawnEvents.some(e=>e.object.player===p.index)).every(p=>
    p.scriptSpawnedDroids===new Set(spawnEvents.filter(e=>e.object.player===p.index).map(e=>e.object.id)).size&&
    p.droidsBuilt===p.factoryDroidsBuilt+p.scriptSpawnedDroids),
  researchAccounting:researchEvents.every(e=>(analysis.extended?.researchTimeline||[]).some(r=>
    r.source==='script'&&r.research===e.research&&r.timeMilliseconds===e.timeMilliseconds&&
    (analysis.players||[]).some(p=>p.index===e.player&&p.position===r.position))),
  exactNativeStatistics:['killHistory','combatValue','damage','repairs','donations','economy'].every(k=>telemetry?.availability?.[k]?.available===true)
 };
 return {profile:'arc-mw-'+known.version+'-acceptance-v1',passed:Object.values(checks).every(Boolean),checks,
  observedSpawns:new Set(spawnEvents.map(e=>e.object.id)).size,observedScriptResearch:researchEvents.length};
}
