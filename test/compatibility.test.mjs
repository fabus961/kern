import test from 'node:test';
import assert from 'node:assert/strict';
import {compile, decompile, disassemble, load} from '../src/kern.mjs';

import {round,ledger} from '../tools/vectors.mjs';

test('K-02 · KERN 01 round, Register 0 → 1', () => {
  assert.deepEqual(disassemble(round).code, [{register:1,id:'r',opcode:10,op:'round',args:[0]}]);
  for (const [x,y] of [[-1.5,-1],[1.5,2]]) assert.deepEqual(load(round).run({x}).out,{y});
  assert.deepEqual(compile(decompile(round)), round);
});

function verifyLedger(bytes) {
  const asm=disassemble(bytes);
  assert.deepEqual(asm.functions[0].code,[{register:2,id:'r',opcode:1,op:'sub',args:[0,1]}]);
  assert.deepEqual(asm.code,[
    {register:2,id:'b',opcode:26,op:'call',function:'f',args:[0,1]},
    {register:3,id:'n',opcode:0,op:'add',args:[2,-1]}
  ]);
  const vm=load(bytes);
  const first=vm.run({}, {mock:{a:{data:[3,100]}}});
  assert.deepEqual(first,{out:{y:7},state:{s:8},steps:4});
  assert.deepEqual(vm.run({}, {state:first.state,mock:{a:{data:[5]}}}),
    {out:{y:3},state:{s:4},steps:4});
}
test('K-02 · Funktion, Zustand, API-Pfad und negative Konstantenadresse', () => {
  verifyLedger(ledger);
  assert.deepEqual(compile(decompile(ledger)),ledger);
  const swapped=ledger.slice();
  const sub=ledger.indexOf(0x72)+1, add=ledger.indexOf(0x6e)+1;
  [swapped[sub],swapped[add]]=[swapped[add],swapped[sub]];
  assert.throws(()=>verifyLedger(swapped),{code:'ERR_ASSERTION'});
});
test('K-02 · ungültige Version oder Adresse vor jedem Dienstaufruf ablehnen', async () => {
  let calls=0;
  const services={a:()=>{calls++;return {data:[3]}}};
  for(const [offset,value] of [[4,2],[ledger.length-1,4],[ledger.length-6,1]]) {
    const bad=ledger.slice();
    bad[offset]=value;
    await assert.rejects(async()=>load(bad).runAsync({}, {services}),{code:'BYTECODE'});
  }
  assert.equal(calls,0);
});
