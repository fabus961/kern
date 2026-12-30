import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {createHash} from 'node:crypto';
import {catalog,check,slice} from '../../src/kern.mjs';
import {isolated} from '../isolation/compartment.mjs';
import {guestRuntime} from '../isolation/service.mjs';

export const protocol='S1';
export const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const key=x=>typeof x==='string'&&/^[a-zA-Z][a-zA-Z0-9_-]{0,62}$/.test(x);
export const modes=t=>t.base?['js','kern','full-patch',...(t.sliceApproved?['slice-patch']:[])]:['js','kern'];
const params={temperature:0,num_predict:1024,num_ctx:8192};

export function validate(study){
  assert.equal(study.protocol,protocol);
  assert.ok(['synthetic','independent'].includes(study.kind));
  assert.ok(key(study.reviewer)&&key(study.author));
  if(study.kind==='independent')assert.notEqual(study.author,study.reviewer);
  assert.ok(Number.isInteger(study.seed)&&study.seed>=0&&study.seed<2**31);
  assert.ok(Number.isInteger(study.repeats)&&study.repeats>=1&&study.repeats<=20);
  assert.ok(typeof study.model==='string'&&study.model.length>0&&/^[a-f0-9]{64}$/.test(study.digest));
  assert.ok(Array.isArray(study.tasks)&&study.tasks.length>0);
  const ids=new Set(),families=new Map();
  for(const t of study.tasks){
    assert.ok(key(t.id)&&!ids.has(t.id)&&key(t.group)&&key(t.family));
    ids.add(t.id);
    if(families.has(t.group))assert.equal(families.get(t.group),t.family);
    families.set(t.group,t.family);
    assert.ok(typeof t.goal==='string'&&t.goal.trim()&&object(t.inputs)&&object(t.initial));
    assert.ok(Array.isArray(t.cases)&&t.cases.length>1&&t.cases.length<=128);
    if(t.base){
      assert.ok(typeof t.base.js==='string'&&object(t.base.program)&&!Object.hasOwn(t.base.program,'tests'));
      assert.deepEqual(t.base.program.in,t.inputs);
      const shape=check(t.base.program);
      assert.ok(key(t.target)&&Object.hasOwn(shape.outputs,t.target));
      if(t.sliceApproved)assert.ok(slice(t.base.program,t.target));
    }else assert.ok(!t.sliceApproved);
    for(const c of t.cases){
      assert.ok(object(c.input)&&object(c.mock)&&object(c.out)&&object(c.next));
      assert.deepEqual(Object.keys(c.input).sort(),Object.keys(t.inputs).sort());
      if(t.base)assert.deepEqual(Object.keys(c.out).sort(),Object.keys(t.base.program.out).sort());
    }
  }
}

function prompt(t,mode){
  const js=mode==='js',edit=mode.endsWith('patch');
  const contract=js?'Return one JavaScript function expression (input,state,mock)=>({out:{...},state:{...}}). Use {} for absent state.':
    'Kern 1 flat JSON. Example {"kern":1,"in":{"x":"num"},"let":{"a":["add","$x",1]},"out":{"y":"$a"}}. Use named nodes, no nested operations. State fields have type, init and next. API fields have type and path. Local functions in fn have params as [name,type] pairs, let and return. Operations: '+JSON.stringify(catalog().ops)+
      (edit?' Return a nonempty JSON array of replacements [{"id":"a","was":["add","$x",1],"set":["add","$x",2]}]. Optional fn names a local function.':' Return a complete Kern JSON program.');
  const visible=t.base?(js?t.base.js:JSON.stringify(mode==='slice-patch'?slice(t.base.program,t.target):t.base.program)):'';
  return [contract,'No markdown, tests or prose.',t.goal,'Inputs '+JSON.stringify(t.inputs),
    'Initial state '+JSON.stringify(t.initial),visible?'Preserve every other output. Starting code '+visible:''].filter(Boolean).join('\n');
}

export function design(study){
  validate(study);
  let seed=study.seed;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const rows=[];
  for(let repeat=0;repeat<study.repeats;repeat++){
    for(const task of study.tasks){
      const group=modes(task);
      for(let i=group.length-1;i>0;i--){
        const j=Math.floor(random()*(i+1));
        [group[i],group[j]]=[group[j],group[i]];
      }
      for(const mode of group){
        const id=hash([protocol,study.seed,rows.length]).slice(0,20);
        const request={model:study.model,stream:false,think:false,
          options:{...params,seed:study.seed+repeat},messages:[{role:'user',content:prompt(task,mode)}]};
        rows.push({id,task:task.id,mode,repeat,request});
      }
    }
  }
  return rows;
}

// Only the supplied inputs, mock replies and starting state cross the VM boundary.
export async function collectSequence(task,mode,raw){
  const sequence=task.cases.map(({input,mock})=>({input,mock}));
  const payload={sequence,initial:task.initial};
  if(mode==='js'){
    const code='const solve=(\n'+raw+'\n);'+`
      const {initial,sequence}=JSON.parse(payload);
      let state=initial;
      JSON.stringify(sequence.map(({input,mock})=>{
        const result=solve(input,state,mock);
        state=result.state;
        return JSON.parse(JSON.stringify(result));
      }));`;
    return isolated(code,JSON.stringify(payload));
  }
  const code=guestRuntime+`
    const {initial,sequence,raw,base}=JSON.parse(payload);
    const proposal=parse(raw);
    const program=base?patch(base,proposal):proposal;
    let state=initial;
    JSON.stringify(sequence.map(({input,mock})=>{
      const result=run(program,input,{state,mock});
      state=result.state??{};
      return {out:result.out,state};
    }));`;
  return isolated(code,JSON.stringify({...payload,raw,base:mode.endsWith('patch')?task.base.program:undefined}));
}

// Neither language nor variant nor the returned source is available to this function.
export function blindScore({cases,target},actual){
  if(!Array.isArray(actual)||actual.length!==cases.length)throw Error('RESULT');
  let success=true,regression=false;
  for(const [i,{out,next}] of cases.entries()){
    if(!isDeepStrictEqual(actual[i],{out,state:next}))success=false;
    for(const name of Object.keys(out)){
      if(target&&name!==target&&!isDeepStrictEqual(actual[i]?.out?.[name],out[name]))regression=true;
    }
  }
  return {success,regression:target?regression:null,error:success?null:'WRONG'};
}

export async function controls(study){
  validate(study);
  for(const t of study.tasks){
    if(!t.base)continue;
    const a=await collectSequence(t,'js',t.base.js);
    const b=await collectSequence(t,'kern',JSON.stringify(t.base.program));
    assert.ok(isDeepStrictEqual(a,b),'Baseline disagreement '+t.id);
    const check=blindScore(t,a);
    assert.ok(!check.success&&!check.regression,'Ineffective or conflicting reference '+t.id);
  }
}
