import {Worker} from 'node:worker_threads';

let active=0;
export const activeWorkers=()=>active;
export async function isolated(code,data,{signal,timeout=2000}={}){
  if(signal?.aborted)throw Error('ABORT');
  if(!Number.isInteger(timeout)||timeout<1||timeout>10000)throw Error('LIMIT');
  if(typeof code!=='string'||typeof data!=='string'||code.length>128000||data.length>1200000)throw Error('LIMIT');
  if(active>=16)throw Error('CAPACITY');
  const worker=new Worker(new URL('./worker.mjs',import.meta.url),{
    workerData:{code,data},env:{},execArgv:[],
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
    return JSON.parse(reply.value);
  }finally{
    clearTimeout(timer);
    signal?.removeEventListener('abort',abort);
    try{await worker.terminate()}finally{active--}
  }
}
