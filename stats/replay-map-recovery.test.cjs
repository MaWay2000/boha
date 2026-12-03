const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const { test } = require('node:test');

const source = fs.readFileSync(process.env.TERRAIN_ANALYZER_SOURCE || path.join(__dirname, '../replay-analyzer.js'), 'utf8');
const start = source.indexOf('  function replayMapArchiveDescriptor(');
const end = source.indexOf('\n  async function ', start);
assert.ok(start >= 0 && end > start, 'Find map recovery descriptor');
const context = vm.createContext({});
vm.runInContext(source.slice(start, end), context);

const waveDefense = {
  match: {
    map: 'Wave-Defense',
    mapHash: 'bafefe8477794d5edf9d9dc5addb7f0a5254f0e9987a6a3e486599e06f9f8f39'
  }
};

test('recovers the exact Wave-Defense terrain archive', () => {
  for(const hash of ['d95d5cffff30deefac74e664c798a60554feea15f7828fb45774019a5a379130','fbb11b9ea17a26f961e8129bd40106809b2e6d6c931f0b8e6fda4ca1e3d07e38'])assert.equal(context.replayMapArchiveDescriptor({match:{map:'Wave-Defense',mapHash:hash}}).sha256,'47f0828cc091cd39d58aaf56ae27418852fe3f53e992b342020ed6f57b992d40');
  const descriptor = context.replayMapArchiveDescriptor(waveDefense);
  assert.equal(descriptor.path, 'stats/maps/wave-defense-terrain-47f0828cc091.wz');
  assert.equal(descriptor.sha256, '47f0828cc091cd39d58aaf56ae27418852fe3f53e992b342020ed6f57b992d40');
});

test('v158 uses its changed terrain while historical replays retain their original map', () => {
  const current=context.replayMapArchiveDescriptor({match:{map:'Wave-Defense',mapHash:'2e9aac0518ce74632eb55a40ec66f6207142b49e98b48647a3dab62358f6a86a'}});
  const previous=context.replayMapArchiveDescriptor(waveDefense);
  assert.equal(current.path,'stats/maps/wave-defense-terrain-8c08b592a32d.wz');
  const v159=context.replayMapArchiveDescriptor({match:{map:'Wave-Defense',mapHash:'e9fcd3b099b9e7833dde4771bfa9c3c39af86b17bb4253c04eebf50136c04a0f'}});
  assert.equal(v159.path,current.path);assert.equal(v159.sha256,current.sha256);
  const v160=context.replayMapArchiveDescriptor({match:{map:'Wave-Defense',mapHash:'e398b6a3802b7000e707c5edf56a7245c528ca89e1f798ed253e8e567027e8a6'}});
  assert.equal(v160.path,current.path);assert.equal(v160.sha256,current.sha256);
  assert.notEqual(current.sha256,previous.sha256);
});

test('does not substitute terrain when either map name or hash differs', () => {
  assert.equal(context.replayMapArchiveDescriptor({
    match: { ...waveDefense.match, map: 'Other map' }
  }), null);
  assert.equal(context.replayMapArchiveDescriptor({
    match: { ...waveDefense.match, mapHash: '0'.repeat(64) }
  }), null);
});

test('the verified archive contains terrain the production parser accepts', async () => {
  const terrainContext = vm.createContext({
    Blob,
    Response,
    DecompressionStream,
    Uint8Array,
    Uint16Array,
    DataView,
    Set,
    Map,
    Math,
    JSON,
    textDecoder: new TextDecoder()
  });
  for (const name of ['decompressZipEntry', 'readEmbeddedZipEntries', 'parseEmbeddedMapTerrain']) {
    const asyncStart = source.indexOf(`  async function ${name}(`);
    const plainStart = source.indexOf(`  function ${name}(`);
    const functionStart = asyncStart >= 0 ? asyncStart : plainStart;
    let functionEnd = source.indexOf('\n  function ', functionStart + 1);
    const asyncEnd = source.indexOf('\n  async function ', functionStart + 1);
    if (asyncEnd >= 0 && (functionEnd < 0 || asyncEnd < functionEnd)) functionEnd = asyncEnd;
    assert.ok(functionStart >= 0 && functionEnd > functionStart, `Find production function ${name}`);
    vm.runInContext(source.slice(functionStart, functionEnd), terrainContext);
  }
  const terrains=[];
  for(const mapHash of [waveDefense.match.mapHash,'2e9aac0518ce74632eb55a40ec66f6207142b49e98b48647a3dab62358f6a86a']){
    const descriptor=context.replayMapArchiveDescriptor({match:{map:'Wave-Defense',mapHash}});
    const archive=fs.readFileSync(path.join(__dirname,'..',descriptor.path));
    assert.equal(crypto.createHash('sha256').update(archive).digest('hex'),descriptor.sha256);
    const entries=await terrainContext.readEmbeddedZipEntries(new Uint8Array(archive),new Set(['game.map','ttypes.ttp','level.json']));
    const terrain=terrainContext.parseEmbeddedMapTerrain(entries);
    assert.ok(terrain,'Terrain should parse');
    assert.equal(terrain.width,80);assert.equal(terrain.height,128);
    assert(terrain.maximumHeight>terrain.minimumHeight);assert(terrain.tileIds.some(id=>id>0));
    assert.equal(terrain.heights.length,terrain.width*terrain.height);terrains.push(terrain);
  }
  const [oldMap,newMap]=terrains;
  const mapHash = '74895578e14eb0e49774b6b1eb029a859c5d3fb969b97fa0bd494c5475e84ef1';
  const descriptor = context.replayMapArchiveDescriptor({match: {map: 'Ng-TooBad', mapHash}});
  assert.equal(context.replayMapArchiveDescriptor({match: {map: 'Ng-TooBad', mapHash: '0'.repeat(64)}}), null);
  const archive = fs.readFileSync(path.join(__dirname, '..', descriptor.path));
  assert.equal(crypto.createHash('sha256').update(archive).digest('hex'), descriptor.sha256);
  const entries = await terrainContext.readEmbeddedZipEntries(new Uint8Array(archive), new Set(['game.map', 'ttypes.ttp', 'level.json', '.lev']));
  assert.match(new TextDecoder().decode(entries.get('.lev')), /dataset MULTI_CAM_1/);
  const terrain = terrainContext.parseEmbeddedMapTerrain(entries);
  assert.equal(terrain.tileset, 'arizona');
  assert.equal(terrain.width * terrain.height, 32400);
  assert.ok(terrain.maximumHeight > terrain.minimumHeight);
  const row=94*80;
  assert.equal(Array.from(newMap.heights.slice(row,row+80)).filter(h=>h===38).length,15,'v158 retains the approved 15-tile entrance');
  assert(newMap.heights[row+25]>200,'v158 closes the left bypass with a ridge');
  assert(newMap.heights[row+55]>200,'v158 closes the right bypass with a ridge');
  assert(oldMap.heights[row+25]<50,'Historical replay retains the former wide entrance');

  entries.set('.lev', Buffer.from('level Manila_mf-T1\r\ndataset MULTI_CAM_2\r\n'));
  assert.equal(terrainContext.parseEmbeddedMapTerrain(entries).tileset, 'urban');
  entries.set('.lev', Buffer.from('level Map-T3\ndataset MULTI_T3_C3\n'));
  assert.equal(terrainContext.parseEmbeddedMapTerrain(entries).tileset, 'rockies');
  entries.set('level.json', Buffer.from('{"tileset":"arizona"}'));
  assert.equal(terrainContext.parseEmbeddedMapTerrain(entries).tileset, 'arizona');
});
