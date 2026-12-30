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
await assert.rejects(createTenant(program).run(input),/GUEST/);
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
