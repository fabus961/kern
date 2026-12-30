import test from 'node:test';
import assert from 'node:assert/strict';
import {generate,probe,oracle} from '../tools/graph-check.mjs';
import {check} from '../src/kern.mjs';

test('K-03 · 128 Graphen mit je drei aufeinanderfolgenden Läufen',()=>{
  const branches=new Set();
  for(let seed=0;seed<128;seed++){
    assert.deepEqual(probe(seed),undefined);
    const {p,inputs}=generate(seed);
    p.out.branch='$above';
    let state={prev:p.state.prev.init};
    for(const input of inputs){
      const result=oracle(p,input,state);
      branches.add(result.out.branch);
      state=result.state;
    }
  }
  assert.equal(branches.size,2);
});
test('K-03 · Defekt im zweiten Schritt bleibt im reduzierten Programm reproduzierbar',()=>{
  const faulty=(p,input,state)=>{
    const result=oracle(p,input,state);
    if(input.xs.length && Object.hasOwn(result.out,'value'))result.out.value++;
    return result;
  };
  const report=probe(42,{faulty});
  assert.deepEqual(probe(42,{faulty}),report);
  assert.equal(report.step,1);
  assert.equal(report.replay,'node tools/graph-check.mjs 42');
  const {graph,state,input,expected,actual}=report;
  check(graph);
  assert.deepEqual(Object.keys(graph.out),['value']);
  assert.ok(!graph.let.total);
  assert.deepEqual(oracle(graph,input,state),expected);
  assert.deepEqual(faulty(graph,input,state),actual);
  assert.throws(()=>probe(3,undefined,()=>({p:{}})),/Generator · seed 3/);
});
