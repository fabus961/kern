import {workerData,parentPort} from 'node:worker_threads';
import {getQuickJS} from 'quickjs-emscripten';

const runtime=(await getQuickJS()).newRuntime();
runtime.setMemoryLimit(16*1024*1024);
runtime.setMaxStackSize(512*1024);
const deadline=performance.now()+800;
runtime.setInterruptHandler(()=>performance.now()>deadline);
const ctx=runtime.newContext();
function execute(){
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
parentPort.postMessage(reply);
