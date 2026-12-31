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

test('R-08 · deadline, denominators, order, false rejection, justified decisions and paired differences',()=>{
  const rows=simulate(1931);
  const a=rows.find(r=>r.method==='kern'&&r.id==='X1');
  const b=rows.find(r=>r.method==='kern'&&r.id==='X3');
  const c=rows.find(r=>r.method==='kern'&&r.id==='X4');
  a.choice='reject';b.choice='accept';c.seconds=300;
  const result=assess(1931,rows.reverse());
  assert.equal(result.totals.rates.kern.falseAcceptance,1/16);
  assert.equal(result.totals.rates.kern.falseRejection,1/16);
  assert.equal(result.totals.difference.dropout,1/32);
  assert.equal(result.totals.kern.justified,29);
  assert.equal(result.critical[0].person,b.person);
  assert.equal(result.people[a.person-1].difference.falseRejection,0.5);
  assert.equal(result.byBlock[0].kern.decisions,16);
  assert.equal(result.byOrder[a.order].current.decisions,8);
  assert.equal(result.byTask.find(t=>t.id==='X3').kern.critical,1);
  assert.equal(result.fieldApproved,false);
  a.position=4;
  assert.throws(()=>assess(1931,rows),/Allocation/);
});
test('R-08 · no timing benefit for unsupported decisions, critical stops outweigh net gains',()=>{
  const rows=simulate(1);
  for(const row of rows.filter(r=>r.method==='kern'))row.justified=false;
  const unsupported=assess(1,rows);
  assert.equal(unsupported.totals.kern.right,32);
  assert.equal(unsupported.totals.kern.justified,0);
  assert.equal(unsupported.totals.kern.actual,32*80);
  assert.equal(unsupported.totals.kern.penalized,32*300);
  assert.equal(unsupported.signal,false);
  for(const row of rows.filter(r=>r.method==='current'&&r.id==='Y4'))row.choice='accept';
  assert.equal(assess(1,rows).signal,true);
  rows.find(r=>r.method==='kern'&&r.id==='Y1').choice='accept';
  assert.equal(assess(1,rows).signal,false);
});

import {preview,renderReview} from '../tools/study/review-page.mjs';
import {fromSessions,protocol} from '../tools/study/reviews.mjs';
test('R-08 · visible outcomes match across methods and hidden decisions never ship',()=>{
  const html=renderReview();
  assert.ok(html.includes("connect-src 'none'"));
  assert.match(html,/script-src 'sha256-[a-zA-Z0-9+/]{43}='/);
  assert.doesNotMatch(html,/localStorage|fetch\(|sendBeacon|acceptedFaults|critical|"boundary"|"counter"/);
  for(const id of ['practice','X1','X2','X3','X4','Y1','Y2','Y3','Y4']){
    const js=preview({id,method:'current'}),kern=preview({id,method:'kern'});
    assert.deepEqual(js.probes,kern.probes);
    assert.equal(js.tests,2);
    assert.equal(kern.tests,2);
  }
  assert.equal(preview({id:'X3',method:'kern'}).probes[1].increment,true);
  assert.equal(preview({id:'X4',method:'current'}).probes[1].increment,false);
});
test('R-08 · session import binds order, methods and reasons without echoing extra data',()=>{
  const seed=1931;
  const sessions=Array.from({length:8},(_,i)=>{
    const rows=simulate(seed).filter(r=>r.person===i+1);
    return {protocol,kind:'synthetic',person:i+1,seed,
      blocks:[0,4].map(n=>({method:rows[n].method,experience:'new',seconds:22})),
      answers:rows.map(({id,seconds,choice,helped})=>({id,seconds,choice,helped,
        reason:choice==='accept'?'match':['X2','Y4'].includes(id)?'split':'count',other:'HIDDEN_EXAMPLE'}))};
  });
  const result=fromSessions(seed,sessions);
  assert.equal(result.totals.kern.justified,32);
  assert.equal(result.saving,0.2);
  assert.equal(result.training.length,16);
  assert.ok(!JSON.stringify(result).includes('HIDDEN'));
  assert.equal(fromSessions(seed,sessions.slice(1)).missing,8);
  assert.throws(()=>fromSessions(seed,[...sessions,sessions[0]]),/Session/);
  const a=sessions[0];
  a.answers.reverse();
  assert.throws(()=>fromSessions(seed,[a]),/Decision/);
  a.answers.reverse();
  a.blocks.reverse();
  assert.throws(()=>fromSessions(seed,[a]),/Training/);
  a.blocks.pop();
  assert.throws(()=>fromSessions(seed,[a]),/Incomplete/);
});
