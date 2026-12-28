import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {readZipMember} from './replay-td-outcome.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');

// Resolve the same first-match search path as the engine. Never extract members
// or combine/replace gameplay code. Stock archives are only read as a fallback.
export function replayScriptLayout(required,workDirectory,stockPath) {
  let archiveBytes=0;
  const archives=required.map(hash=>{
    const bytes=readFileSync(join(workDirectory,'mods','downloads',hash));
    archiveBytes+=bytes.length;
    if(archiveBytes>256*1024*1024)throw Error('Combined mod scripts exceed the automatic layout memory budget.');
    if(sha(bytes)!==hash)throw Error('Arc mod identity mismatch.');
    return {hash,bytes};
  });
  if(stockPath)archives.push({hash:null,bytes:readFileSync(stockPath)});
  const cache=new Map();
  function resolve(member){
    if(typeof member!=='string'||member.startsWith('/')||member.includes('\\')||member.includes(':')||member.split('/').some(p=>p==='..'||p===''))throw Error('Unsupported script include path.');
    if(cache.has(member))return cache.get(member);
    for(const archive of archives){
      const bytes=readZipMember(archive.bytes,member,{optional:true});
      if(bytes!==null){const result={bytes,hash:archive.hash,sha256:sha(bytes),path:member};cache.set(member,result);return result;}
    }
    cache.set(member,null);return null;
  }
  function audit(root){
    const visited=new Set(),receipts=[];let conservative=true,total=0;
    function walk(member,depth){
      if(visited.has(member))return;
      if(depth>32||visited.size>=128){conservative=false;return;}
      visited.add(member);
      let selected;try{selected=resolve(member);}catch{conservative=false;return;}
      if(!selected){conservative=false;return;}
      total+=selected.bytes.length;if(total>8*1024*1024){conservative=false;return;}
      const text=selected.bytes.toString('utf8');
      if(/_mawayArc(?:Pos|Event)_|maway-arc-(?:positions|events)\.js/.test(text))throw Error('Arc recorder namespace collides with the recorded mod.');
      const subscriptions=[...text.matchAll(/\breceiveAllEvents\b/g)].length;
      receipts.push({path:member,modHash:selected.hash,sha256:selected.sha256,subscriptions});
      // Unknown dynamic loading/evaluation cannot establish full event coverage.
      if(/\beval\s*\(|\bFunction\s*\(/.test(text))conservative=false;
      const includes=[...text.matchAll(/\binclude\s*\(\s*["']([^"']+)["']\s*\)/g)];
      if(includes.length!==[...text.matchAll(/\binclude\s*\(/g)].length)conservative=false;
      for(const include of includes)walk(include[1],depth+1);
    }
    walk(root,0);
    return {profile:'resolved-script-layout-v1',conservative,files:receipts};
  }
  return {resolve,audit};
}
