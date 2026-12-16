const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const code=fs.readFileSync(require.resolve("./replay-analyzer.js"),"utf8");
const read=vm.runInNewContext(code.slice(code.indexOf("  function publicReplayMessages("),code.indexOf("  let chatRows"))+"publicReplayMessages");
const extract=records=>read({players:[{index:2,name:"Blue"},{index:3,name:"Observer",spectator:true}],endInfo:{gameTimeElapsed:5000,bohaPublicChatV1:records}});
const line={sender:2,timeMs:2000,text:"gg"};
test("legacy replays and oversized public chat lists are ignored",()=>{
  assert.equal(read({}).length,0);
  assert.equal(extract(Array(1001).fill(line)).length,0);
});
test("public chat only accepts in-range player records of the expected shape",()=>{
  const rejected=[null,{sender:3},{sender:4},{sender:"2"},{timeMs:-1},{timeMs:5001},{timeMs:NaN},{text:42},{text:" "},{text:"x".repeat(1025)},{channel:"team"},{private:true}];
  assert.equal(extract([null,...rejected.slice(1).map(r=>({...line,...r}))]).length,0);
});
test("replay slots supply chat names and equal timestamps preserve order",()=>{
  const rows=extract([line,{...line,timeMs:1000,text:"first"},{...line,text:"last"}]);
  assert.equal(rows.map(r=>r.text).join(","),"first,gg,last");
  assert.ok(rows.every(r=>r.name==="Blue"));
});
