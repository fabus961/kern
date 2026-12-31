import test from 'node:test';
import assert from 'node:assert/strict';
import {slots,simulate,account} from '../tools/study/feasibility.mjs';

test('R-10 · 24 tasks in 12 groups with one of each arm and model per task',()=>{
  const plan=slots();
  assert.deepEqual(plan,slots());
  assert.equal(plan.length,288);
  assert.equal(new Set(plan.map(r=>r.group)).size,12);
  assert.equal(new Set(plan.map(r=>r.task)).size,24);
  for(const family of ['simple','shared','state','typed']){
    const rows=plan.filter(r=>r.family===family);
    assert.equal(new Set(rows.map(r=>r.size)).size,2);
    assert.equal(new Set(rows.map(r=>r.group)).size,3);
    for(const group of new Set(rows.map(r=>r.group))){
      const tasks=new Set(rows.filter(r=>r.group===group).map(r=>r.task));
      assert.equal(tasks.size,2);
      for(const task of tasks)for(const model of ['mock-1','mock-2']){
        assert.equal(rows.filter(r=>r.task===task&&r.model===model).map(r=>r.arm).sort().join(''),'ABCDEF');
      }
    }
  }
  const report=account(simulate());
  assert.equal(report.strata.length,8);
  assert.equal(report.modelRequests,0);
  assert.equal(report.failures,58);
  const arms=report.strata.flatMap(s=>Object.values(s.byArm));
  assert.equal(arms.reduce((n,a)=>n+a.errors.timeout,0),11);
  assert.ok(arms.every(a=>a.attempts===6));
  assert.ok(arms.filter(a=>a.errors.timeout).every(a=>a.tokensPerHit===null));
});

test('R-10 · interrupted budgets, replays and invalid measurements cannot produce a complete report',()=>{
  for(const budget of [{timeMs:90000},{tokenCap:8192}]){
    const rows=simulate(budget);
    assert.equal(rows.length,1);
    assert.throws(()=>account(rows),/Incomplete/);
  }
  for(const change of [{slot:slots()[1]},{started:false},{elapsedMs:90001},{outcome:'timeout'},
    {outcome:'skipped'},{input:7169},{output:1025},{output:-1},{input:undefined}]){
    const rows=simulate();
    Object.assign(rows[0],change);
    assert.throws(()=>account(rows));
  }
});

test('R-10 · include failed costs within model and family, preserve undefined ratios',()=>{
  const rows=simulate().map(row=>({...row,elapsedMs:1,input:90,output:10,outcome:'hit'}));
  const arm=rows.filter(({slot:s})=>s.family==='simple'&&s.model==='mock-1'&&s.arm==='F');
  arm[0].outcome='contract';
  const first=()=>account(rows).strata[0];
  assert.equal(first().byArm.F.tokensPerHit,120);
  assert.ok(Math.abs(first().savingFvsB+0.2)<1e-12);
  arm[0].output=null;
  assert.equal(first().savingFvsB,null);
  assert.equal(account(rows).strata[4].savingFvsB,0);
  for(const row of arm)Object.assign(row,{output:10,outcome:'domain'});
  assert.equal(first().byArm.F.tokens,600);
  assert.equal(first().savingFvsB,null);
});
