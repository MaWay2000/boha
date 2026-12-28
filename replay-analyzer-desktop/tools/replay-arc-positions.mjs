import {isArcMwMod,installArcMwObserver} from './replay-arc-mw.mjs';
import {isTridentModStack} from './replay-mods.mjs';
import {replayScriptLayout} from './replay-mod-layout.mjs';
import {createHash} from 'node:crypto';
import {existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,dirname,resolve} from 'node:path';
// This is the actual engine entry point. Survival mods can replace it and skip
// mods/init.js entirely, so preserve and extend the selected rules entry point.
const INIT='multiplay/script/rules/init.js';
const RECORDER='multiplay/script/mods/maway-arc-positions.js';
const EVENTS='multiplay/script/mods/maway-arc-events.js';
// Full event scope follows resolved script bytes and subscriptions, rather than
// the mod package hash. New package versions automatically inherit valid scope.
const STOCK_EVENT_SCOPE_SHA='093af5a4a47fa206b0144226b81eca45b94e13e6031f05fe7f6cf8557b9d6c99';
const STOCK_RULES_SHA='9766c174fef2fba8b77bab00794eca4aed29a17f94084b5496738985abf9c9f5';
const SURVIVAL_RULES_SHA='5ba72148f37c5aeb31a140370d54aefda4df3e1ae6118af721b69aa25baa927c';
const MEGA_SURVIVAL_RULES_SHA='f84fa2c2d37db4b5166dfed8463b48b8efbb9a021142f8d42229f678e8eb55eb';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
export function arcEventScopeVerified({modHash,initSource,originalInitSha256,includesSha256}) {
  return initSource==='stock'&&originalInitSha256===STOCK_RULES_SHA&&includesSha256===STOCK_EVENT_SCOPE_SHA
    ||initSource==='recorded-mod'&&[SURVIVAL_RULES_SHA,MEGA_SURVIVAL_RULES_SHA].includes(originalInitSha256);
}
export function installArcPositionRecorder({required,workDirectory,gameVersion,hasMapMod,enginePath,
    recorderSource=readFileSync(new URL('./arc-position-recorder.js',import.meta.url)),
    telemetrySource=readFileSync(new URL('../analyzer-mod/multiplay/script/mods/boha-telemetry.js',import.meta.url))}) {
  const stack=isTridentModStack(required);
  if(!Array.isArray(required)||required.length===0||required.length>32||new Set(required).size!==required.length)return null;
  if(gameVersion!=='4.7.0'||(hasMapMod!==false&&!isArcMwMod(required[0])))return null;
  for(const hash of required){
    if(!/^[a-f0-9]{64}$/.test(hash))throw Error('Invalid recorded mod identity.');
    if(sha(readFileSync(join(workDirectory,'mods','downloads',hash)))!==hash)throw Error('Arc mod identity mismatch.');
  }
  const paths=[resolve(dirname(enginePath),'..','data','mp.wz'),join(dirname(enginePath),'mp.wz')];
  const stock=paths.find(file=>existsSync(file));
  const layout=replayScriptLayout(required,workDirectory,stock);
  const selected=layout.resolve(INIT);
  if(!selected)throw Error('Cannot preserve mod initialization: rules entry point is missing.');
  const original=selected.bytes,source=selected.hash?'recorded-mod':'stock',scriptMod=selected.hash||required[0];
  const audit=layout.audit(INIT);
  if(original.includes(Buffer.from('_mawayArcPos_'))||original.includes(Buffer.from('maway-arc-positions.js')))
    throw Error('Arc recorder namespace collides with the recorded mod.');
  const target=join(workDirectory,INIT);
  if(existsSync(target))throw Error('Another observer already owns mod initialization.');
  if(original.includes(Buffer.from('_mawayArcEvent_'))||original.includes(Buffer.from('maway-arc-events.js')))
    throw Error('Arc event recorder namespace collides with the recorded mod.');
  const shared=telemetrySource.toString('utf8');
  if((shared.match(/^receiveAllEvents\(true\);\r?$/gm)||[]).length!==1)
    throw Error('Unexpected shared telemetry subscription; refuse to change gameplay event delivery.');
  const events=Buffer.from(shared.replace(/^receiveAllEvents\(true\);\r?\n/m,'').replaceAll('_bohaTelemetry_','_mawayArcEvent_'));
  if(/\breceiveAllEvents\b/.test(events.toString('utf8')))
    throw Error('Unrecognized event subscription access in the shared recorder.');
  const includes=layout.resolve('multiplay/script/rules/includes.js')?.bytes||null;
  const originalHash=sha(original);
  const subscriptionsPreserved=audit.files.every(file=>file.subscriptions===0
    ||[STOCK_EVENT_SCOPE_SHA,SURVIVAL_RULES_SHA,MEGA_SURVIVAL_RULES_SHA].includes(file.sha256));
  const eventScopeVerified=audit.conservative&&subscriptionsPreserved&&arcEventScopeVerified({modHash:scriptMod,initSource:source,originalInitSha256:originalHash,includesSha256:includes?sha(includes):null});
  const runtime=layout.resolve('multiplay/script/mods/init.js');
  const arcMw=runtime?.hash
    ?installArcMwObserver({hash:runtime.hash,archive:readFileSync(join(workDirectory,'mods','downloads',runtime.hash)),workDirectory}):null;
  const suffix=Buffer.from('\n// Read-only analyzer observers; recorded initialization above is unchanged.\ninclude("'+RECORDER+'");\ninclude("'+EVENTS+'");\n');
  mkdirSync(dirname(target),{recursive:true});
  mkdirSync(dirname(join(workDirectory,RECORDER)),{recursive:true});
  writeFileSync(join(workDirectory,RECORDER),recorderSource);
  writeFileSync(join(workDirectory,EVENTS),events);
  const patched=Buffer.concat([original,suffix]);writeFileSync(target,patched);
  return {...(arcMw?{arcMw}:{}),modHashes:[...required],scriptModHash:scriptMod,modStackProfile:stack?'trident-survival-disjoint-v1':'recorded-order-v1',scriptLayout:audit,profile:'arc-readonly-positions-v1',modHash:scriptMod,script:INIT,initSource:source,
    originalInitBytes:original.length,originalInitSha256:sha(original),recorderSha256:sha(recorderSource),patchedInitSha256:sha(patched),
    eventRecorder:{profile:'arc-readonly-events-v1',script:EVENTS,recorderSha256:sha(events),sourceSha256:sha(telemetrySource),
      subscriptionPreserved:true,allPlayerEventsVerified:eventScopeVerified,stockIncludesSha256:includes?sha(includes):null}};
}
