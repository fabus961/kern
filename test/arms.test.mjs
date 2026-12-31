import test from 'node:test';
import assert from 'node:assert/strict';
import {plan,lookup,replaceLine} from '../tools/study/arms.mjs';

test('R-09 · all six prompts per task, equal search budget and no reference values',()=>{
  const {rows,digest}=plan();
  assert.equal(digest,plan().digest);
  assert.equal(new Set(rows.map(r=>r.id)).size,12);
  for(const task of ['counter','sensor']){
    const group=rows.filter(r=>r.task===task);
    assert.deepEqual(group.map(r=>r.arm),[...'ABCDEF']);
    const [,b,,,e,f]=group.map(r=>r.prompt);
    assert.equal(b.lookups,1);
    assert.equal(f.lookups,1);
    assert.equal(b.found,true);
    assert.equal(f.found,true);
    assert.equal(e.text,f.text);
    for(const {prompt} of group){
      assert.equal(prompt.inputBytes,Buffer.byteLength(prompt.text));
      assert.doesNotMatch(prompt.text,/HIDDEN_|"cases"|"mock"|"target"|"thresholdAlert":\["ge"|x >= 3/);
    }
  }
});
test('R-09 · ambiguous lookup falls back and ambiguous or stale diffs are rejected',()=>{
  const base={js:'const month = 1;\nconst year = 2;',program:{let:{month:1,year:2},out:{}}};
  assert.deepEqual(lookup('month year',base,true),{hit:null,text:base.js});
  assert.deepEqual(lookup('unknown',base,false),{hit:null,text:JSON.stringify(base.program)});
  const edit={was:'const month = 1;',set:'const month = 3;'};
  assert.equal(replaceLine(base.js,edit),'const month = 3;\nconst year = 2;');
  for(const bad of ['none',base.js+'\n'+edit.was])assert.throws(()=>replaceLine(bad,edit),/Stale/);
});

import {exercises,prepare,grade} from '../tools/study/arms.mjs';
test('R-09 · seeded paired order, context accounting, missed selection and full reload',()=>{
  const manifest=plan();
  assert.deepEqual(manifest.primary,{candidate:'F',baseline:'B'});
  for(const task of exercises().tasks){
    const rows=manifest.rows.filter(r=>r.task===task.id);
    assert.deepEqual(rows.map(r=>r.position).sort(),[0,1,2,3,4,5]);
    for(const {prompt:p} of rows){
      assert.equal(p.inputBytes,p.instructionBytes+p.contextBytes);
      assert.equal(p.reloadBytes,0);
    }
    const hidden=structuredClone(task);
    hidden.cases[0].mock.hidden='HIDDEN_ANSWER';
    hidden.cases[0].out[task.target]='HIDDEN_OUTPUT';
    for(const {arm,prompt} of rows)assert.equal(prepare(hidden,arm).text,prompt.text);
    for(const arm of ['B','F']){
      const missing=prepare({...task,goal:'Unrelated'},arm);
      assert.equal(missing.reloads,1);
      assert.equal(missing.reloadBytes,missing.fullBytes);
      assert.equal(missing.contextBytes,missing.fullBytes);
      assert.equal(missing.inputBytes,missing.instructionBytes+missing.fullBytes);
      assert.equal(missing.found,false);
    }
  }
  const [counter]=exercises().tasks;
  counter.goal='Preserve prior only';
  const wrong=prepare(counter,'B');
  assert.equal(wrong.found,false);
  assert.equal(wrong.reloads,0);
  assert.ok(!wrong.text.includes('thresholdAlert'));
});
test('R-09 · malformed or stale responses never turn into a repair attempt',async()=>{
  const [task]=exercises().tasks;
  for(const raw of ['{','[]','null',JSON.stringify({was:'const stale = 2;',set:'const stale = 3;'})])
    assert.equal((await grade(task,'B',raw)).error,'INVALID');
  const was='const x = 1;';
  for(const set of ['const y = 2;','const x = 1; read();','const x = 1;\n','const x = 1;\u2028'])
    assert.throws(()=>replaceLine(was,{was,set}));
  assert.throws(()=>replaceLine(was,{was,set:was,extra:1}));
  assert.equal((await grade(task,'B',null)).error,'REQUEST');
  await assert.rejects(grade(task,'Z',null),/Arm/);
});
