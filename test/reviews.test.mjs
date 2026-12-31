import test from 'node:test';
import assert from 'node:assert/strict';
import {schedule,sheet,simulate,assess} from '../tools/study/reviews.mjs';

test('R-08 · two people per order and four reviews per task and method, without answer keys',()=>{
  const plan=schedule(42);
  assert.deepEqual(schedule(42),plan);
  assert.notDeepEqual(schedule(43),plan);
  assert.equal(plan.length,64);
  for(let i=0;i<4;i++)assert.equal(plan.filter(p=>p.order===i).length,16);
  for(const row of plan){
    assert.equal(plan.filter(p=>p.method===row.method&&p.id===row.id).length,4);
    assert.deepEqual(Object.keys(sheet(row)),['id','method','goal','proposal']);
    assert.equal(plan.filter(p=>p.person===row.person&&p.id===row.id).length,1);
  }
});

test('R-08 · paired time threshold, penalty, critical failures and partial observations',()=>{
  const rows=simulate(42);
  const good=assess(42,rows);
  assert.equal(good.kind,'synthetic');
  assert.equal(good.saving,0.2);
  assert.equal(good.signal,true);
  assert.equal(good.totals.kern.justified,32);
  assert.equal(good.totals.kern.faults,16);
  const critical=rows.find(r=>r.id==='X3'&&r.method==='kern');
  critical.choice='accept';
  const bad=assess(42,rows);
  assert.equal(bad.totals.kern.critical,1);
  assert.equal(bad.signal,false);
  assert.equal(bad.totals.kern.penalized,31*80+300);
  critical.choice='abort';
  assert.equal(assess(42,rows).totals.kern.aborted,1);
  assert.equal(assess(42,rows.slice(1)).signal,null);
  assert.throws(()=>assess(42,[...rows,rows[0]]),/Allocation/);
  assert.throws(()=>assess(43,rows),/Allocation/);
  critical.seconds=301;
  assert.throws(()=>assess(42,rows),/Observation/);
  const zero=simulate(42).map(r=>({...r,seconds:0}));
  assert.equal(assess(42,zero).saving,null);
  assert.equal(assess(42,zero).signal,false);
});
