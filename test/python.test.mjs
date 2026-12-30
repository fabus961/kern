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

test('K-16 · alle 30 Operationen, Trace, Zustandsfolgen und Budgets in Python',t=>{
  const jobs=[],expected=[];
  function append(program,inputs){
    const bytes=compile(program),vm=load(bytes);
    jobs.push({hex:Buffer.from(bytes).toString('hex'),inputs});
    for(const {input,options} of inputs){
      try{expected.push(vm.run(input,options))}
      catch(error){assert.equal(error.name,'KernError');expected.push({error:error.code,path:error.path})}
    }
  }
  for(const p of [...operations,...examples]){
    append(p,p.tests.map(c=>({input:c.in,options:{trace:true,state:c.state,mock:c.mock}})));
  }
  for(let seed=0;seed<128;seed++){
    const {p,inputs}=generate(seed);
    const vm=load(compile(p));
    let state;
    append(p,inputs.map(input=>{
      const options={state,trace:true};
      state=vm.run(input,options).state;
      return {input,options};
    }));
  }
  const compare=(defs,root='$z',variables={},input={})=>append(
    {kern:1,in:variables,let:defs,out:{value:root}},[{input,options:{trace:true}}]);
  compare({z:['if',true,'$later','$zero'],later:['round',-1.5],zero:['div',1,0]});
  compare({z:['div',3,0]});
  compare({z:['range',8193]});
  compare({z:['at','$list',1]},'$z',{list:'num[]'},{list:[]});
  compare({z:['concat','🚲'.repeat(16384),'x']});
  compare({z:['concat','\ud83d','\udeb2']});
  compare({z:['sum','$list']},'$z',{list:'num[]'},{list:[1e20,1,-1e20]});
  const loop={kern:1,in:{},let:{list:['range',8192]},out:{},fn:{
    twice:{params:[['v','num']],let:{a:['mul','$v',2]},return:'$a'}
  }};
  for(let n=0;n<7;n++){
    loop.let['n'+n]=['map','twice','$list'];
    loop.out['n'+n]='$n'+n;
  }
  append(loop,[{input:{},options:{}}]);
  const actual=python(t,`
import json,sys,math
from src.kern_vm import load,Fault
answers=[]
for job in json.load(sys.stdin):
    run=load(bytes.fromhex(job["hex"]))
    for case in job["inputs"]:
        try:
            answers.append(run(case["input"], **case["options"]))
        except Fault as e:
            answers.append({"error":e.code,"path":e.path})
print(json.dumps(answers,allow_nan=False))
`,jobs);
  if(!actual)return;
  assert.equal(actual.length,expected.length);
  for(const [i,result] of actual.entries()){
    const normalized=x=>JSON.parse(JSON.stringify(x));
    assert.deepEqual(normalized(result),normalized(expected[i]),'Lauf '+i);
  }
  t.diagnostic(expected.length+' Läufe');
});

test('K-16 · Instanzen geben veränderliche Listen frei ohne Folgeläufe zu beeinflussen',t=>{
  const blob=compile({kern:1,in:{x:'num'},state:{saved:{type:'num[]',init:[3],next:'$saved'}},
    let:{r:['round','$x']},out:{list:'$saved',y:'$r'}});
  const result=python(t,`
import json,sys,math
from src.kern_vm import load,Fault
run=load(bytes.fromhex(json.load(sys.stdin)))
a=run({"x":-0.1})
assert math.copysign(1,a["out"]["y"]) == -1
a["state"]["saved"][0]=9
assert run({"x":0})["out"]["list"] == [3]
for args,code,path in [(None,"SHAPE","/in"),({"x":True},"TYPE","/in/x"),({"x":0,"other":2},"FIELD","/in/other")]:
    try: run(args)
    except Fault as e: assert (e.code,e.path)==(code,path)
    else: raise AssertionError(code)
print("true")
`,Buffer.from(blob).toString('hex'));
  if(result!==undefined)assert.equal(result,true);
});

test('K-16 · Python führt fünf Originalabbilder von Kern 1.0 direkt aus',t=>{
  const {fixtures}=JSON.parse(readFileSync(new URL('./fixtures/kern-1.0.json',import.meta.url)));
  const jobs=Object.values(fixtures);
  const actual=python(t,`
import sys,json
from src.kern_vm import load
cases=json.load(sys.stdin)
print(json.dumps([load(bytes.fromhex(c["hex"]))(c["input"],**c["options"]) for c in cases]))
`,jobs.map(({hex,input,options})=>({hex,input,options})));
  if(actual)assert.deepEqual(actual,jobs.map(job=>job.result));
});
