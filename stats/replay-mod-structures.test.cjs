const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),crypto=require('crypto'),{test}=require('node:test');
const source=fs.readFileSync(process.env.MOD_STRUCTURE_ANALYZER_SOURCE||'replay-analyzer.js','utf8');
const asset='stats/models/more-fortress-survival-39b4f34a317b.json',bytes=fs.readFileSync(asset),visuals=JSON.parse(bytes);
const hashes=['19d58e8d729387e11d431247fb6d5c24965b4814b7018a4bad3be3cc51b6b73b','ffc45b6b9eac5d902262f2c082a0062745d2f5d2165d06e607ea3b7628b7a37f'];
function fn(name){let start=source.indexOf('  function '+name+'(');assert(start>=0);const ends=['\n  function ','\n  async function '].map(x=>source.indexOf(x,start+3)).filter(x=>x>start);return source.slice(start,Math.min(...ends));}
test('only the exact verified fortress/survival stack selects the new visuals',()=>{const c=vm.createContext({});vm.runInContext(fn('replayModelAssetDescriptor'),c);for(const list of [hashes,[...hashes].reverse()]){const d=c.replayModelAssetDescriptor({match:{modHashes:list}});assert.equal(d.path,asset);assert.equal(d.sha256,crypto.createHash('sha256').update(bytes).digest('hex'));}for(const list of [[hashes[0]],[hashes[0],'unknown'],[...hashes,'unknown'],[hashes[0],hashes[0]]])assert.equal(c.replayModelAssetDescriptor({match:{modHashes:list}}),null);});
test('custom structure names and definitions are scoped to the replay',()=>{const stock={id:'Stock',name:'Stock',structureModel:['stock.pie']};const base={bodyDefs:{},propDefs:{},weaponDefs:{},structureDefs:{Stock:stock},structureNames:new Map([['stock',stock]])};const c=vm.createContext({Map,battlefieldExtraction:{battlefieldVisuals:JSON.parse(bytes)}});vm.runInContext(fn('normalizeBattlefieldModelName'),c);vm.runInContext(fn('battlefieldReplayModelLibrary'),c);const actual=c.battlefieldReplayModelLibrary(base);for(const d of Object.values(visuals.structureDefs)){assert.equal(actual.structureNames.get(c.normalizeBattlefieldModelName(d.name)).id,d.id);assert(actual.structureDefs[d.id]);}assert.equal(base.structureNames.size,1);assert.equal(Object.keys(base.structureDefs).length,1);c.battlefieldExtraction={};assert.equal(c.battlefieldReplayModelLibrary(base),base);});
test('all seven structures include real bases, mounts and guns',()=>{assert.equal(Object.keys(visuals.structureDefs).length,7);for(const d of Object.values(visuals.structureDefs)){assert(d.structureModel.length);assert(d.turretModels.length>=2);for(const model of [...d.structureModel,...d.turretModels]){const name=model.toLowerCase();assert(Object.keys(visuals.models).some(p=>p.endsWith('/'+name))||fs.existsSync('mapmaker/pies/'+name),'Missing model '+name);}}});

test('the recorded Canmore stack loads its building and turret models in the correct mod order', () => {
  const ordered = [
    '38d4b90cb1636da0e445284e8d32102a4802a4ae6170fd72739485a0f2388bb1',
    'a4fc771cfdc9af10b289a9a438e524f7d1bf9c71ab3403d8b03940b52a2f9f36'
  ];
  const context = vm.createContext({});
  vm.runInContext(fn('replayModelAssetDescriptor'), context);
  const replay = {format: {gameVersion: '4.7.0'}, match: {isMapMod: false, modHashes: ordered}};
  const descriptor = context.replayModelAssetDescriptor(replay);
  const bundle = fs.readFileSync(descriptor.path);
  assert.equal(crypto.createHash('sha256').update(bundle).digest('hex'), descriptor.sha256);
  const models = JSON.parse(bundle);
  assert.deepEqual(models.modHashes, ordered);
  const fortress = models.structureDefs['X-Super-Nexus'];
  assert.equal(fortress.name, 'Nexus Link Fortress');
  assert.equal(fortress.turretSlots[0].length, 2);
  for (const structure of Object.values(models.structureDefs)) {
    for (const model of [structure.baseModel, ...structure.structureModel, ...(structure.turretSlots || []).flat()].filter(Boolean)) {
      assert.match(models.models['components/bodies/' + model], /^PIE [234]/, structure.id);
    }
  }
  assert.equal(context.replayModelAssetDescriptor({...replay, match: {...replay.match, isMapMod: true}}), null);
  assert.equal(context.replayModelAssetDescriptor({...replay, match: {...replay.match, modHashes: [...ordered].reverse()}}), null);
  assert.equal(context.replayModelAssetDescriptor({...replay, format: {gameVersion: '4.6.3'}}), null);
});
