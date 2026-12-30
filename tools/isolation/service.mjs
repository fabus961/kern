import {readFileSync} from 'node:fs';
import {isolated} from './compartment.mjs';
import {performance} from 'node:perf_hooks';

// Use only the source interpreter. No host adapter or bytecode loader is invoked.
const source=readFileSync(new URL('../../src/kern.mjs',import.meta.url),'utf8')
  .replace(/^import .*codec\.mjs';$/m,'').replace(/^export /gm,'');
export const guestRuntime=source+`
function structuredClone(value){return JSON.parse(JSON.stringify(value))}
`;
const interpreter=guestRuntime+`
const job=JSON.parse(payload);
JSON.stringify(run(parse(job.source),parse(job.input),{mock:parse(job.mock),state:job.state}));
`;

function failure(code){
  return Object.assign(new Error(code),{code});
}
function bounded(text,max){
  if(typeof text!=='string'||text.length>max)throw failure('LIMIT');
}
function positive(value,max){
  if(!Number.isSafeInteger(value)||value<1||value>max)throw failure('CONFIG');
  return value;
}

export function createPool({maxTenants=16,concurrency=2,timeoutMs=2000,maxRuns=10000}={}){
  positive(maxTenants,256);positive(concurrency,16);
  positive(timeoutMs,10000);positive(maxRuns,1000000);
  const handles=new Set();
  let active=0,stopping=false,shutdown;
  const counters={completed:0,rejected:0,failed:0,aborted:0,elapsedMs:0};
  const reject=code=>{counters.rejected++;throw failure(code)};

  function createTenant(source,mock='{}'){
    if(stopping)reject('CLOSED');
    if(handles.size>=maxTenants)reject('CAPACITY');
    bounded(source,300000);bounded(mock,64000);
    let state,closed=false,runs=0,current=null;
    const handle=Object.freeze({
      async run(input,{signal}={}){
        if(closed||stopping)reject('CLOSED');
        if(current)reject('BUSY');
        if(active>=concurrency)reject('CAPACITY');
        if(runs>=maxRuns)reject('QUOTA');
        if(signal!==undefined&&!(signal instanceof AbortSignal))reject('CONFIG');
        if(signal?.aborted)reject('ABORT');
        bounded(input,64000);
        const controller=new AbortController();
        const abort=()=>controller.abort();
        signal?.addEventListener('abort',abort,{once:true});
        const start=performance.now();
        let done;
        current={abort,finished:new Promise(resolve=>{done=resolve})};
        active++;runs++;
        try{
          const data=JSON.stringify({source,mock,input,state});
          const result=await isolated(interpreter,data,{signal:controller.signal,timeout:timeoutMs});
          if(closed||controller.signal.aborted)throw failure('ABORT');
          if(performance.now()-start>timeoutMs)throw failure('TIMEOUT');
          // Do not commit a state that cannot fit the next request.
          if(JSON.stringify(result.state??{}).length>128000)throw failure('LIMIT');
          state=structuredClone(result.state);
          counters.completed++;
          return result;
        }catch(error){
          const code=['ABORT','LIMIT','TIMEOUT','CAPACITY','WORKER','EXIT','GUEST','RESULT'].includes(error.message)?error.message:'WORKER';
          if(code==='ABORT')counters.aborted++;else counters.failed++;
          throw failure(code);
        }finally{
          counters.elapsedMs+=Math.round(performance.now()-start);
          signal?.removeEventListener('abort',abort);
          active--;current=null;done();
        }
      },
      async close(){
        closed=true;
        const pending=current;
        if(pending){pending.abort();await pending.finished}
        handles.delete(handle);
        state=source=mock=undefined;
      }
    });
    handles.add(handle);
    return handle;
  }
  return Object.freeze({
    createTenant,
    stats:()=>Object.freeze({...counters,tenants:handles.size,active,stopping}),
    close(){
      stopping=true;
      return shutdown??=Promise.all([...handles].map(t=>t.close())).then(()=>{});
    }
  });
}

const defaults=createPool();
export const createTenant=defaults.createTenant;
