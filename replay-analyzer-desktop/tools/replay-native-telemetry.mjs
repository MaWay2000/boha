import {createReadStream,existsSync,statSync} from 'node:fs';
import {createInterface} from 'node:readline';
import {createHash} from 'node:crypto';
const PROFILE='maway-native-events-v1';
const unsigned=value=>Number.isSafeInteger(value)&&value>=0;
const slot=value=>unsigned(value)&&value<32;
const fixed=value=>typeof value==='string'&&/^-?\d{1,20}$/.test(value);
const requireThat=(condition,message)=>{if(!condition)throw new Error(message);};
const object=value=>{
 requireThat(value&&unsigned(value.id)&&slot(value.player)&&['unit','structure'].includes(value.kind)&&unsigned(value.cost),'Invalid native object');
 return {id:value.id,player:value.player,kind:value.kind,cost:value.cost,name:String(value.name||value.kind).slice(0,160),
  x:typeof value.x==='number'&&Number.isFinite(value.x)?value.x/128:null,
  y:typeof value.y==='number'&&Number.isFinite(value.y)?value.y/128:null,coordinateSpace:'map-tiles'};
};
const source=value=>{
 if(value==null)return null;
 requireThat(value.player==null||slot(value.player),'Invalid damage source');
 return {player:value.player??null,firingPlayer:slot(value.firingPlayer)?value.firingPlayer:null,
  object:value.object?object(value.object):null,weapon:typeof value.weapon==='string'?value.weapon.slice(0,160):null};
};
function playerStats(player){return {player,hitPointsDealt:0,hitPointsLost:0,shieldPointsDealt:0,shieldPointsLost:0,
 unattributedHitPointsLost:0,enemyKills:0,enemyStructureKills:0,alliedKills:0,alliedStructureKills:0,combatDeaths:0,unattributedCombatDeaths:0,
 enemyUnitValueDestroyed:0,enemyUnitValueLost:0,repairPointsGiven:0,repairPointsReceived:0,
 donatedObjects:0,receivedObjects:0,donatedPowerDebitFixed:'0',receivedPowerCreditFixed:'0',
 powerCreditFixed:'0',powerDebitFixed:'0',wastedPowerFixed:'0',initialPowerFixed:null,finalPowerFixed:null,powerOperations:Object.create(null)};}
