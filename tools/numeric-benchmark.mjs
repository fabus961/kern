import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {round,ledger} from './vectors.mjs';
import {load} from '../src/kern.mjs';

const jobs=[{hex:Buffer.from(round).toString('hex'),input:{x:-1.5}},
  {hex:Buffer.from(ledger).toString('hex'),input:{},options:{mock:{a:{data:[3]}}}}];
const invoke=input=>{
  const r=spawnSync('python3',['tools/numeric_vm.py'],{input,encoding:'utf8'});
  assert.equal(r.status,0,r.stderr);
  return JSON.parse(r.stdout);
};
const median=(f,n=1)=>Array.from({length:9},()=>{
  const start=performance.now();
  for(let i=0;i<n;i++)f();
  return (performance.now()-start)*1000/n;
}).sort((a,b)=>a-b)[4];
const payload=JSON.stringify(jobs),answer=invoke(payload);
const bytes=[round,ledger],vms=bytes.map(load);
const reference=jobs.map(({input,options},i)=>vms[i].run(input,options));
assert.deepEqual(answer,reference);
console.log({payload:Buffer.byteLength(payload),response:Buffer.byteLength(JSON.stringify(answer)),
  coldPairMs:median(()=>invoke(payload))/1000,jsonPairUs:median(()=>JSON.parse(JSON.stringify(jobs)),10000)});
const measured=invoke(JSON.stringify(jobs.map(j=>({...j,measure:true}))));
for(const [i,j] of jobs.entries()){
  assert.deepEqual(measured[i].result,reference[i]);
  console.log({nodeUs:median(()=>vms[i].run(j.input,j.options),10000),...measured[i]});
}
