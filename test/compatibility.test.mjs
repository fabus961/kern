import test from 'node:test';
import assert from 'node:assert/strict';
import {compile, decompile, disassemble, load} from '../src/kern.mjs';

// Transcribed from BYTECODE.md. Never manufacture loader fixtures with the encoder.
const hex = s => Uint8Array.from(Buffer.from(s.replace(/\s/g, ''), 'hex'));
const round = hex('4b45524e01 c7 c0 c1c2817800 c0 c0 c0 c1c381720a00 c1c2817901');
const ledger = hex(`
  4b45524e01 c7 c101 c0
  c1 c4 8173 00 0a 03
  c1 c3 8161 00 c2 8464617461 00
  c1 c4 8166 c2 c2817000 c2817100 c1 c48172010001 02
  c2 c5 8162 1a 00 00 01 c4 816e 00 02 f400
  c1 c2 8179 02`);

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
