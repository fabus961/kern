import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parse,test as verify,compile,load,run} from '../src/kern.mjs';
import {link} from '../src/modules.mjs';

const original=parse(readFileSync(new URL('../examples/batch.kern.json',import.meta.url),'utf8'));
const {fn,...source}=structuredClone(original);
source.let.parts[1]='blocks_partCount';
const modules={parts:{version:'1.0.0',fn}};
const spec={module:'parts',version:'1.0.0',as:'blocks'};

test('K-14 · dieselben Tests und derselbe Bytecode-Lauf mit geteilten Funktionen',()=>{
  const linked=link(source,modules,[spec]);
  assert.deepEqual(verify(linked),verify(original));
  assert.equal(verify(linked).passed,4);
  const vm=load(compile(linked));
  for(const t of original.tests)assert.deepEqual(vm.run(t.in).out,t.out);
  assert.equal(source.fn,undefined);
  linked.fn.blocks_partCount.let.count[0]='floor';
  assert.equal(fn.partCount.let.count[0],'ceil');
});
test('K-14 · interne Aufrufe, getrennte Aliase und Zyklen',()=>{
  const wrapper={params:[['n','num']],let:{a:['call','partCount','$n']},return:'$a'};
  const lib={parts:{...modules.parts,fn:{...fn,wrapper}}};
  const p={kern:1,in:{},let:{y:['call','b_wrapper',11]},out:{value:'$y'}};
  const linked=link(p,lib,[spec,{...spec,as:'b'}]);
  assert.equal(run(linked,{}).out.value,2);
  assert.equal(linked.fn.b_wrapper.let.a[1],'b_partCount');
  wrapper.let.a[1]='wrapper';
  assert.throws(()=>link(source,lib,[spec]),{code:'CYCLE'});
});
test('K-14 · Version, Namenskonflikt und zusätzliche Rechte werden abgewiesen',()=>{
  assert.throws(()=>link(source,modules,[{...spec,version:'1.0.1'}]),{code:'VERSION'});
  assert.throws(()=>link(source,modules,[spec,spec]),{code:'ALIAS'});
  assert.throws(()=>link(link(source,modules,[spec]),modules,[spec]),{code:'COLLISION'});
  assert.throws(()=>link(source,{parts:{...modules.parts,api:{}}},[spec]),{code:'MODULE'});
});
