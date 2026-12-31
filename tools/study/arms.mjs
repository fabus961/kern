// R-09. Local rehearsal with fixed responses. No generator, user data or network.
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual as same} from 'node:util';
import {verdict,validVerdict} from './s2.mjs';
import {slice,parse} from '../../src/kern.mjs';
import {hash} from './protocol.mjs';
import {inspect,judge} from './s2-runner.mjs';
import {rehearsal} from './s2-fixtures.mjs';

const version='R09-2',arms='ABCDEF',encode=JSON.stringify;
const limits={attempts:12,lookups:1,reloads:1,inputBytes:4096,outputBytes:4096};
const bytes=s=>Buffer.byteLength(s,'utf8');
const parts=s=>s.replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase().match(/[a-z]+/g)??[];

// Use fresh names and prompts for the public rehearsal. No P1 or S1 scores change.
export function exercises(){
  const study=rehearsal();
  const [counter,sensor]=study.tasks;
  counter.goal='Raise the threshold alert at three or above. Preserve the prior sum and both counters.';
  counter.base.js=[
    '({x},{sum,count})=>{',
    'const thresholdAlert = x > 3;',
    'const prior = sum;',
    'return {out:{ok:thresholdAlert,prior},state:{sum:sum+x,count:count+1}};',
    '}'
  ].join('\n');
  sensor.goal='Include the offset in the adjusted reading. Preserve the original value.';
  sensor.base.js=[
    '(i,s,read)=>{',
    'const original = read("reading");',
    'const offset = read("offset");',
    'const adjustedReading = original;',
    'return {out:{value:adjustedReading,original},state:{}};',
    '}'
  ].join('\n');
  sensor.sliceApproved=true;
  for(const [t,old,name] of [[counter,'ok','thresholdAlert'],[sensor,'n','adjustedReading']]){
    const p=t.base.program;
    p.let[name]=p.let[old];
    delete p.let[old];
    p.out[t.target]='$'+name;
  }
  return study;
}

// Deliberately narrow search for the line-oriented exercise format.
// Reject ambiguity, and charge a full reload rather than revealing the target.
function select(goal,names){
  const words=new Set(parts(goal));
  const scores=names.map(name=>({name,n:parts(name).filter(w=>words.has(w)).length})).sort((a,b)=>b.n-a.n);
  return scores[0]?.n>0&&scores[0].n!==scores[1]?.n?scores[0].name:null;
}
export function lookup(goal,base,js){
  if(js){
    const lines=base.js.split('\n').filter(line=>/^const \w+ = /.test(line));
    const variables=new Map(lines.map(line=>[line.split(' ')[1],line]));
    const hit=select(goal,[...variables.keys()]);
    if(hit){
      const used=new Set([hit,...[...variables.keys()].filter(name=>parts(goal).includes(name))]);
      for(const name of used){
        for(const word of variables.get(name).match(/\w+/g)){
          if(variables.has(word))used.add(word);
        }
      }
      return {hit,text:lines.filter(line=>used.has(line.split(' ')[1])).join('\n')};
    }
  }else{
    const p=base.program;
    const hit=select(goal,Object.keys(p.let));
    const outputs=hit?Object.keys(p.out).filter(k=>p.out[k]==='$'+hit):[];
    if(outputs.length===1)return {hit,text:encode(slice(p,outputs[0]))};
  }
  return {hit:null,text:js?base.js:encode(base.program)};
}

// Authored separately for this technical control. Never passed to lookup().
const relevance={counter:['thresholdAlert'],sensor:['adjustedReading']};
const formats={
  A:'Return JSON with api and source for one (input,state,read) function returning {out,state}.',
  B:'Return a JSON object with was and set. Replace one complete JavaScript declaration line.',
  C:'Return the full Kern 1 JSON graph without tests.',
  patch:'Return a Kern 1 JSON array of replacements with id, was and set.'
};
export function prepare(t,arm){
  if(![...arms].includes(arm))throw Error('Arm');
  const js=arm==='A'||arm==='B',search=arm==='B'||arm==='F';
  const start=performance.now();
  const selection=search?lookup(t.goal,t.base,js):null;
  const searchMs=search?performance.now()-start:0;
  const context=selection?.text??(js?t.base.js:encode(arm==='E'?slice(t.base.program,t.target):t.base.program));
  const contract=encode({inputs:t.inputs,initial:t.initial,api:t.api});
  const instructions=[formats[arm]??formats.patch,'Use JSON only. Keep other outputs, state transitions and access order unchanged.',
    t.goal,contract].join('\n')+'\n';
  const text=instructions+context;
  const fullBytes=bytes(js?t.base.js:encode(t.base.program));
  const reloads=Number(search&&!selection.hit);
  const hits=search?relevance[t.id].filter(name=>name===selection.hit).length:null;
  return {text,searchMs,lookups:Number(search),reloads,hits,required:search?relevance[t.id].length:null,
    found:search?hits===relevance[t.id].length:null,fullBytes,contextBytes:bytes(context),
    reloadBytes:reloads*fullBytes,instructionBytes:bytes(instructions),inputBytes:bytes(text)};
}

