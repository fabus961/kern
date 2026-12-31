import {isDeepStrictEqual as same} from 'node:util';
import {parse,run} from '../../src/kern.mjs';
import {observed} from '../isolation/compartment.mjs';
import {guestRuntime} from '../isolation/service.mjs';
import {modes} from './protocol.mjs';
import {baseline,manifest,score,verdict,report} from './s2.mjs';

const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const kernGuest=guestRuntime+`
const job=JSON.parse(payload);
const submittedGraph=job.base?patch(job.base,job.answer):job.answer;
const services=Object.create(null);
for(const name of Object.keys(submittedGraph.api??{})){
  Object.defineProperty(services,name,{enumerable:true,get:()=>JSON.parse(readFixture(name))});
}
const answer=run(submittedGraph,job.input,{state:job.state,mock:services});
JSON.stringify({out:answer.out,state:answer.state??{}});
`;

// Input to the isolated JS guest contains no raw mock, contract, references or future cases.
function jsGuest(source){
  return 'const solve=(\n'+source+'\n);\n'+`
    const {input,state}=JSON.parse(payload);
    const read=name=>JSON.parse(readFixture(name));
    JSON.stringify(solve(input,state,read));
  `;
}

function request(task,mode,raw){
  if(!modes(task).includes(mode))throw Error('MODE');
  const answer=parse(raw);
  if(mode==='js'){
    if(!object(answer)||typeof answer.source!=='string'||!object(answer.api)||
      Object.keys(answer).length!==2)throw Error('FORMAT');
    return {code:jsGuest(answer.source),declared:answer.api,data:{}};
  }
  const base=mode.endsWith('patch')?task.base.program:undefined;
  const program=base??answer;
  if(!object(program)||program.kern!==1||!object(program.in)||!object(program.let)||
    !object(program.out)||Object.hasOwn(program,'tests'))throw Error('FORMAT');
  return {code:kernGuest,declared:program.api??{},data:{answer,base}};
}

function projected(task,mock){
  return Object.fromEntries(Object.entries(task.api).map(([name,{path}])=>
    [name,path.reduce((v,key)=>v[key],mock[name])]));
}

async function observe(task,mode,raw){
  const {code,declared,data}=request(task,mode,raw);
  if(!same(declared,task.api))throw Error('DECLARATION');
  const steps=[];
  const types=Object.fromEntries(Object.entries(task.base.program.state??{}).map(([k,v])=>[k,v.type]));
  let state=task.initial;
  for(const {input,mock} of task.cases){
    const payload=JSON.stringify({...data,input,state});
    const bindings=mode==='js'?projected(task,mock):mock;
    const {result,reads}=await observed(code,payload,bindings);
    if(!object(result)||!object(result.out)||Object.keys(result).some(k=>!['out','state'].includes(k)))
      throw Error('RESULT');
    if(!object(result.state))throw Error('STATE');
    // Check state shape before handing it to the next guest. Otherwise a lost
    // field could make the next run invalid and mask the original regression.
    try{run({kern:1,in:types,let:{},out:{probe:0}},result.state)}
    catch{throw Error('STATE')}
    steps.push({out:result.out,state:result.state,reads});
    state=result.state;
  }
  return {declared,steps};
}

export async function inspect(study){
  const plan=manifest(study);
  for(const task of study.tasks){
    const js=JSON.stringify({api:task.api,source:task.base.js});
    const a=await observe(task,'js',js);
    const b=await observe(task,'kern',JSON.stringify(task.base.program));
    baseline(task,a,b);
  }
  return plan;
}

export async function judge(task,mode,raw){
  try{
    const observation=await observe(task,mode,raw);
    return score(task,observation);
  }catch(e){
    if(e.message==='STATE')return verdict('state');
    if(e.message==='DECLARATION')return verdict('declaration');
    if(e.message==='ACCESS')return verdict('access');
    if(['GUEST','FORMAT','RESULT','TIMEOUT','LIMIT'].includes(e.message)||
      e.name==='KernError'||e instanceof SyntaxError)return verdict('INVALID');
    // Infrastructure failures must not be attributed to the proposed program.
    throw e;
  }
}

// A response is keyed to the exact plan. An explicitly started request with
// no answer counts as a failure. A missing row is a plan error instead.
export async function evaluate(study,batch){
  const plan=await inspect(study);
  if(batch.digest!==plan.digest||batch.protocol!==plan.protocol||!Array.isArray(batch.attempts)||
    batch.attempts.length!==plan.rows.length)throw Error('Plan mismatch');
  const attempts=new Map(batch.attempts.map(row=>[row.id,row]));
  if(attempts.size!==plan.rows.length||plan.rows.some(r=>!attempts.has(r.id)))throw Error('Attempt mismatch');
  const tasks=new Map(study.tasks.map(t=>[t.id,t]));
  const results=[];
  for(const row of plan.rows){
    const {raw,started}=attempts.get(row.id);
    if(started!==true||(raw!==null&&typeof raw!=='string'))throw Error('Attempt not started');
    const start=performance.now();
    const outcome=raw===null?verdict('REQUEST'):await judge(tasks.get(row.task),row.mode,raw);
    results.push({...row,...outcome,input:null,output:null,modelMs:null,judgeMs:Math.round(performance.now()-start)});
  }
  const metrics={protocol:plan.protocol,digest:plan.digest,results};
  return {metrics,summary:report(study,metrics)};
}
