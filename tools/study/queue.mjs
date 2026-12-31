// A single-machine journal for the two public exercises. Never calls a model.
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {linkSync,mkdirSync,readFileSync,readdirSync,unlinkSync,writeFileSync} from 'node:fs';
import {arch,platform,cpus} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual as same} from 'node:util';
import {hash} from './protocol.mjs';
import {plan,rehearse,snapshot,summarize} from './arms.mjs';

const root=new URL('../../',import.meta.url);
const source=path=>readFileSync(new URL(path,root),'utf8').replaceAll('\r\n','\n');
const files=['tools/study/arms.mjs','tools/study/queue.mjs','tools/study/protocol.mjs',
  'tools/study/s2.mjs','tools/study/s2-runner.mjs','tools/study/s2-fixtures.mjs',
  'tools/isolation/package-lock.json','tools/isolation/compartment.mjs','tools/isolation/worker.mjs',
  'tools/isolation/service.mjs','src/kern.mjs','src/codec.mjs'];

export function environment(){
  const {version,digest,limits,seed,primary,rows}=plan();
  const commit=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
  const quickjs=JSON.parse(source('tools/isolation/package-lock.json')).packages['node_modules/quickjs-emscripten'].version;
  if(JSON.parse(source('tools/isolation/node_modules/quickjs-emscripten/package.json')).version!==quickjs)
    throw Error('QuickJS version differs from lockfile');
  return {version,digest,kind:'synthetic',commit,sourceDigest:hash(files.map(source)),seed,primary,
    model:null,modelDigest:null,parameters:null,tokenizer:null,modelRequests:0,
    node:process.version,platform:platform(),arch:arch(),cpu:cpus()[0]?.model??null,quickjs,
    limits:{...limits,modelRequests:0,guestMemoryMiB:16,guestMs:800,workerMs:2000,wallMs:3600000},
    attempts:rows.map(({id,task,arm,position,group,family,prompt})=>
      ({id,task,arm,position,group,family,promptDigest:hash(prompt.text)}))};
}

// The link publishes a fully written record exclusively. Losing a race must stop
// the second writer before it can produce a response. Never overwrite an event.
function publish(dir,name,event){
  const temp=join(dir,'.writing-'+randomUUID());
  writeFileSync(temp,JSON.stringify(event)+'\n',{flag:'wx',mode:0o600,flush:true});
  try{linkSync(temp,join(dir,name))}
  finally{unlinkSync(temp)}
}
const filename=i=>String(i).padStart(3,'0')+'.json';
function read(dir,name){
  return JSON.parse(readFileSync(join(dir,name),'utf8'));
}
export function init(dir){
  const setup=environment();
  mkdirSync(dir,{mode:0o700});
  const start=Date.now();
  publish(dir,'plan.json',{start,setup,checksum:hash([start,setup])});
  return setup;
}

function readJournal(dir){
  const {start,setup,checksum}=read(dir,'plan.json');
  if(!same(setup,environment())||!Number.isSafeInteger(start)||hash([start,setup])!==checksum)
    throw Error('Plan or environment changed');
  const names=readdirSync(dir).filter(n=>n!=='plan.json'&&!n.startsWith('.writing-')).sort();
  if(names.length>setup.attempts.length*2)throw Error('Excess events');
  const results=[];
  let previous=checksum,owner;
  for(const [i,name] of names.entries()){
    if(name!==filename(i))throw Error('Journal gap');
    const {event,checksum}=read(dir,name);
    if(hash(event)!==checksum||event.previous!==previous||!Number.isSafeInteger(event.pid)||event.pid<1)
      throw Error('Damaged journal');
    const {type,row}=event;
    if(i%2===0){
      if(type!=='start'||row.success!==undefined)throw Error('Start marker');
      results.push(row);
      owner=event.pid;
    }else{
      const partial=results.at(-1);
      if(type!=='finish'||row.success===undefined||
        !Object.keys(partial).every(k=>same(row[k],partial[k])))throw Error('Result marker');
      results[results.length-1]=row;
      owner=null;
    }
    previous=checksum;
  }
  return {start,setup,owner,previous,index:names.length,resume:snapshot(results)};
}

export function report(dir){
  const {resume,setup}=readJournal(dir);
  return {setup,summary:summarize(resume)};
}

export async function runQueue(dir,{stopAfter,interruptAt}={}){
  let {resume,setup,start,owner,previous,index}=readJournal(dir);
  if(owner){
    // Local PID liveness only. Refuse recovery if the previous writer may be running.
    try{process.kill(owner,0);throw Error('Attempt still active')}
    catch(e){if(e.code!=='ESRCH')throw e}
  }
  if(stopAfter!==undefined&&(!Number.isInteger(stopAfter)||stopAfter<resume.results.length||stopAfter>setup.limits.attempts))
    throw Error('Stop index');
  if(interruptAt!==undefined&&(!Number.isInteger(interruptAt)||interruptAt<=resume.results.length||interruptAt>setup.limits.attempts))
    throw Error('Interrupt index');
  return rehearse({resume,stopAfter,interruptAt,onEvent(type,row){
    const age=Date.now()-start;
    if(type==='start'&&(age<0||age>=setup.limits.wallMs))throw Error('Wall budget');
    const event={previous,pid:process.pid,type,row},checksum=hash(event);
    publish(dir,filename(index),{event,checksum});
    previous=checksum;
    index++;
  }});
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const [cmd,dir,n,...extra]=process.argv.slice(2);
  if(!dir||extra.length||(!['pause','interrupt'].includes(cmd)&&n!==undefined))throw Error('Arguments');
  if(cmd==='init')console.log(JSON.stringify(init(dir)));
  else if(cmd==='report')console.log(JSON.stringify(report(dir)));
  else if(['run','pause','interrupt'].includes(cmd)){
    const result=await runQueue(dir,cmd==='pause'?{stopAfter:Number(n)}:cmd==='interrupt'?{interruptAt:Number(n)}:{});
    console.log(JSON.stringify({kind:result.kind,attempts:result.results.length,complete:result.complete,passed:result.passed}));
    if(result.complete&&!result.passed)process.exitCode=1;
  }else throw Error('Unknown command');
}