function plus(target,key,value){const sum=target[key]+value;requireThat(Number.isSafeInteger(sum),'Native total exceeds safe numeric range');target[key]=sum;}
function plusFixed(target,key,value){target[key]=(BigInt(target[key]||'0')+value).toString();}
export function nativeAccumulator(options={}){
 const players=new Map(),events=[],samples=new Map(),deaths=new Map(),credits=new Set(),errors=[],initialSlots=new Set();
 let count=0,lastTime=0,started=false,ended=false,endTime=null;
 const stats=player=>{if(!players.has(player))players.set(player,playerStats(player));return players.get(player);};
 const error=message=>{if(errors.length<20)errors.push(message);};
 const read=raw=>{
  try{
   requireThat(raw&&raw.schemaVersion===1&&raw.sequence===count,'Missing, duplicate or out-of-order native record');
   count++;requireThat(!ended,'Records after native completion');
   requireThat(unsigned(raw.timeMilliseconds)&&raw.timeMilliseconds>=lastTime,'Invalid native game time');lastTime=raw.timeMilliseconds;
   const timeMilliseconds=raw.timeMilliseconds;
   if(raw.type==='start'){
    requireThat(!started&&raw.profile===PROFILE&&raw.gameVersion==='4.7.0','Invalid native start receipt');
    requireThat(Array.isArray(raw.powerBalances)&&raw.powerBalances.length>0&&raw.powerBalances.length<=32,'Missing starting power balances');
    const seen=new Set();for(const balance of raw.powerBalances){
     requireThat(slot(balance.player)&&fixed(balance.balanceFixed)&&!seen.has(balance.player),'Invalid starting power balance');seen.add(balance.player);
     const row=stats(balance.player);
     initialSlots.add(balance.player);
     if(row.finalPowerFixed!=null)requireThat(row.finalPowerFixed===balance.balanceFixed,'Power coverage gap before game start');
     else{row.initialPowerFixed=balance.balanceFixed;row.finalPowerFixed=balance.balanceFixed;}
     row.gameStartPowerFixed=balance.balanceFixed;
    }
    started=true;return;
   }
   if(raw.type==='end'){
    requireThat(raw.profile===PROFILE&&raw.complete===true&&raw.recordsBeforeEnd===count-1,'Invalid native completion receipt');
    requireThat(Array.isArray(raw.powerBalances)&&raw.powerBalances.length===initialSlots.size,'Missing final power balances');
    const seen=new Set();for(const balance of raw.powerBalances){
     requireThat(slot(balance.player)&&fixed(balance.balanceFixed)&&initialSlots.has(balance.player)&&!seen.has(balance.player),'Invalid final power balance');seen.add(balance.player);
     requireThat(stats(balance.player).finalPowerFixed===balance.balanceFixed,'Final power balance does not reconcile');
    }
    ended=true;endTime=timeMilliseconds;return;
   }
   if(raw.type==='power'){
    requireThat(slot(raw.player)&&fixed(raw.beforeFixed)&&fixed(raw.afterFixed)&&raw.fractionBits===32&&typeof raw.operation==='string','Invalid native power operation');
    const row=stats(raw.player),before=BigInt(raw.beforeFixed),after=BigInt(raw.afterFixed),delta=after-before;
    requireThat(raw.wastedFixed==null||fixed(raw.wastedFixed),'Invalid wasted power');
    const wasted=BigInt(raw.wastedFixed||'0');requireThat(wasted>=0n,'Negative storage waste');plusFixed(row,'wastedPowerFixed',wasted);
    if(row.finalPowerFixed!=null)requireThat(row.finalPowerFixed===raw.beforeFixed,'Unrecorded power change detected');
    if(row.initialPowerFixed==null)row.initialPowerFixed=raw.beforeFixed;row.finalPowerFixed=raw.afterFixed;
    const operation=raw.operation.slice(0,80),op=row.powerOperations[operation]||={creditFixed:'0',debitFixed:'0',wastedFixed:'0',transactions:0};
    plusFixed(op,'wastedFixed',wasted);
    op.transactions++;if(delta>0n){plusFixed(row,'powerCreditFixed',delta);plusFixed(op,'creditFixed',delta);}else{plusFixed(row,'powerDebitFixed',-delta);plusFixed(op,'debitFixed',-delta);}
    const key=`power:${raw.player}:${Math.floor(timeMilliseconds/10000)}`;
    let sample=samples.get(key);
    if(!sample){sample={type:'powerFlow',player:raw.player,timeMilliseconds,windowStartMilliseconds:Math.floor(timeMilliseconds/10000)*10000,windowEndMilliseconds:Math.min(Math.floor(timeMilliseconds/10000)*10000+10000,options.durationMilliseconds),beforeFixed:raw.beforeFixed,afterFixed:raw.afterFixed,creditFixed:'0',debitFixed:'0',wastedFixed:'0',transactions:0};samples.set(key,sample);}
    plusFixed(sample,'wastedFixed',wasted);
    sample.timeMilliseconds=timeMilliseconds;sample.afterFixed=raw.afterFixed;sample.transactions++;
    plusFixed(sample,delta>0n?'creditFixed':'debitFixed',delta>0n?delta:-delta);
    return;
   }
   if(raw.type==='powerDonation'){
    requireThat(slot(raw.from)&&slot(raw.to)&&raw.from!==raw.to&&fixed(raw.debitedFixed)&&fixed(raw.creditedFixed)&&raw.fractionBits===32,'Invalid native power donation');
    const debit=BigInt(raw.debitedFixed),credit=BigInt(raw.creditedFixed);
    requireThat(debit>=0n&&credit>=0n&&credit<=debit,'Invalid applied donation amount');
    plusFixed(stats(raw.from),'donatedPowerDebitFixed',debit);plusFixed(stats(raw.to),'receivedPowerCreditFixed',credit);
    events.push({type:raw.type,timeMilliseconds,from:raw.from,to:raw.to,debitedFixed:raw.debitedFixed,creditedFixed:raw.creditedFixed});return;
   }
   const item=object(raw.object),target=stats(item.player);
   if(raw.type==='scriptHealth'){
    requireThat(unsigned(raw.before)&&unsigned(raw.after),'Invalid script health change');
    events.push({type:'scriptHealth',timeMilliseconds,object:item,before:raw.before,after:raw.after});return;
   }
   if(raw.type==='objectDonation'||raw.type==='capture'){
    requireThat(slot(raw.from)&&raw.from!==raw.to&&raw.to===item.player,'Invalid native ownership event');
    if(raw.type==='objectDonation'){plus(stats(raw.from),'donatedObjects',1);plus(target,'receivedObjects',1);}
    events.push({type:raw.type,timeMilliseconds,object:item,from:raw.from,to:raw.to});return;
   }
   if(raw.type==='repair'){
    requireThat(unsigned(raw.hitPoints)&&raw.hitPoints>0&&typeof raw.mechanism==='string','Invalid applied repair');
    const repairer=raw.repairer?object(raw.repairer):null;
    plus(target,'repairPointsReceived',raw.hitPoints);if(repairer)plus(stats(repairer.player),'repairPointsGiven',raw.hitPoints);
    const key=`repair:${item.kind}:${item.id}:${item.player}:${repairer?.kind??'none'}:${repairer?.id??'none'}:${repairer?.player??'none'}:${raw.mechanism}:${Math.floor(timeMilliseconds/10000)}`;
    let sample=samples.get(key);
    if(!sample){sample={type:'repair',timeMilliseconds,windowStartMilliseconds:Math.floor(timeMilliseconds/10000)*10000,windowEndMilliseconds:Math.min(Math.floor(timeMilliseconds/10000)*10000+10000,options.durationMilliseconds),object:item,repairer,hitPoints:0,mechanism:raw.mechanism.slice(0,80)};samples.set(key,sample);}
    plus(sample,'hitPoints',raw.hitPoints);sample.timeMilliseconds=timeMilliseconds;return;
   }
   const attacker=source(raw.source);
   requireThat(raw.allied==null||typeof raw.allied==='boolean','Invalid alliance evidence');
   if(raw.type==='damage'){
    requireThat(unsigned(raw.hitPoints)&&unsigned(raw.shieldPoints),'Invalid exact damage');
    plus(target,'hitPointsLost',raw.hitPoints);plus(target,'shieldPointsLost',raw.shieldPoints);
    if(attacker?.player!=null){plus(stats(attacker.player),'hitPointsDealt',raw.hitPoints);plus(stats(attacker.player),'shieldPointsDealt',raw.shieldPoints);}
    else plus(target,'unattributedHitPointsLost',raw.hitPoints);
    const key=`damage:${attacker?.player??'none'}:${item.player}:${raw.allied}:${Math.floor(timeMilliseconds/10000)}`;
    let sample=samples.get(key);
    if(!sample){sample={type:'damage',timeMilliseconds,windowStartMilliseconds:Math.floor(timeMilliseconds/10000)*10000,windowEndMilliseconds:Math.min(Math.floor(timeMilliseconds/10000)*10000+10000,options.durationMilliseconds),player:attacker?.player??null,targetPlayer:item.player,allied:raw.allied??null,hitPoints:0,shieldPoints:0};samples.set(key,sample);}
    plus(sample,'hitPoints',raw.hitPoints);plus(sample,'shieldPoints',raw.shieldPoints);sample.timeMilliseconds=timeMilliseconds;return;
   }
   const key=`${item.kind}:${item.id}`;
   if(raw.type==='combatKill'){
    requireThat(!deaths.has(key),'Duplicate combat death');
    plus(target,'combatDeaths',1);
    const event={type:'combatKill',timeMilliseconds,object:item,source:attacker,allied:raw.allied??null,credited:false};
    deaths.set(key,event);events.push(event);return;
   }
   if(raw.type==='killCredit'){
    requireThat(attacker?.player!=null&&typeof raw.allied==='boolean'&&!credits.has(key)&&deaths.has(key),'Invalid engine kill credit');
    credits.add(key);const event=deaths.get(key);event.source=attacker;event.allied=raw.allied;event.credited=true;
    plus(stats(attacker.player),item.kind==='unit'?(raw.allied?'alliedKills':'enemyKills'):(raw.allied?'alliedStructureKills':'enemyStructureKills'),1);
    if(!raw.allied&&item.kind==='unit'){plus(stats(attacker.player),'enemyUnitValueDestroyed',item.cost);plus(target,'enemyUnitValueLost',item.cost);}
    return;
   }
   throw new Error('Unsupported native record type');
  }catch(caught){error(caught.message);}
 };
 const finish=()=>{
  if(!started)error('Native start receipt missing');if(!ended)error('Native completion receipt missing');
  if(!unsigned(options.durationMilliseconds)||endTime!==options.durationMilliseconds)error('Native recording does not cover the full replay');
  if(options.complete!==true)error('Replay completion is unverified');
  for(const event of deaths.values())if(!event.credited)plus(stats(event.object.player),'unattributedCombatDeaths',1);
  const complete=errors.length===0;
  return {schemaVersion:1,profile:PROFILE,complete,durationMilliseconds:endTime,rawRecords:count,errors,
   players:[...players.values()].sort((a,b)=>a.player-b.player),
   events:[...events,...samples.values()].sort((a,b)=>a.timeMilliseconds-b.timeMilliseconds)};
 };
 return {read,error,finish};
}
export function compileNativeRecords(records,options={}){const accumulator=nativeAccumulator(options);for(const row of records)accumulator.read(row);return accumulator.finish();}
export async function readNativeTelemetry(file,options={}){
 if(!existsSync(file))return null;
 const accumulator=nativeAccumulator(options),hash=createHash('sha256');
 if(statSync(file).size>8*1024*1024*1024)return {schemaVersion:1,profile:PROFILE,complete:false,errors:['Native log exceeds size limit'],players:[],events:[]};
 const input=createReadStream(file);input.on('data',bytes=>hash.update(bytes));
 try{for await(const line of createInterface({input,crlfDelay:Infinity})){
  if(!line.trim())continue;
  if(line.length>1000000){accumulator.error('Native record exceeds size limit');continue;}
  try{accumulator.read(JSON.parse(line));}catch{accumulator.error('Malformed native JSON record');}
 }}catch{accumulator.error('Native log could not be read completely');}
 return {...accumulator.finish(),logSha256:hash.digest('hex')};
}
