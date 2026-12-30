import {test} from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse,run,slice,test as suite } from '../src/kern.mjs';
const program = parse(readFileSync(new URL('../examples/latency.kern.json',import.meta.url),'utf8'));

// Separate reference implementation of the task given to a model using AI.md.
function reference(durations,budget) {
  let total=0,count=0;
  for (const ms of durations) if (ms>=0) { count++; total+=ms; }
  const average=count?total/count:0;
  return {count,average,over:average>budget};
}
test('KI-Beispiel · drei eigene Tests und 1.024 unabhängig berechnete Fälle',()=>{
  assert.equal(suite(program).passed,3);
  const meanOnly=slice(program,'average');
  assert.deepEqual(meanOnly.in,{durations:'num[]'});
  for(let i=0;i<1024;i++){
    const durations=Array.from({length:i%19},(_,j)=>((i*37+j*97)%201)-65);
    const budget=(i%81)/2;
    const expected=reference(durations,budget);
    assert.deepEqual(run(program,{durations,budget}).out,expected);
    assert.equal(run(meanOnly,{durations}).out.average,expected.average);
  }
});
