// R-09. Local rehearsal with fixed responses. No generator, user data or network.
import {pathToFileURL} from 'node:url';
import {slice} from '../../src/kern.mjs';
import {hash} from './protocol.mjs';
import {inspect,judge} from './s2-runner.mjs';
import {rehearsal} from './s2-fixtures.mjs';

const version='R09-1',arms='ABCDEF',encode=JSON.stringify;
const limits={attempts:12,lookups:1,reloads:1,inputBytes:4096,outputBytes:4096};
const bytes=s=>Buffer.byteLength(s,'utf8');
const parts=s=>s.replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase().match(/[a-z]+/g)??[];

// Use fresh names and prompts for the public rehearsal. No P1 or S1 scores change.
function exercises(){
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

const formats={
  A:'Return JSON with api and source for one (input,state,read) function returning {out,state}.',
  B:'Return a JSON object with was and set. Replace one complete JavaScript declaration line.',
  C:'Return the full Kern 1 JSON graph without tests.',
  patch:'Return a Kern 1 JSON array of replacements with id, was and set.'
};
function prepare(t,arm){
  const js=arm==='A'||arm==='B',search=arm==='B'||arm==='F';
  const start=performance.now();
  const selection=search?lookup(t.goal,t.base,js):null;
  const searchMs=search?performance.now()-start:0;
  const context=selection?.text??(js?t.base.js:encode(arm==='E'?slice(t.base.program,t.target):t.base.program));
  const text=[formats[arm]??formats.patch,t.goal,encode({inputs:t.inputs,initial:t.initial,api:t.api}),context].join('\n');
  return {text,searchMs,lookups:Number(search),reloads:Number(search&&!selection.hit),
    found:search?selection.hit===t.base.program.out[t.target].slice(1):null,inputBytes:bytes(text)};
}

export function replaceLine(source,{was,set}){
  const lines=source.split('\n');
  if(typeof was!=='string'||typeof set!=='string'||!was.trim()||/[\r\n]/.test(set)||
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
  const digest=hash([version,limits,formats,study,study.tasks.map(t=>[...arms].map(arm=>response(t,arm)))]);
  const rows=study.tasks.flatMap(t=>[...arms].map(arm=>{
    const id=hash([digest,t.id,arm]).slice(0,20);
    const prompt=prepare(t,arm);
    return {id,task:t.id,arm,prompt};
  }));
  return {version,digest,limits:{...limits},rows};
}

export async function rehearse({resume,stopAfter=Infinity,interruptAt,maxInput=limits.inputBytes,maxOutput=limits.outputBytes}={}){
  const study=exercises();
  const {digest,rows}=plan();
  if(rows.length>limits.attempts)throw Error('Attempt budget');
  if(!Number.isInteger(maxInput)||maxInput<1||maxInput>limits.inputBytes)throw Error('Input budget');
  if(!Number.isInteger(maxOutput)||maxOutput<1||maxOutput>limits.outputBytes)throw Error('Output budget');
  if(resume&&(resume.kind!=='synthetic'||resume.digest!==digest||resume.version!==version||
    !Array.isArray(resume.results)||hash(resume.results)!==resume.checkpoint))throw Error('Wrong plan');
  const results=structuredClone(resume?.results??[]);
  for(const [i,row] of results.entries()){
    if(row.id!==rows[i]?.id||row.arm!==rows[i].arm||row.task!==rows[i].task||
       row.promptDigest!==hash(rows[i].prompt.text)||row.started!==true)throw Error('Unexpected attempt');
    if(row.success===undefined)Object.assign(row,{success:false,error:'REQUEST',outputBytes:null});
  }
  for(const {prompt} of rows){
    if(prompt.lookups>limits.lookups||prompt.reloads>limits.reloads||prompt.inputBytes>maxInput)throw Error('Input budget');
  }
  await inspect(study);
  for(const {id,task,arm,prompt} of rows.slice(results.length)){
    if(results.length===stopAfter)break;
    const t=study.tasks.find(item=>item.id===task);
    const {text,...cost}=prompt;
    const row={id,task,arm,...cost,promptDigest:hash(text),started:true,tokens:null};
    results.push(row);
    if(results.length===interruptAt)break;
    const raw=response(t,arm);
    row.outputBytes=bytes(raw);
    if(row.outputBytes>maxOutput)throw Error('Output budget');
    const js=arm==='A'||arm==='B';
    const mode=js?'js':arm==='C'?'kern':'full-patch';
    const answer=arm==='B'?encode({source:replaceLine(t.base.js,JSON.parse(raw)),api:t.api}):raw;
    const result=await judge(t,mode,answer);
    Object.assign(row,result);
  }
  const complete=results.length===rows.length&&results.every(r=>typeof r.success==='boolean');
  return {kind:'synthetic',version,digest,complete,modelRequests:0,results,checkpoint:hash(results),
    passed:complete&&results.every(r=>r.success===true&&r.error===null)};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  if(process.argv[2]==='prompts')console.log(encode(plan()));
  else{
    const partial=await rehearse({stopAfter:5});
    const result=await rehearse({resume:partial});
    console.log(encode(result));
    if(!result.passed)process.exitCode=1;
  }
}
