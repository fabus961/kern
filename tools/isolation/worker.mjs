import {workerData,parentPort} from 'node:worker_threads';
import {getQuickJS} from 'quickjs-emscripten';

const runtime=(await getQuickJS()).newRuntime();
runtime.setMemoryLimit(16*1024*1024);
runtime.setMaxStackSize(512*1024);
const deadline=performance.now()+800;
runtime.setInterruptHandler(()=>performance.now()>deadline);
const ctx=runtime.newContext();
// The guest receives only JSON for the named fixture. Keep the trace and denial
// flag in the worker, outside guest memory, even if the guest catches an error.
const reads=[];
let denied=false;
function installReader(entries){
  const values=new Map(entries);
  const reader=ctx.newFunction('readFixture',key=>{
    if(!key||ctx.typeof(key)!=='string'||reads.length>=entries.length){
      denied=true;
      return ctx.undefined;
    }
    const name=ctx.getString(key);
    if(!values.has(name)||reads.includes(name)){
      denied=true;
      return ctx.undefined;
    }
    reads.push(name);
    return ctx.newString(values.get(name));
  });
  ctx.setProp(ctx.global,'readFixture',reader);
  reader.dispose();
}

function execute(){
  if(workerData.entries)installReader(workerData.entries);
  const data=ctx.newString(workerData.data);
  ctx.setProp(ctx.global,'payload',data);
  data.dispose();
  const result=ctx.evalCode(workerData.code);
  if(result.error){
    result.error.dispose();
    return {error:'GUEST'};
  }
  try{
    if(ctx.typeof(result.value)!=='string')return {error:'RESULT'};
    const value=ctx.getString(result.value);
    return value.length<=256000?{value}:{error:'LIMIT'};
  }finally{result.value.dispose()}
}
let reply;
try{reply=execute()}finally{ctx.dispose();runtime.dispose()}
if(workerData.entries){
  if(denied)reply={error:'ACCESS'};
  else reply.reads=reads;
}
parentPort.postMessage(reply);
