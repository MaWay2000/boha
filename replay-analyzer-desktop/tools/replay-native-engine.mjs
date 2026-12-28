import {isArcMwMod} from './replay-arc-mw.mjs';
import {existsSync,readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {dirname,join,isAbsolute,basename} from 'node:path';
const hashes=new Map();
export function selectNativeReplayEngine(job,profile,fallbackPath,workerConfigPath){
 const fallback={path:fallbackPath,native:false};
 if((job?.source!=='wavehoster'&&!(Array.isArray(job?.mods)&&job.mods.some(mod=>isArcMwMod(mod?.hash))))||profile!=='4.7.0'||!Array.isArray(job.mods)||job.mods.length===0)return fallback;
 const receiptPath=join(dirname(workerConfigPath),'native-engine.json');
 if(!existsSync(receiptPath))return fallback;
 try{
  const receipt=JSON.parse(readFileSync(receiptPath,'utf8').replace(/^\uFEFF/,''));
  if(receipt.profile!=='maway-native-events-v1'||receipt.gameVersion!=='4.7.0'||!isAbsolute(receipt.path)
   ||basename(receipt.path).toLowerCase()!=='warzone2100.exe'||!/^[a-f0-9]{64}$/.test(receipt.sha256))throw new Error('Invalid native engine receipt.');
  const jobHashes=job.mods.map(mod=>mod.hash);
  const allowedStack=Array.isArray(receipt.allowedModStacks)&&receipt.allowedModStacks.some(stack=>
   Array.isArray(stack)&&stack.length===jobHashes.length&&new Set(stack).size===stack.length
    &&new Set(jobHashes).size===jobHashes.length&&stack.every(hash=>/^[a-f0-9]{64}$/.test(hash)&&jobHashes.includes(hash)));
  const automatic=receipt.autoVerifiedReplayMods===true&&job.source==='wavehoster'
   &&jobHashes.every(hash=>typeof hash==='string'&&/^[a-f0-9]{64}$/.test(hash))&&new Set(jobHashes).size===jobHashes.length;
  if(Array.isArray(receipt.allowedModHashes)&&!job.mods.every(mod=>receipt.allowedModHashes.includes(mod.hash))&&!allowedStack&&!automatic)return fallback;
  const info=statSync(receipt.path),key=[receipt.path,info.size,info.mtimeMs,info.ctimeMs].join(':');
  let hash=hashes.get(key);if(!hash){hash=createHash('sha256').update(readFileSync(receipt.path)).digest('hex');hashes.clear();hashes.set(key,hash);}
  if(hash!==receipt.sha256)throw new Error('Native engine checksum changed.');
  return {path:receipt.path,native:true,receipt:{profile:receipt.profile,sha256:hash,sourceCommit:receipt.sourceCommit,patchSha256:receipt.patchSha256}};
 }catch(error){return {...fallback,reason:error.message||'Native engine is unavailable.'};}
}