export function replaceLine(source,diff){
  if(!diff||Object.keys(diff).sort().join()!=='set,was')throw Error('Diff fields');
  const {was,set}=diff;
  const lines=source.split('\n');
  if(typeof was!=='string'||typeof set!=='string'||
    !/^const \w+ = [^;]+;$/.test(was)||!/^const \w+ = [^;]+;$/.test(set)||
    was.split(' ')[1]!==set.split(' ')[1]||/[\r\n\u2028\u2029]/.test(was+set)||
    lines.filter(line=>line===was).length!==1)throw Error('Stale or ambiguous line');
  lines[lines.indexOf(was)]=set;
  return lines.join('\n');
}

// Answers are constructed separately from the search. They never enter a prompt.
function response(t,arm){
  const first=t.id==='counter';
  if(arm==='A'||arm==='B'){
    const diff=first?{was:'const thresholdAlert = x > 3;',set:'const thresholdAlert = x >= 3;'}:
      {was:'const adjustedReading = original;',set:'const adjustedReading = original + offset;'};
    return encode(arm==='B'?diff:{source:replaceLine(t.base.js,diff),api:t.api});
  }
  const program=structuredClone(t.base.program);
  const id=first?'thresholdAlert':'adjustedReading',was=program.let[id];
  const set=first?['ge','$x',3]:['add','$reading','$offset'];
  program.let[id]=set;
  return encode(arm==='C'?program:[{id,was,set}]);
}

export function plan(){
  const study=exercises();
  let seed=study.seed;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const tasks=study.tasks.flatMap(t=>{
    const order=[...arms];
    for(let i=order.length-1;i>0;i--){
      const j=Math.floor(random()*(i+1));
      [order[i],order[j]]=[order[j],order[i]];
    }
    return [...arms].map(arm=>({task:t.id,family:t.family,group:t.group,arm,
      position:order.indexOf(arm),prompt:prepare(t,arm)}));
  });
  const primary={candidate:'F',baseline:'B'};
  const stable=tasks.map(({prompt:{searchMs,...prompt},...row})=>({...row,prompt}));
  const digest=hash([version,limits,primary,study,stable,study.tasks.map(t=>[...arms].map(a=>response(t,a)))]);
  const rows=tasks.map(r=>({...r,id:hash([digest,r.task,r.arm]).slice(0,20)}));
  return {version,digest,limits:{...limits},seed:study.seed,primary,rows};
}
function ordered(plan){
  return [...plan.rows].sort((a,b)=>a.group.localeCompare(b.group)||a.position-b.position);
}

export async function grade(task,arm,raw){
  if(![...arms].includes(arm))throw Error('Arm');
  if(raw===null)return verdict('REQUEST');
  if(typeof raw!=='string'||bytes(raw)>limits.outputBytes)return verdict('INVALID');
  let answer=raw;
  if(arm==='B'){
    try{answer=encode({source:replaceLine(task.base.js,parse(raw)),api:task.api})}
    catch{return verdict('INVALID')}
  }
  return judge(task,arm==='A'||arm==='B'?'js':arm==='C'?'kern':'full-patch',answer);
}

function startedRow({id,task,arm,family,group,position,prompt}){
  const {text,...cost}=prompt;
  return {id,task,arm,family,group,position,...cost,promptDigest:hash(text),started:true,tokens:null};
}
function validateResults(rows,results,allowPending){
  if(!Array.isArray(results)||results.length>rows.length)throw Error('Unexpected attempt');
  for(const [i,row] of results.entries()){
    const expected=startedRow(rows[i]);
    if(!Number.isFinite(row.searchMs)||row.searchMs<0||(!expected.lookups&&row.searchMs!==0))throw Error('Search time');
    expected.searchMs=row.searchMs;
    if(row.success===undefined){
      if(!allowPending||i!==results.length-1||!same(row,expected))throw Error('Incomplete attempt');
      continue;
    }
    if(row.error==='REQUEST')Object.assign(expected,verdict('REQUEST'),{outputBytes:null,judgeMs:null});
    else{
      if(!Number.isFinite(row.judgeMs)||row.judgeMs<0)throw Error('Judge time');
      const task=exercises().tasks.find(t=>t.id===expected.task);
      const outputBytes=bytes(response(task,expected.arm));
      if(!validVerdict(row))throw Error('Invalid verdict');
      const {judgeMs,success,error,reasons,regression}=row;
      Object.assign(expected,{outputBytes,judgeMs,success,error,reasons,regression});
    }
    if(!same(row,expected))throw Error('Unexpected attempt');
  }
}

