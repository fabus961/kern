import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {load,compile} from '../src/kern.mjs';
import {round,ledger} from '../tools/vectors.mjs';

test('K-16 · unabhängiger Python-Leser für dieselben numerischen Vektoren und Fehler',t=>{
  const jobs=[],expected=[];
  function compare(bytes,input={},options={}){
    jobs.push({hex:Buffer.from(bytes).toString('hex'),input,options});
    try{expected.push(load(bytes).run(input,options))}
    catch(error){assert.equal(error.name,'KernError');expected.push({error:error.code})}
  }
  for(const x of [-1.5,-0.5,-0.1,0,0.49999999999999994,0.5,1.5,Number.MAX_SAFE_INTEGER,'x'])compare(round,{x});
  compare(round);
  compare(ledger,{},{mock:{a:{data:[3,100]}}});
  compare(ledger,{},{state:{s:8},mock:{a:{data:[5]}}});
  compare(ledger);
  compare(ledger,{},{mock:{a:{data:[]}}});
  for(const [offset,value] of [[4,2],[ledger.length-1,4],[ledger.length-6,1]]){
    const bad=ledger.slice();bad[offset]=value;compare(bad);
  }
  for(let n=0;n<round.length;n++)compare(round.slice(0,n));
  for(const op of ['add','sub','mul','div','mod','min','max','abs','floor','ceil','round']){
    const unary=['abs','floor','ceil','round'].includes(op);
    const bytes=compile({kern:1,in:{x:'num'},let:{r:unary?[op,'$x']:[op,3,'$x']},out:{y:'$r'}});
    for(const x of [-1.5,0,Number.MAX_VALUE])compare(bytes,{x});
  }
  const child=spawnSync('python3',['tools/numeric_vm.py'],{cwd:new URL('../',import.meta.url),input:JSON.stringify(jobs),encoding:'utf8'});
  if(child.error?.code==='ENOENT')return t.skip('Python 3 fehlt');
  assert.equal(child.status,0,child.stderr);
  // Comparison after JSON transport intentionally normalizes negative zero.
  const actual=JSON.parse(JSON.stringify(JSON.parse(child.stdout)));
  assert.equal(actual.length,expected.length);
  for(const [i,result] of actual.entries())assert.deepEqual(result,JSON.parse(JSON.stringify(expected[i])),JSON.stringify(jobs[i]));
  t.diagnostic(jobs.length+' cases');
});
