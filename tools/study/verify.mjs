import assert from 'node:assert/strict';
import {tasks,design} from './tasks.mjs';
import {collect,score} from './judge.mjs';
import {run} from '../../src/kern.mjs';

assert.equal(design().length,24);
for(const t of tasks.filter(t=>t.base)){
  const initial=await collect(t,'js',t.base.js);
  assert.deepEqual(initial,t.cases.map(c=>run(t.base.program,c.input).out));
  assert.equal(score(t,initial).success,false);
  const old=t.base.program.let.rule;
  const patch=[{id:'rule',was:old,set:[{ge:'gt',max:'min',len:'sum',sum:'len'}[old[0]],...old.slice(1)]}];
  const fixed=await collect(t,'slice-patch',JSON.stringify(patch));
  assert.equal(score(t,fixed).success,true);
  delete fixed[0].keep;
  assert.equal(score(t,fixed).regression,true);
}
assert.equal(score(tasks[0],await collect(tasks[0],'js','x=>({answer:x>17})')).success,false);
assert.equal(score(tasks[0],await collect(tasks[0],'kern','{"kern":1,"in":{"x":"num"},"let":{"a":["ge","$x",17]},"out":{"answer":"$a"}}')).success,true);
console.log('OK · paired programs and negative controls');

import {synthetic} from './synthetic.mjs';
const rehearsal=await synthetic();
console.log('OK · S1 · '+rehearsal.results.length+' synthetic attempts · no model requests');
