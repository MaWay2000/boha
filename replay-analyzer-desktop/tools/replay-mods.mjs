import {createHash,randomBytes} from 'node:crypto';
import {existsSync,readFileSync,mkdirSync,writeFileSync,renameSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {scanReplayFile} from './replay-virus-scan.mjs';

// Optional telemetry is safe for ordinary replays from any host. Gameplay mods
// and map mods keep their own scripts and must never receive this override.
export function canInstallReplayTelemetry(required, hasMapMod) {
  return Array.isArray(required) && required.length === 0 && hasMapMod === false;
}

// Retained for compatibility with previously saved Trident observer receipts.
// New stacks use recorded-order mounting without a package-hash allowlist.
export const TRIDENT_MODS = Object.freeze([
  '19d58e8d729387e11d431247fb6d5c24965b4814b7018a4bad3be3cc51b6b73b',
  'ffc45b6b9eac5d902262f2c082a0062745d2f5d2165d06e607ea3b7628b7a37f',
]);
export function isTridentModStack(required) {
  return Array.isArray(required) && required.length === TRIDENT_MODS.length
    && new Set(required).size === required.length && TRIDENT_MODS.every(hash => required.includes(hash));
}

export function replayModHashes(buffer) {
  if(buffer.length<12||buffer.subarray(0,4).toString()!=='WZrp')throw new Error('Invalid replay header.');
  const length=buffer.readUInt32BE(4);
  if(length<2||length>4*1024*1024||8+length>buffer.length)throw new Error('Invalid replay header length.');
  const header=JSON.parse(buffer.subarray(8,8+length).toString('utf8'));
  const hashes=header.gameOptions?.game?.modHashes??[];
  if(!Array.isArray(hashes)||hashes.length>32||hashes.some(hash=>typeof hash!=='string'||!/^[a-f0-9]{64}$/.test(hash)))throw new Error('Invalid recorded mod hashes.');
  if(new Set(hashes).size!==hashes.length)throw new Error('Duplicate recorded mod hash.');
  return hashes;
}
export function verifyModBytes(bytes,hash) {
  if(createHash('sha256').update(bytes).digest('hex')!==hash)throw new Error('Replay mod SHA-256 mismatch: '+hash);
  if(bytes.length<4||bytes[0]!==0x50||bytes[1]!==0x4b)throw new Error('Replay mod is not a ZIP archive: '+hash);
  return bytes;
}
export function modDownloadUrl(hash,references,source) {
  const reference=references.find(mod=>mod?.hash===hash);
  const expected='https://api.wavehoster.net/v1/mods/'+hash;
  const discoverable=source==='wavehoster'&&(!reference||reference.url==null||reference.url==='');
  if(!discoverable&&(!reference||reference.url!==expected))throw new Error('Exact replay mod is unavailable: '+hash);
  return expected;
}
export function replayModMounts(required) {
  return required.map((hash,index)=>({hash,name:required.length===1?hash+'.wz':`m${String(index).padStart(2,'0')}.wz`}));
}
export function replayModReferences(required,references,source) {
  if(source!=='wavehoster')return references;
  const supplied=Array.isArray(references)?references:[];
  return required.map(hash=>{
    const reference=supplied.find(mod=>mod?.hash===hash);
    return reference?.url?reference:{...reference,hash,url:'https://api.wavehoster.net/v1/mods/'+hash};
  });
}
export async function installReplayMods(buffer,{references=[],cacheDirectory,workDirectory,source,fetcher=fetch}) {
  const required=replayModHashes(buffer);
  if(!required.length)return {required:[],verified:[]};
  if(!Array.isArray(references))throw new Error('Invalid replay mod references.');
  mkdirSync(cacheDirectory,{recursive:true});
  const destination=join(workDirectory,'mods','downloads');mkdirSync(destination,{recursive:true});
  const mounts=replayModMounts(required);
  const registry=join(cacheDirectory,'verified-mods');mkdirSync(registry,{recursive:true});
  for(const {hash,name} of mounts) {
    const cached=join(cacheDirectory,hash);let bytes;
    if(existsSync(cached)) {
      try{bytes=verifyModBytes(readFileSync(cached),hash);}catch{rmSync(cached,{force:true});}
    }
    if(!bytes) {
      const response=await fetcher(modDownloadUrl(hash,references,source),{redirect:'error',signal:AbortSignal.timeout(60000)});
      if(!response.ok)throw new Error('Replay mod download HTTP '+response.status+': '+hash);
      const chunks=[];let size=0;
      for await(const chunk of response.body){size+=chunk.length;if(size>128*1024*1024)throw new Error('Replay mod exceeds the size limit.');chunks.push(chunk);}
      bytes=verifyModBytes(Buffer.concat(chunks),hash);
      const temporary=cached+'.tmp-'+randomBytes(6).toString('hex');
      writeFileSync(temporary,bytes);renameSync(temporary,cached);
    }
    const scan = await scanReplayFile(cached);
    if (scan.sha256 !== hash) throw new Error('Replay mod changed during virus scanning: '+hash);
    writeFileSync(join(destination,hash),bytes);
    const receiptPath=join(registry,hash+'.json');
    let receipt;
    try{receipt=JSON.parse(readFileSync(receiptPath,'utf8'));}catch{}
    if(receipt?.profile!=='hash-verified-replay-mod-v1'||receipt.hash!==hash||receipt.size!==bytes.length){
      const temporary=receiptPath+'.tmp-'+randomBytes(6).toString('hex');
      writeFileSync(temporary,JSON.stringify({profile:'hash-verified-replay-mod-v1',hash,size:bytes.length,verifiedAt:new Date().toISOString()})+'\n');
      renameSync(temporary,receiptPath);
    }
    // Replay loading checks downloads/, while headless host-mode search paths
    // also require the explicit multiplayer mod in their versioned directory.
    const header=JSON.parse(buffer.subarray(8,8+buffer.readUInt32BE(4)).toString('utf8'));
    const version=String(header.gameOptions?.versionString||'');
    const versions=[version,version.split('.').slice(0,2).join('.')].filter(value=>/^\d+[.]\d+(?:[.]\d+)?$/.test(value));
    for(const relative of ['mods/multiplay',...versions.map(value=>'mods/'+value+'/multiplay')]) {
      const folder=join(workDirectory,...relative.split('/'));mkdirSync(folder,{recursive:true});writeFileSync(join(folder,name),bytes);
    }
  }
  // PhysicsFS enumerates filenames alphabetically. Short ordered aliases keep
  // host-mode mounting identical to the replay's hash order, including overrides.
  // All 32 aliases still fit the engine's 254-character mod-list receipt.
  return {required,verified:[...required],mounts,profile:'recorded-order-v1'};
}
