import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {compile,load,parse} from '../src/kern.mjs';
import {encodeImage,decodeImage} from '../src/codec.mjs';
import {round,ledger} from '../tools/vectors.mjs';
import {generate} from '../tools/graph-check.mjs';

const read=name=>parse(readFileSync(new URL('../examples/'+name+'.json',import.meta.url),'utf8'));
const examples=['sync','batch','upload','latency','monitor'].map(name=>read(name+'.kern'));
const operations=Object.values(read('operations'));
function python(t,script,input){
  const child=spawnSync('python3',['-B','-c',script],{
    cwd:new URL('../',import.meta.url),encoding:'utf8',input:JSON.stringify(input),
    timeout:30000,maxBuffer:16000000
  });
  if(child.error?.code==='ENOENT'){t.skip('Python 3 fehlt');return}
  assert.equal(child.status,0,child.stderr);
  return JSON.parse(child.stdout);
}

test('K-16 · unabhängige Struktur- und Typprüfung aller Programme in Python',t=>{
  const cases=[];
  function append(blob){
    let valid=true;
    try{load(blob)}catch(e){assert.equal(e.code,'BYTECODE');valid=false}
    cases.push({hex:Buffer.from(blob).toString('hex'),valid});
  }
  for(const p of [...examples,...operations])append(compile(p));
  for(let i=0;i<128;i++)append(compile(generate(i).p));
  const large={kern:1,in:{},let:{},out:{text:'Ü'.repeat(32768),value:'\ud800',neg:-0,flag:true,scalar:0}};
  append(compile(large));
  for(const blob of [round,ledger]){
    append(blob);
    for(let i=0;i<blob.length;i++){
      append(blob.slice(0,i));
      const altered=blob.slice();altered[i]^=1;append(altered);
    }
    append(Uint8Array.from([...blob,0]));
  }
  const base=decodeImage(compile(examples[1]));
  for(const change of [
    p=>p[0].push(99),p=>p[5][0][2]=77,p=>p[5][0][1]=100,p=>p[6].push(p[6][0]),
    p=>p[4][0][2][0][2]=1,p=>p[1][0][1]=1,p=>p[5].push(['x',0,3,-999])
  ]){
    const copy=structuredClone(base);change(copy);append(encodeImage(copy));
  }
  const actual=python(t,`
import json,sys
from src.kern_vm import validate,Fault
def check(text):
    try:
        validate(bytes.fromhex(text))
        return True
    except Fault as e:
        assert e.code == "BYTECODE"
        return False
print(json.dumps([check(s) for s in json.load(sys.stdin)]))
`,cases.map(c=>c.hex));
  if(!actual)return;
  assert.equal(actual.length,cases.length);
  for(const [i,c] of cases.entries())assert.equal(actual[i],c.valid,'Abbild '+i+' '+c.hex.slice(0,120));
  t.diagnostic(cases.length+' Abbilder');
});
