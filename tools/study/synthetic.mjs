import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,writeFile,unlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {packet,checkReview,readStudy,plan,prepare,generate,evaluate} from './cohort.mjs';
import {design,validate,controls,collectSequence,blindScore} from './protocol.mjs';

import {tasks} from './fixtures.mjs';
const common={inputs:tasks[0].inputs};
const study={protocol:'S1',kind:'synthetic',author:'test',reviewer:'test',seed:42,repeats:2,
  model:'fixture',digest:'0'.repeat(64),tasks};
const demos={
  sum:['({xs})=>({out:{value:xs.reduce((a,b)=>a+b,0)},state:{}})',
    {kern:1,in:tasks[1].inputs,let:{s:['sum','$xs']},out:{value:'$s'}}],
  state:['({x},{n})=>({out:{value:x+n},state:{n:x+n}})',
    {kern:1,in:common.inputs,state:{n:{type:'num',init:0,next:'$s'}},let:{s:['add','$x','$n']},out:{value:'$s'}}],
  api:['(input,state,{a})=>({out:{label:a.text},state:{}})',
    {kern:1,in:{},api:{a:{type:'str',path:['text']}},let:{},out:{label:'$a'}}]
};
const fixture=async({task,mode,repeat,request})=>{
  assert.ok(!JSON.stringify(request).includes('HIDDEN_GOLD_17'));
  const t=tasks.find(t=>t.id===task);
  let raw;
  if(task==='fn')raw=mode==='js'?t.base.js:mode==='kern'?JSON.stringify(t.base.program):
    JSON.stringify([{fn:'scale',id:'a',was:['add','$v',1],set:['mul','$v',2]}]);
  else if(task==='edge'){
    const p=structuredClone(t.base.program);
    p.let.ok[0]='ge';
    raw=mode==='js'?t.base.js.replace('x>3','x>=3'):mode==='kern'?JSON.stringify(p):
      JSON.stringify([{id:'ok',was:t.base.program.let.ok,set:p.let.ok}]);
  }else raw=mode==='js'?demos[task][0]:JSON.stringify(demos[task][1]);
  if(task==='state'&&repeat&&mode==='js')raw='({x})=>({out:{value:x},state:{n:0}})';
  if(task==='sum'&&repeat&&mode==='kern')raw='bad';
  return {message:{content:raw},prompt_eval_count:100,eval_count:20};
};

export async function synthetic(){
  const root=await mkdtemp(join(tmpdir(),'kern-study-'));
  const dir=join(root,'wave');
  try{
    assert.throws(()=>validate({...study,kind:'independent'}));
    assert.deepEqual(design(study),design(study));
    const broken=structuredClone(study);broken.tasks[0].base.js='x=>({out:{},state:{}})';
    await assert.rejects(controls(broken),/Baseline disagreement/);
    const form=packet(study);
    assert.ok(!JSON.stringify(form).includes('"base"'));
    assert.ok(!JSON.stringify(form).includes('"model"'));
    assert.ok(form.tasks.every(t=>t.cases.every(c=>c.out===null&&c.next===null)));
    await assert.rejects(prepare({...study,kind:'independent',reviewer:'second'},dir),/Published task/);
    assert.throws(()=>checkReview(study,form),/review/);
    for(const [i,t] of tasks.entries()){
      for(const [j,{out,next}] of t.cases.entries())Object.assign(form.tasks[i].cases[j],{out,next});
    }
    const {tasks:rowsToWrite,...header}=form;
    const reviewPath=join(root,'review.jsonl');
    await writeFile(reviewPath,[header,...rowsToWrite].map(row=>JSON.stringify(row)).join('\n'));
    const review=await readStudy(reviewPath);
    assert.equal(checkReview(study,review),checkReview(study,form));
    review.tasks[2].cases[1].next={n:0};
    assert.throws(()=>checkReview(study,review),/review/);
    const preview=await plan(study,form);
    assert.equal(preview.comparisons.length,9);
    assert.ok(!JSON.stringify(preview).includes('HIDDEN_GOLD_17'));
    const {digest,count}=await prepare(study,dir,form);
    assert.equal(preview.digest,digest);
    assert.equal(preview.count,count);
    assert.equal(count,28);
    await assert.rejects(generate(dir,digest),/separate/);
    await assert.rejects(generate(dir,'invalid',fixture),/fingerprint/);
    await generate(dir,digest,fixture);
    let repeats=0;await generate(dir,digest,()=>{repeats++});assert.equal(repeats,0);
    const interrupted=design(study).find(r=>r.repeat===1&&r.task==='api'&&r.mode==='js');
    await unlink(join(dir,'responses',interrupted.id+'.json'));
    const metrics=await evaluate(dir,digest);
    const rows=metrics.results;
    assert.equal(rows.filter(r=>r.success).length,17);
    assert.equal(rows.filter(r=>r.regression).length,4);
    assert.equal(rows.filter(r=>r.error==='INVALID').length,1);
    assert.equal(rows.filter(r=>r.error==='REQUEST').length,1);
    assert.ok(!JSON.stringify(metrics).includes('HIDDEN_GOLD_17'));
    const state=tasks[2];
    const probe=await collectSequence(state,'js',
      '()=>({out:{fields:Object.keys(JSON.parse(payload)).sort(),first:!globalThis.seen},state:(globalThis.seen=true,{})})');
    for(const answer of probe){
      assert.deepEqual(answer.out,{fields:['input','mock','state'],first:true});
    }
    const actual=await collectSequence(state,'js',demos.state[0]);
    actual[1].state.n=0;
    assert.equal(blindScore(state,actual).success,false);
    const path=join(dir,'frozen.json'),changed=JSON.parse(await readFile(path));
    changed.study.tasks[0].goal='changed';
    await writeFile(path,JSON.stringify(changed));
    await assert.rejects(evaluate(dir,digest),/fingerprint/);
    return metrics;
  }finally{await rm(root,{recursive:true,force:true})}
}
