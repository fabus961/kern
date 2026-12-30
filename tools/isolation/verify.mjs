import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createTenant} from './service.mjs';
import {isolated,activeWorkers} from './compartment.mjs';

const read=kind=>readFileSync(new URL('../../examples/monitor.'+kind+'.json',import.meta.url),'utf8');
const program=read('kern'),input=read('input');
const a=createTenant(program,read('mock'));
const b=createTenant(program,'{"samples":{"data":{"values":[20]}}}');
const [one,two]=await Promise.all([a.run(input),b.run(input)]);
assert.deepEqual(one.state,{runs:1,alerts:1});
assert.deepEqual(two.state,{runs:1,alerts:0});
one.state.runs=100;
const missing=createTenant(program);
await assert.rejects(missing.run(input),/GUEST/);
await missing.close();
await assert.rejects(a.run('{"thresholdMs":0,"state":{}}'),/GUEST/);
await assert.rejects(a.run('x'.repeat(64001)),/LIMIT/);

const controller=new AbortController();
const pending=a.run(input,{signal:controller.signal});
await assert.rejects(a.run(input),/BUSY/);
controller.abort();
await assert.rejects(pending,/ABORT/);
assert.equal(activeWorkers(),0);
assert.deepEqual((await a.run(input)).state,{runs:2,alerts:2});
assert.deepEqual((await b.run(input)).state,{runs:2,alerts:0});

const permissions=await isolated('JSON.stringify([typeof process,typeof require,typeof fetch,typeof WebSocket,typeof std,typeof os])','');
assert.deepEqual(permissions,Array(6).fill('undefined'));
await assert.rejects(isolated('while(true){}','',{timeout:100}),/TIMEOUT/);
await assert.rejects(isolated('new ArrayBuffer(32*1024*1024); "true"',''),/GUEST/);
assert.equal(activeWorkers(),0);
console.log('OK · Mandantentrennung, Mocks, Abbruch, Speicher, Zeit und Hostrechte');

import {createPool} from './service.mjs';
for(const bad of [{concurrency:0},{maxTenants:-1},{timeoutMs:NaN},{maxRuns:1.5}]){
  assert.throws(()=>createPool(bad),{code:'CONFIG'});
}
const pool=createPool({maxTenants:2,concurrency:1,maxRuns:2});
const left=pool.createTenant(program,read('mock'));
const right=pool.createTenant(program,read('mock'));
assert.throws(()=>pool.createTenant(program),{code:'CAPACITY'});
const first=left.run(input);
await assert.rejects(right.run(input),{code:'CAPACITY'});
await assert.rejects(left.run(input),{code:'BUSY'});
assert.equal((await first).state.runs,1);
assert.equal((await left.run(input)).state.runs,2);
await assert.rejects(left.run(input),{code:'QUOTA'});
await left.close();
await assert.rejects(left.run(input),{code:'CLOSED'});
assert.equal(pool.stats().tenants,1);
const reused=pool.createTenant(program,read('mock'));
assert.equal((await reused.run(input)).state.runs,1);
const stopped=assert.rejects(right.run(input),{code:'ABORT'});
await Promise.all([pool.close(),pool.close(),stopped]);
assert.throws(()=>pool.createTenant(program),{code:'CLOSED'});
const {active,tenants,completed,aborted}=pool.stats();
assert.deepEqual({active,tenants,completed,aborted},{active:0,tenants:0,completed:3,aborted:1});
assert.ok(Object.isFrozen(pool.stats()));
assert.equal(activeWorkers(),0);
const short=createPool({timeoutMs:1});
await assert.rejects(short.createTenant(program,read('mock')).run(input),{code:'TIMEOUT'});
await short.close();
assert.equal(activeWorkers(),0);
await Promise.all([a.close(),b.close()]);
console.log('OK · Mandantenlimit, Lastgrenze, Kontingent, Zeitlimit und sauberes Ende');
