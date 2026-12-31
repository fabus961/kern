import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {run,compile,load,patch,previewPatch} from '../src/kern.mjs';

const read=file=>JSON.parse(readFileSync(new URL('../examples/'+file,import.meta.url)));
const original=read('upload.kern.json');
const change=set=>[{id:'chunked',was:['gt','$sizeMB',50],set}];

// Expectations live outside the candidate. A replacement program cannot choose its judge.
const cases=[
  [-1,'reject',0],[0,'reject',0],[0.25,'direct',1],[49.75,'direct',1],[50,'direct',1],
  [50.00000000000001,'chunked',6],[50.25,'chunked',6],[50.5,'chunked',6],[51,'chunked',6],
  [60,'chunked',6],[60.25,'chunked',7],[120,'chunked',12]
];
function verify(program){
  const vm=load(compile(program));
  for(const [sizeMB,mode,partCount] of cases){
    const expected={mode,partCount};
    assert.deepEqual(run(program,{sizeMB}).out,expected,'source '+sizeMB);
    assert.deepEqual(vm.run({sizeMB}).out,expected,'bytecode '+sizeMB);
  }
}

test('R-05 · reject a moved boundary, equality and an unintended change to the part count',()=>{
  const snapshot=structuredClone(original);
  for(const [edit,first,affected] of [
    [change(['ge','$sizeMB',50]),50,['mode','partCount']],
    [change(['gt','$sizeMB',50.5]),50.25,['mode','partCount']],
    [[{id:'pieces',was:['ceil','$ratio'],set:['floor','$ratio']}],50.25,['partCount']]
  ]){
    const preview=previewPatch(original,edit);
    assert.deepEqual(preview.outputs,affected);
    assert.ok(preview.tests.failed>0,JSON.stringify(edit));
    const index=original.tests.findIndex(t=>t.in.sizeMB===first);
    assert.ok(index>=0);
    assert.throws(()=>patch(original,edit),{code:'TEST',path:'/tests/'+index});
    assert.deepEqual(original,snapshot);
  }
});
test('R-05 · source, bytecode and equivalent edit preserve both outputs without candidate tests',()=>{
  verify(original);
  const same=read('upload.patch.json');
  assert.deepEqual(previewPatch(original,same).tests,{passed:6,failed:0});
  verify(patch(original,same));
  const stripped={...original,tests:[]};
  const proposed=patch(stripped,change(['gt','$sizeMB',50.5]));
  assert.throws(()=>verify(proposed),{code:'ERR_ASSERTION'});
  assert.throws(()=>patch(original,[{...same[0],tests:[]}]),{code:'FIELD'});
});
