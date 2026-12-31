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
