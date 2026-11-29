const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),{test}=require('node:test');
const source=fs.readFileSync(process.env.AUTO_VISUAL_ANALYZER_SOURCE||'replay-analyzer.js','utf8');
function fn(name){let start=source.indexOf('  function '+name+'(');if(start<0)start=source.indexOf('  async function '+name+'(');assert(start>=0);const ends=['\n  function ','\n  async function '].map(x=>source.indexOf(x,start+3)).filter(x=>x>start);return source.slice(start,Math.min(...ends));}
test('automatic visuals have their own API base in the published viewer',()=>{const declaration=source.match(/  const replayVisualApiBaseUrl = new URL\([^\n]+\);/);assert(declaration);const c=vm.createContext({URL});vm.runInContext(declaration[0]+'globalThis.testBase=replayVisualApiBaseUrl;',c);assert.equal(c.testBase.pathname,'/wzstats/api/v1/');});
function context(response){const hashes=['a'.repeat(64),'b'.repeat(64)],sha='c'.repeat(64),calls=[];const c=vm.createContext({URL,AbortSignal,latestReplaySha256:'d'.repeat(64),replayVisualApiBaseUrl:new URL('https://example.test/api/v1/'),fetch:async(url)=>{calls.push(String(url));return {ok:true,json:async()=>response||{profile:'replay-visuals-v1',sha256:sha,path:'model-assets/'+sha,bytes:10,modHashes:hashes}};}});vm.runInContext(fn('automaticReplayModelDescriptor'),c);return {c,hashes,calls};}
test('new unlisted mod combinations use the archived replay automatic endpoint',async()=>{const {c,hashes,calls}=context();const descriptor=await c.automaticReplayModelDescriptor({match:{modHashes:hashes}});assert(descriptor.automatic);assert.equal(calls[0],'https://example.test/api/v1/replays/'+'d'.repeat(64)+'/models');});
test('the browser rejects mismatched mod order, asset identity and external locations',async()=>{for(const patch of [{modHashes:['b'.repeat(64),'a'.repeat(64)]},{path:'https://other.test/assets.json'},{sha256:'not-a-hash'},{bytes:33*1024*1024}]){const sha='c'.repeat(64);const {c,hashes}=context({profile:'replay-visuals-v1',sha256:sha,path:'model-assets/'+sha,bytes:10,modHashes:['a'.repeat(64),'b'.repeat(64)],...patch});await assert.rejects(c.automaticReplayModelDescriptor({match:{modHashes:hashes}}),/identity/);}});
test('known native components without separate models do not become fake filenames',()=>{const c=vm.createContext({normalizeBattlefieldModelName:x=>x,battlefieldPiePath:(name,folder)=>folder+name});vm.runInContext(fn('battlefieldDroidParts'),c);const parts=c.battlefieldDroidParts({name:'Scav',body:'Body',propulsion:'BaBaProp',weapons:['BJeepMG'],droidType:0},{templateNames:new Map(),bodyDefs:{Body:{model:'body.pie'}},propDefs:{BaBaProp:{type:'Wheeled'}},weaponDefs:{BJeepMG:{name:'Embedded weapon'}}});assert.equal(parts.length,2);assert(parts.every(p=>!p.path?.includes('BaBaProp')&&!p.path?.includes('BJeepMG')));});

test('public modded replays use the public building bundle for both replay sources', async () => {
  const calls = [];
  const sha = 'c'.repeat(64);
  const c = vm.createContext({ URL, AbortSignal, latestReplaySha256: sha,
    publicReplayModelsUrl: new URL('https://relay.test/arc-battlefield/models/'),
    replayModelAssetDescriptor: () => null,
    loadReplayVisualBundle: async () => ({ structureDefs: { Fortress: {} } }),
    fetch: async url => {
      calls.push(url.pathname);
      return { ok: true, headers: new Map([['X-Replay-Model-SHA256', 'd'.repeat(64)], ['Content-Length', '100']]) };
    }
  });
  for (const name of ['publicReplayModelDescriptor', 'loadReplayModelAssets']) vm.runInContext(fn(name), c);
  for (const id of [null, 42]) {
    const extraction = { match: { modHashes: ['a'.repeat(64)] } };
    assert.equal(await c.loadReplayModelAssets(extraction, { usesPublicBattlefield: true, publicBattlefieldMatchId: id }), true);
    assert(extraction.battlefieldVisuals.structureDefs.Fortress);
  }
  assert.equal(await c.loadReplayModelAssets({ match: { modHashes: [], isMapMod: false } }, { usesPublicBattlefield: true }), false);
  assert.deepEqual(calls, [`/arc-battlefield/models/${sha}`, `/arc-battlefield/models/42/${sha}`]);
});


