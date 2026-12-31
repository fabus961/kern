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

import {spawnSync} from 'node:child_process';
import {moduleDigest,linkBundle} from 'kern-graph/modules';
const bundleText=readFileSync(new URL('../examples/batch.bundle.json',import.meta.url),'utf8');

test('K-14 · gebundene Inhalte, vollständige Tests und CLI',()=>{
  const bundle=parse(bundleText);
  assert.deepEqual(bundle.modules.parts,parse(readFileSync(new URL('../examples/batch.module.json',import.meta.url),'utf8')));
  assert.equal(moduleDigest(bundle.modules.parts),bundle.imports[0].sha256);
  const linked=linkBundle(bundleText);
  assert.deepEqual(verify(linked),verify(original));
  const invoke=s=>spawnSync(process.execPath,['cli.mjs','link','-'],{cwd:new URL('../',import.meta.url),input:s,encoding:'utf8'});
  const valid=invoke(bundleText);
  assert.equal(valid.status,0,valid.stderr);
  assert.deepEqual(parse(valid.stdout),linked);
  bundle.modules.parts.fn.partCount.let.ratio[2]=9;
  const invalid=invoke(JSON.stringify(bundle));
  assert.equal(invalid.status,1);
  assert.equal(invalid.stdout,'');
  assert.equal(parse(invalid.stderr).error.code,'INTEGRITY');
});

test('K-14 · Fehlerfälle liefern keine teilweise verknüpfte Fassung',()=>{
  assert.throws(()=>link(null,{},[]),{code:'MODULE',path:'/program'});
  for(const [code,mutate] of [
    ['VERSION',b=>b.format=2],['INTEGRITY',b=>delete b.imports[0].sha256],
    ['MODULE',b=>b.modules.parts=null],['UNUSED',b=>b.modules.extra={}],
    ['MODULE',b=>b.program=null],['MODULE',b=>b.imports[0].url='unzulässig'],
    ['NO_TESTS',b=>delete b.program.tests],['TEST',b=>b.program.tests[0].out.total=5],
    ['ID',b=>b.imports[0].as='x'.repeat(64)]
  ]){
    const bundle=parse(bundleText);
    mutate(bundle);
    assert.throws(()=>linkBundle(JSON.stringify(bundle)),{code});
  }
  assert.throws(()=>linkBundle('{"format":1,"format":2}'),{code:'DUPLICATE'});
});
