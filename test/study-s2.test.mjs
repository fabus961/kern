import test from 'node:test';
import assert from 'node:assert/strict';
import {baseline,manifest,score,report,verdict} from '../tools/study/s2.mjs';
import {rehearsal} from '../tools/study/s2-fixtures.mjs';

const expected=t=>structuredClone({declared:t.api,steps:t.cases.map(({out,next,reads})=>({out,state:next,reads}))});
const correct={success:true,regression:false,error:null,reasons:[]};

test('S2 · baseline needs a target difference and must preserve every protected field',()=>{
  const [t]=rehearsal().tasks;
  const before=expected(t);
  assert.throws(()=>baseline(t,before,before),/target/);
  before.steps[0].state.sum=2;
  assert.throws(()=>baseline(t,before,before),/target/);
  before.steps[0].out.ok=false;
  assert.throws(()=>baseline(t,before,before),/target/);
  t.changeState=['sum'];
  baseline(t,before,before);
  assert.throws(()=>baseline(t,before,expected(t)),/disagreement/);
  before.steps[0].out.ok=true;
  assert.throws(()=>baseline(t,before,before),/target/);
  assert.deepEqual(score(t,before),{success:false,regression:false,error:'WRONG',reasons:['state']});
});

test('S2 · classify lost, mistyped and delayed state, extra outputs and changes in access',()=>{
  const [state,mock]=rehearsal().tasks;
  for(const t of [state,mock])assert.deepEqual(score(t,expected(t)),correct);
  for(const [t,change,reason] of [
    [state,a=>delete a.steps[0].state.count,'state'],
    [state,a=>a.steps[0].state.sum='3','state'],
    [state,a=>a.steps[1].state.count=1,'state'],
    [state,a=>a.steps[0].out.extra=true,'output'],
    [state,a=>delete a.steps[1].out.prior,'output'],
    [state,a=>a.steps[1].out.prior=99,'output'],
    [mock,a=>a.declared.reading.path=['secret'],'declaration'],
    [mock,a=>a.steps[0].reads.reverse(),'access'],
    [mock,a=>a.steps[1].reads.push('offset'),'access'],
    [mock,a=>a.steps[1].reads.pop(),'access']
  ]){
    const value=expected(t);change(value);
    assert.deepEqual(score(t,value),{success:false,regression:true,error:'WRONG',reasons:[reason]});
  }
  assert.throws(()=>score(state,{declared:{},steps:[]}),/Incomplete/);
});

test('S2 · reject invalid references and prevent use of rehearsal data as an independent study',()=>{
  for(const change of [
    d=>d.kind='independent',d=>d.protocol='S1',d=>d.tasks[0].target='missing',
    d=>d.tasks[0].changeState=['missing'],d=>d.tasks[0].changeState=['sum','sum'],
    d=>d.tasks[0].cases[0].out.ok='true',d=>d.tasks[0].cases[0].next.sum='3',
    d=>d.tasks[1].cases[1].reads.reverse(),d=>d.tasks[1].cases[0].mock.reading.v='x',
    d=>d.tasks[1].api.offset.path=[]
  ]){
    const study=rehearsal();change(study);
    assert.throws(()=>manifest(study));
  }
});

function batch(study){
  const {protocol,digest,rows}=manifest(study);
  return {protocol,digest,results:rows.map(r=>({...r,...correct,input:1,output:2,modelMs:0,judgeMs:0}))};
}
test('S2 · reconstruct optional pairs, groups and repeats before accepting an import',()=>{
  const study=rehearsal();study.repeats=2;
  const data=batch(study);
  assert.equal(data.results.length,14);
  const a=report(study,data);
  assert.equal(a.comparisons.length,5);
  assert.deepEqual(report(study,{...data,results:data.results.toReversed()}),a);
  for(const change of [
    d=>d.results=[],d=>d.results=d.results.filter(r=>r.group!=='g2'),
    d=>d.results=d.results.filter(r=>r.mode!=='js'),d=>d.results=d.results.filter(r=>r.mode!=='kern'),
    d=>d.results=d.results.filter(r=>r.mode!=='slice-patch'),d=>d.results=d.results.filter(r=>r.repeat===0),
    d=>d.results[1]=d.results[0],d=>d.results[1].id='unexpected',d=>d.results[0].mode='kern',
    d=>d.results[0].group='g2',d=>d.results[0].input=-1,d=>d.results[0].regression=true,
    d=>d.protocol='S1',d=>d.digest='moved'
  ]){
    const copy=structuredClone(data);change(copy);
    assert.throws(()=>report(study,copy));
  }
  study.tasks[0].goal+=' Changed.';
  assert.throws(()=>report(study,data),/mismatch/);
});

test('S2 · missing response counts as an attempt with unknown cost and no leaked payload',()=>{
  const study=rehearsal(),data=batch(study);
  Object.assign(data.results[0],verdict('REQUEST'),{input:null,output:null,answer:'DO_NOT_PRINT'});
  const summary=report(study,{...data,private:'DO_NOT_PRINT'});
  assert.equal(summary.attempts,7);
  assert.equal(summary.comparisons[0].counts.js.errors.REQUEST,1);
  assert.equal(summary.comparisons[0].tokenSaving,null);
  assert.doesNotMatch(JSON.stringify(summary),/DO_NOT_PRINT|running sum|reading|offset/);
});
