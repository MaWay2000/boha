const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../replay-analyzer.js'),'utf8');
function context(){
 const c=vm.createContext({textDecoder:new TextDecoder(),DataView,battlefieldExtraction:{mapOilSites:[['map',10.5,20.5]]}});
 for(const name of ['parseMapOilSites','battlefieldOilSites']){
  const start=source.indexOf('  function '+name+'(');
  const ends=['\n  function ','\n  async function '].map(s=>source.indexOf(s,start+3)).filter(i=>i>start);
  vm.runInContext(source.slice(start,Math.min(...ends)),c);
 }
 return c;
}
test('INI and JSON oil positions convert world coordinates to tiles',()=>{
 const c=context();
 for(const [name,text] of [['feature.ini','[feature_1]\nname = OilResource\nposition = 1344, 2624, 0\n'],['feature.json',JSON.stringify({feature_1:{name:'OilResource',position:[1344,2624,0]}})]]){
  const sites=c.parseMapOilSites(new Map([[name,new TextEncoder().encode(text)]]));
  assert.equal(sites.length,1);assert.equal(sites[0][1],10.5);assert.equal(sites[0][2],20.5);
 }
});
test('London legacy version 8 features use 76-byte records',()=>{
 const c=context(),bytes=Buffer.alloc(88);bytes.write('feat');bytes.writeUInt32LE(8,4);bytes.writeUInt32LE(1,8);
 bytes.write('OilResource',12);bytes.writeUInt32LE(9,52);bytes.writeUInt32LE(1344,56);bytes.writeUInt32LE(2624,60);
 assert.equal(c.parseMapOilSites(new Map([['feat.bjo',bytes]]))[0][1],10.5);
 assert.equal(c.parseMapOilSites(new Map([['feat.bjo',bytes.subarray(0,87)]])).length,0);
});
test('an occupied site hides and returns when seeking to an empty frame',()=>{
 const c=context();assert.equal(c.battlefieldOilSites({structures:[[9,1,10,20,100]]}).length,0);
 assert.equal(c.battlefieldOilSites({structures:[]}).length,1);
});
test('Wave-Defense live spawn timeline overrides static map positions',()=>{
 const c=context();assert.equal(c.battlefieldOilSites({oilSites:[[7,30,40]],structures:[]})[0][1],30);
 assert.equal(c.battlefieldOilSites({oilSites:[],structures:[]}).length,0);
});
test('Azuda seeded oil positions work without static map feature files',()=>{
 const c=context();c.battlefieldExtraction={};
 assert.equal(c.battlefieldOilSites({oilSites:[[7,30,40]],structures:[]}).length,1);
 assert.equal(c.battlefieldOilSites({structures:[]}).length,0);
});

test('version 2 map scenery and oil sites use tile coordinates and map rotations', () => {
  const scenery = [];
  const data = {version: 2, features: [
    {id: 1000, name: 'AirTrafficControl', position: [25024, 15680], rotation: [16384]},
    {id: 1001, name: 'OilResource', position: [1344, 2624]},
    {id: 1002, name: 'Wall', position: [-1, 0]}
  ]};
  const entries = new Map([['feature.json', new TextEncoder().encode(JSON.stringify(data))]]);
  const sites = context().parseMapOilSites(entries, scenery);
  assert.deepEqual(Array.from(sites[0]), ['1001', 10.5, 20.5]);
  assert.equal(scenery.length, 1);
  assert.deepEqual({...scenery[0]}, {name: 'AirTrafficControl', x: 195.5, y: 122.5, angle: Math.PI / 2});
});
