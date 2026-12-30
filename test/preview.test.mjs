import test from 'node:test';
import assert from 'node:assert/strict';
import {previewPatch,patch,slice} from '../src/kern.mjs';

const p={kern:1,in:{},fn:{
  wrap:{params:[['n','num']],let:{a:['call','inc','$n']},return:'$a'},
  inc:{params:[['n','num']],let:{x:['add','$n',1]},return:'$x'}
},state:{count:{type:'num',init:0,next:'$b'}},
let:{a:['call','inc',1],b:['call','wrap',2]},out:{first:'$a',second:'$b',constant:0}};
const edit={fn:'inc',id:'x',was:['add','$n',1],set:['add','$n',2]};

test('K-12 · indirekter Aufrufer, weitere Ausgabe und Folgezustand außerhalb des Ausschnitts',()=>{
  assert.equal(slice(p,'first').let.b,undefined);
  assert.deepEqual(previewPatch(p,[edit]),{outputs:['first','second'],functions:['inc','wrap'],next:['count'],
    tests:{passed:0,failed:0},warning:'NO_TESTS'});
  const withTest={...p,tests:[{in:{},out:{first:2,second:3,constant:0},next:{count:3}}]};
  assert.deepEqual(previewPatch(withTest,[edit]).tests,{passed:0,failed:1});
  assert.throws(()=>patch(withTest,[edit]),{code:'TEST'});
});
test('K-12 · zweiter Konflikt verhindert Übernahme und Vorschau',()=>{
  const before=structuredClone(p);
  for(const f of [previewPatch,patch])assert.throws(()=>f(p,[edit,{id:'b',was:[],set:['round',1]}]),{code:'STALE',path:'/1/was'});
  assert.deepEqual(p,before);
  assert.deepEqual(previewPatch(p,[{id:'a',was:p.let.a,set:['call','wrap',1]}]).functions,['inc','wrap']);
});
