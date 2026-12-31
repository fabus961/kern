import test from 'node:test';
import assert from 'node:assert/strict';
import {exampleLog,project} from '../tools/study/operations.mjs';
import {branch} from '../tools/study/decision.mjs';

test('R-11 · include assistance, rework and rollback in the ten matched changes',()=>{
  const {summary,projections}=project(exampleLog().reverse());
  assert.equal(summary.current.totalMinutes,160);
  assert.deepEqual(summary.kern,{changes:10,totalMinutes:120,questions:4,rework:10,rollback:6,firstUnaidedRepeat:10});
  assert.deepEqual(projections.map(p=>[p.changes,p.net,p.months,p.withinLimit]),
    [[10,-20,null,false],[20,20,36,false],[40,100,7.2,true]]);
  const moreSupport=exampleLog().map(r=>r.method==='kern'?{...r,questions:6}:r);
  assert.equal(project(moreSupport).summary.kern.firstUnaidedRepeat,null);
  assert.ok(project(moreSupport).projections.every(p=>!p.withinLimit));
});

test('R-11 · missing paired changes, unresolved failures and unknown minutes block projections',()=>{
  assert.throws(()=>project(exampleLog().slice(1)));
  for(const change of [{day:2},{method:'kern'},{completed:false},{review:null},{rework:undefined},
    {rollback:-1},{questions:Infinity},{change:1440}]){
    const rows=exampleLog();
    Object.assign(rows[0],change);
    assert.throws(()=>project(rows));
  }
});

test('R-12 · missing evidence stays unresolved, risk takes priority, no branch authorizes adoption',()=>{
  const positive={safe:true,need:true,simpler:false,review:true,model:true,paysBack:true};
  assert.equal(branch({...positive,need:false}),'maintain');
  assert.equal(branch({...positive,need:false,safe:false}),'stop');
  for(const key of Object.keys(positive)){
    assert.equal(branch({...positive,[key]:undefined}),key==='safe'?'stop':'unresolved');
  }
});
