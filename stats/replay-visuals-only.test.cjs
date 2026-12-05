const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../replay-analyzer.js'),'utf8');
const start=source.indexOf('  function recordedSummaryNotice('),end=source.indexOf('\n  function attachPublishedPlayerStats',start);
const c=vm.createContext({formatDuration:n=>String(n)});vm.runInContext(source.slice(start,end),c);
test('visual-only playback prominently retains the recorded cheat and unverified-result notice',()=>{
 const extraction={players:[],engineAnalysis:{extended:{tacticalReplay:{visualsOnly:true}}}};
 assert.match(c.recordedSummaryNotice(extraction),/marked as cheated/);
 assert.match(c.recordedSummaryNotice(extraction),/results remain unverified/);
});
test('ordinary replays do not acquire a cheat notice',()=>{
 assert.equal(c.recordedSummaryNotice({players:[]}), '');
 const s=c.recordedSummaryNotice({players:[{summary:{statsSource:'replay-snapshot',sampledAtMilliseconds:1000}}]});
 assert.match(s,/last recorded snapshots/);assert.doesNotMatch(s,/marked as cheated/);
});
