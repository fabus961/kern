// One trusted host, one session, one line per request. No listener or file API.
import {writeSync} from 'node:fs';
import {once} from 'node:events';
import {parse} from '../../src/kern.mjs';
import {createPool} from './service.mjs';

const pool=createPool({maxTenants:1,concurrency:1});
let tenant,stopping=false,frames=0;
function limit(value,max){
  if(value===undefined)return max;
  if(!/^[1-9][0-9]*$/.test(value)||Number(value)>max){
    writeSync(1,'{"error":"CONFIG"}\n');
    process.exit(1);
  }
  return Number(value);
}
// Only the trusted launcher can lower limits. No credentials in the environment.
const idle=limit(process.env.KERN_IDLE_MS,60000);
const lifetime=limit(process.env.KERN_SESSION_MS,900000);
const maxFrames=limit(process.env.KERN_MAX_FRAMES,10001);
let deadline;
const expiry=setTimeout(expire,lifetime);
function arm(){
  clearTimeout(deadline);
  deadline=setTimeout(expire,idle);
}
function expire(){
  process.exitCode=2;
  stop();
}

async function* records(stream){
  const buffer=Buffer.alloc(1000000);
  let length=0;
  const decoder=new TextDecoder('utf-8',{fatal:true});
  for await(const chunk of stream){
    let start=0;
    while(start<chunk.length){
      const end=chunk.indexOf(10,start);
      const slice=chunk.subarray(start,end===-1?chunk.length:end);
      const limit=tenant?256000:1000000;
      if(length+slice.length>limit)throw Error('LIMIT');
      length+=slice.copy(buffer,length);
      if(end===-1)break;
      yield decoder.decode(buffer.subarray(0,length));
      length=0;start=end+1;
    }
  }
  if(length)throw Error('INCOMPLETE');
}

async function reply(row){
  if(!process.stdout.write(JSON.stringify(row)+'\n'))await once(process.stdout,'drain');
}
function shape(request,keys){
  if(!request||typeof request!=='object'||Array.isArray(request)||
    Object.keys(request).some(k=>!keys.includes(k)))throw Error('REQUEST');
}

async function handle(line){
  const job=parse(line);
  if(!tenant){
    shape(job,['source','mock']);
    tenant=pool.createTenant(job.source,job.mock);
    return {ready:true};
  }
  shape(job,['input']);
  return {result:await tenant.run(job.input)};
}

function stop(){
  if(stopping)return;
  stopping=true;
  clearTimeout(deadline);
  clearTimeout(expiry);
  process.stdin.destroy();
  void pool.close();
  // Do not wait forever for a pipe whose reader has stopped consuming data.
  setTimeout(()=>process.exit(process.exitCode??0),1000).unref();
}
process.stdout.on('error',()=>{process.exitCode=1;stop()});
process.once('SIGTERM',stop);
process.once('SIGINT',stop);
try{
  arm();
  for await(const line of records(process.stdin)){
    if(stopping)break;
    if(++frames>maxFrames){
      process.exitCode=2;
      await reply({error:'QUOTA'});
      break;
    }
    let row;
    try{row=await handle(line)}
    catch(e){
      const code=['TIMEOUT','ABORT','QUOTA','LIMIT','GUEST','CAPACITY','WORKER'].includes(e.code)?e.code:'REQUEST';
      row={error:code};
    }
    if(stopping)break;
    await reply(row);
    if(!stopping)arm();
  }
}catch{
  if(!stopping){process.exitCode=1;await reply({error:'FRAME'})}
}finally{
  clearTimeout(deadline);
  clearTimeout(expiry);
  await pool.close();
}