function metrics(rows){
  const count=fn=>rows.filter(fn).length;
  const sum=k=>rows.some(r=>r[k]===null)?null:rows.reduce((total,row)=>total+row[k],0);
  const successful=count(r=>r.success),invalid=count(r=>r.error==='INVALID'),lost=count(r=>r.error==='REQUEST');
  const hits=sum('hits'),required=sum('required');
  const errors=Object.fromEntries(['target','output','state','access','declaration'].map(k=>[k,count(r=>r.reasons.includes(k))]));
  return {attempts:rows.length,successful,invalid,lost,errors,
    runnable:rows.length-invalid-lost,regressions:count(r=>r.regression===true),
    potentialHarms:count(r=>r.regression!==false),lookups:sum('lookups'),hits,required,
    misses:count(r=>r.found===false),reloads:sum('reloads'),reloadBytes:sum('reloadBytes'),
    contextBytes:sum('contextBytes'),fullBytes:sum('fullBytes'),instructionBytes:sum('instructionBytes'),
    inputBytes:sum('inputBytes'),outputBytes:sum('outputBytes'),searchMs:sum('searchMs'),judgeMs:sum('judgeMs'),
    tokensPerSuccess:null,modelMs:null,operatorMs:null,cost:null};
}

// Rebuild planned rows before aggregation. Never expose source, mock, answers or prompts.
export function summarize(batch){
  const manifest=plan();
  if(batch?.version!==version||batch.kind!=='synthetic'||batch.digest!==manifest.digest||
    batch.modelRequests!==0||batch.complete!==true||!Array.isArray(batch.results)||
    batch.results.length!==manifest.rows.length||hash(batch.results)!==batch.checkpoint)
    throw Error('Incomplete plan');
  validateResults(ordered(manifest),batch.results,false);
  const byArm={};
  for(const arm of arms){
    const rows=batch.results.filter(r=>r.arm===arm);
    const byFamily=Object.fromEntries([...new Set(rows.map(r=>r.family))]
      .map(f=>[f,metrics(rows.filter(r=>r.family===f))]));
    byArm[arm]={...metrics(rows),byFamily};
  }
  const pairs=[...new Set(batch.results.map(r=>r.task))].map(task=>{
    const row=arm=>batch.results.find(r=>r.task===task&&r.arm===arm);
    return {task,group:row('B').group,B:row('B').success,F:row('F').success};
  });
  return {kind:'synthetic',version,digest:manifest.digest,primary:manifest.primary,pairs,byArm,
    modelRequests:0,independentReplication:false,tokenSaving:null};
}

export function snapshot(results,manifest=plan()){
  const complete=results.length===manifest.rows.length&&results.every(r=>typeof r.success==='boolean');
  return {kind:'synthetic',version,digest:manifest.digest,complete,modelRequests:0,results,checkpoint:hash(results),
    passed:complete&&results.every(r=>r.success===true&&r.error===null)};
}

export async function rehearse({resume,onEvent=()=>{},stopAfter=Infinity,interruptAt,maxInput=limits.inputBytes,maxOutput=limits.outputBytes}={}){
  const study=exercises();
  const manifest=plan(),{digest}=manifest,rows=ordered(manifest);
  if(rows.length>limits.attempts)throw Error('Attempt budget');
  if(!Number.isInteger(maxInput)||maxInput<1||maxInput>limits.inputBytes)throw Error('Input budget');
  if(!Number.isInteger(maxOutput)||maxOutput<1||maxOutput>limits.outputBytes)throw Error('Output budget');
  if(resume&&(resume.kind!=='synthetic'||resume.digest!==digest||resume.version!==version||
    !Array.isArray(resume.results)||hash(resume.results)!==resume.checkpoint))throw Error('Wrong plan');
  const results=structuredClone(resume?.results??[]);
  validateResults(rows,results,true);
  for(const row of results)if(row.success===undefined){
    Object.assign(row,verdict('REQUEST'),{outputBytes:null,judgeMs:null});
    onEvent('finish',structuredClone(row));
  }
  for(const {prompt} of rows){
    if(prompt.lookups>limits.lookups||prompt.reloads>limits.reloads||prompt.inputBytes>maxInput)throw Error('Input budget');
  }
  if(results.length===rows.length)return snapshot(results,manifest);
  await inspect(study);
  for(const item of rows.slice(results.length)){
    const {task,arm}=item;
    if(results.length===stopAfter)break;
    const t=study.tasks.find(item=>item.id===task);
    const row=startedRow(item);
    onEvent('start',structuredClone(row));
    results.push(row);
    if(results.length===interruptAt)break;
    const raw=response(t,arm);
    row.outputBytes=bytes(raw);
    if(row.outputBytes>maxOutput)throw Error('Output budget');
    const start=performance.now();
    const result=await grade(t,arm,raw);
    Object.assign(row,result,{judgeMs:performance.now()-start});
    onEvent('finish',structuredClone(row));
  }
  return snapshot(results,manifest);
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  if(process.argv[2]==='prompts')console.log(encode(plan()));
  else{
    const partial=await rehearse({stopAfter:5});
    const result=await rehearse({resume:partial});
    console.log(encode(process.argv[2]==='report'?summarize(result):result));
    if(!result.passed)process.exitCode=1;
  }
}
