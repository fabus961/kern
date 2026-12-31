import {Worker} from 'node:worker_threads';

let active=0;
export const activeWorkers=()=>active;
export async function isolated(code,data,options){
  return execute(code,data,options);
}

// Study-only interface. The standard runner never installs a mock reader.
export async function observed(code,data,bindings,options){
  if(!bindings||typeof bindings!=='object'||Array.isArray(bindings))throw Error('BINDINGS');
  const entries=Object.entries(bindings).map(([name,value])=>[name,JSON.stringify(value)]);
  if(entries.length>64||entries.some(([name,value])=>!value||!/^[a-zA-Z][a-zA-Z0-9_]{0,63}$/.test(name))||
    entries.reduce((sum,[,value])=>sum+value.length,0)>1200000)throw Error('LIMIT');
  return execute(code,data,options,entries);
}

async function execute(code,data,{signal,timeout=2000}={},entries){
  if(signal?.aborted)throw Error('ABORT');
  if(!Number.isInteger(timeout)||timeout<1||timeout>10000)throw Error('LIMIT');
  if(typeof code!=='string'||typeof data!=='string'||code.length>128000||data.length>1200000)throw Error('LIMIT');
  if(active>=16)throw Error('CAPACITY');
  const worker=new Worker(new URL('./worker.mjs',import.meta.url),{
    workerData:{code,data,entries},env:{},execArgv:[],
    resourceLimits:{maxOldGenerationSizeMb:48,maxYoungGenerationSizeMb:8,stackSizeMb:3}
  });
  active++;
  let timer,abort;
  try{
    const reply=await new Promise((resolve,reject)=>{
      abort=()=>reject(Error('ABORT'));
      signal?.addEventListener('abort',abort,{once:true});
      timer=setTimeout(()=>reject(Error('TIMEOUT')),timeout);
      worker.once('message',resolve);
      worker.once('error',()=>reject(Error('WORKER')));
      worker.once('exit',()=>reject(Error('EXIT')));
    });
    if(reply.error)throw Error(reply.error);
    const result=JSON.parse(reply.value);
    return entries?{result,reads:reply.reads}:result;
  }finally{
    clearTimeout(timer);
    signal?.removeEventListener('abort',abort);
    try{await worker.terminate()}finally{active--}
  }
}
