import test from 'node:test';
import assert from 'node:assert/strict';
import {simulate} from '../tools/study/precision.mjs';

test('R-13 · sparse paired samples have no usable cost interval',()=>{
  const sparse=simulate('sparse',3);
  assert.equal(sparse.costUndefined,3);
  assert.equal(sparse.meanCostWidth,null);
  assert.equal(sparse.jointPass,0);
  const small=simulate('small',3);
  assert.deepEqual(simulate('small',3),small);
  assert.equal(small.costUndefined,1);
  assert.ok(small.meanCostWidth>0.5&&small.meanCostWidth<0.6);
  assert.equal(small.jointPass,0);
});

test('R-13 · identical success draws, changing costs and joint lower bounds',()=>{
  const equal=simulate('sameQuality',3),nullEffect=simulate('noSaving',3);
  assert.equal(equal.groups,2952);
  assert.equal(equal.qualityPass,nullEffect.qualityPass);
  assert.equal(nullEffect.expectedSaving,0);
  assert.equal(nullEffect.costPass,0);
  assert.equal(equal.costPass,3);
  assert.equal(equal.qualityPass,1);
  assert.equal(equal.jointPass,1);
  assert.ok(equal.meanCostWidth>0.02&&equal.meanCostWidth<0.04);
  const gain=simulate('higherQuality',3);
  assert.equal(gain.jointPass,3);
  assert.ok(Math.abs(gain.expectedSaving-(1-0.7*0.75/0.78))<1e-12);
});

test('R-13 · fixed examples and bounded trial counts only',()=>{
  for(const name of ['custom','constructor','__proto__'])assert.throws(()=>simulate(name));
  for(const trials of [0,1.5,NaN,1001])assert.throws(()=>simulate('sparse',trials));
});
