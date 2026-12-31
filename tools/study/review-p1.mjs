// Recompute the retrospective P1 comparison without a model or optional packages.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {patch,previewPatch,run} from '../../src/kern.mjs';

const read=file=>JSON.parse(readFileSync(new URL('../../'+file,import.meta.url),'utf8'));
const rows=['full','patches'].flatMap(name=>read('docs/decisions/pilot-'+name+'.json'));
const tasks=['E','F','G','H'];
const modes=['js','kern','full-patch','slice-patch'];
const pairs=new Map();
for(const row of rows){
  const key=row.task+'/'+row.mode;
  assert.ok(!pairs.has(key),'Duplicate '+key);
  assert.equal(typeof row.success,'boolean');
  for(const n of [row.input,row.output])assert.ok(Number.isSafeInteger(n)&&n>=0,key);
  pairs.set(key,row);
}
function get(task,mode){
  const row=pairs.get(task+'/'+mode);
  assert.ok(row,'Missing '+task+'/'+mode);
  assert.equal(row.variant,tasks.includes(task)?'change':'new');
  return row;
}
for(const t of ['A','B','C','D'])for(const m of ['js','kern'])get(t,m);
const edits=modes.map(mode=>{
  const attempts=tasks.map(t=>get(t,mode));
  const solved=attempts.filter(r=>r.success).map(r=>r.task);
  const sum=field=>attempts.reduce((s,r)=>s+r[field],0);
  const tokens=sum('input')+sum('output');
  return {mode,solved,input:sum('input'),output:sum('output'),tokens,
    tokensPerSuccess:solved.length?tokens/solved.length:null};
});
assert.equal(rows.length,24);
const paired=tasks.map(task=>({task,js:get(task,'js').success,slice:get(task,'slice-patch').success}));
const [js,,full,slice]=edits;
console.log(JSON.stringify({edits,paired,inputSavedVsFullPatch:full.input-slice.input,
  outputSavedVsFullPatch:full.output-slice.output,
  tokenRatioPerSuccess:slice.tokensPerSuccess!==null&&js.tokensPerSuccess>0?
    slice.tokensPerSuccess/js.tokensPerSuccess:null},null,2));

// Probe the current public example separately. Never change it or add it to P1.
const original=read('examples/upload.kern.json');
const change=[{id:'chunked',was:['gt','$sizeMB',50],set:['gt','$sizeMB',50.5]}];
const input={sizeMB:50.25};
const preview=previewPatch(original,change);
const before=run(original,input).out;
assert.deepEqual(before,{mode:'chunked',partCount:6});
const accepted=preview.tests.failed===0;
const after=accepted?run(patch(original,change),input).out:null;
console.log(JSON.stringify({input,preview,accepted,before,after},null,2));
