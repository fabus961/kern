import test from 'node:test';
import assert from 'node:assert/strict';
import {capacity,scenarios,example} from '../tools/study/scenarios.mjs';

test('R-10 · repeats and variants are not new independent groups',()=>{
  const plan=capacity();
  assert.equal(plan.attempts,288);
  assert.equal(plan.maxResponseTokens,294912);
  assert.equal(plan.serialRequestHours,7.2);
  assert.equal(plan.groupsForFivePointsPerFamily,2952);
  assert.ok(plan.halfWidthPerFamily>1&&plan.halfWidthAll>0.78);
});
test('R-11 · maintenance costs, additional charges and no positive payback',()=>{
  const triples=data=>scenarios(data).map(s=>[s.changes,s.net,s.months]);
  assert.deepEqual(triples(example),[[12,0,null],[24,60,12],[48,180,4]]);
  assert.deepEqual(triples({...example,monthly:36})[1],[36,120,6]);
  const higher={...example,kern:{minutes:10,other:5}};
  assert.ok(scenarios(higher).every(r=>r.months===null&&r.net<0));
  assert.equal(scenarios({...example,setupOther:60})[1].months,13);
  for(const monthly of [-1,NaN,null,undefined,Number.MAX_VALUE]){
    assert.throws(()=>scenarios({...example,monthly}));
  }
});
