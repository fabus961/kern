// R-07-2. The expected traces are independent of all three implementations.
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual as same} from 'node:util';
import {implementation,step} from './alternatives.mjs';

const upload=[
  [-1,'reject',0,'reject',0],[0,'reject',0,'reject',0],[50,'direct',1,'direct',1],
  [50.25,'chunked',6,'direct',1],[60,'chunked',6,'direct',1],
  [60.25,'chunked',7,'chunked',7],[120,'chunked',12,'chunked',12]
].map(([sizeMB,mode,partCount,next,n])=>({
  input:{sizeMB},reads:[],state:{},before:{mode,partCount},after:{mode:next,partCount:n}
}));
const monitor=[
  [[180,240,300],240,true,true,8,3],[[150,250],200,false,true,9,3],
  [[],0,false,false,10,3],[[180],180,false,false,11,3],[[200,200.5],200.25,true,true,12,4]
].map(([values,averageMs,alert,show,runs,alerts])=>({
  input:{thresholdMs:200},values,reads:[{name:'samples',input:{thresholdMs:200}}],state:{runs,alerts},
  before:{sampleCount:values.length,averageMs,alert},after:{sampleCount:values.length,averageMs,alert:show}
}));
const workflows={upload:{initial:{},cases:upload},monitor:{initial:{runs:7,alerts:2},cases:monitor}};
const budgetMs=5000;
function check(actual,expected,phase){
  if(!same(actual,expected))throw Error('R07 '+phase+' mismatch');
}

// The host only holds synthetic state. Restoring a snapshot also restores the rule revision.
export async function compare(name,method,build=implementation){
  if(!Object.hasOwn(workflows,name))throw Error('Workflow');
  const {initial,cases}=workflows[name],start=performance.now();
  let active={revision:'before',state:structuredClone(initial)};
  const snapshot=structuredClone(active);
  const trace=[],times={};
  async function replay(phase){
    const t=performance.now();
    const solve=build(name,method,undefined,active.revision);
    const ready=performance.now();
    for(const c of cases){
      const prior=structuredClone(active.state);
      const aborted=await step(solve,c.input,active.state,c.values,{abort:true});
      check(aborted,{committed:false,reads:c.reads,state:prior},phase+' abort');
      check(active.state,prior,phase+' saved state');
      const committed=await step(solve,c.input,active.state,c.values);
      check(committed,{committed:true,reads:c.reads,state:c.state,out:c[active.revision]},phase);
      trace.push({phase,input:c.input,aborted,committed});
      active.state=committed.state;
      if(performance.now()-start>budgetMs)throw Error('R07 time budget');
    }
    times[phase]={prepareMs:ready-t,replayMs:performance.now()-ready};
  }
  await replay('before');
  active={revision:'after',state:structuredClone(initial)};
  await replay('after');
  active=structuredClone(snapshot);
  await replay('restored');
  const differences=cases.filter(c=>!same(c.before,c.after)).length;
  return {name,method,cases:cases.length,differences,restored:true,trace,times};
}

export async function matrix(){
  const rows=[];
  for(const name of Object.keys(workflows))for(const method of ['config','js','kern'])
    rows.push(await compare(name,method));
  return {protocol:'R07-2',kind:'synthetic',node:process.version,budgetMs,modelRequests:0,
    humanSetupMinutes:null,recommendation:'test-existing-settings-first',rows};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const report=await matrix();
  if(!process.argv.includes('--trace'))for(const row of report.rows)delete row.trace;
  console.log(JSON.stringify(report,null,2));
}
