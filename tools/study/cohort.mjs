import {mkdir,readFile,realpath,writeFile} from 'node:fs/promises';
import {dirname,join,relative,resolve,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {parse} from '../../src/kern.mjs';
import {analyze,method} from './analysis.mjs';
import {protocol,controls,design,hash,collectSequence,blindScore} from './protocol.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const read=async(path)=>JSON.parse(await readFile(path,'utf8'));
const write=(path,data)=>writeFile(path,JSON.stringify(data)+'\n',{flag:'wx',mode:0o600});
const outside=async path=>{
  const rel=relative(await realpath(root),await realpath(path));
  if(rel!=='..'&&!rel.startsWith('..'+sep))throw Error('Use a private study directory outside the repository');
};

export async function prepare(study,directory){
  await outside(dirname(resolve(directory)));
  await controls(study);
  const designRows=design(study);
  const digest=hash([protocol,method,study,designRows]);
  await mkdir(directory,{mode:0o700});
  await write(join(directory,'frozen.json'),{study,digest});
  await mkdir(join(directory,'requests'),{mode:0o700});
  await mkdir(join(directory,'responses'),{mode:0o700});
  for(const row of designRows)await write(join(directory,'requests',row.id+'.json'),row.request);
  return {digest,count:designRows.length};
}

async function frozen(directory,approved){
  await outside(directory);
  const {study,digest}=await read(join(directory,'frozen.json'));
  const rows=design(study);
  if(digest!==approved||digest!==hash([protocol,method,study,rows]))throw Error('Study fingerprint mismatch');
  return {study,rows,digest};
}

async function local(path,body){
  const res=await fetch('http://127.0.0.1:11434/api/'+path,{redirect:'error',signal:AbortSignal.timeout(90000),
    ...(body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{})});
  if(!res.ok)throw Error('REQUEST');
  return res.json();
}

export async function generate(directory,digest,fixture){
  const {study,rows}=await frozen(directory,digest);
  if((study.kind==='synthetic')!==!!fixture)throw Error('Synthetic and independent studies must remain separate');
  if(!fixture){
    const tags=await local('tags');
    if(!tags.models.some(m=>m.name===study.model&&m.digest===study.digest))throw Error('Model mismatch');
  }
  for(const row of rows){
    const base=join(directory,'responses',row.id);
    // An interrupted attempt is recorded once. Never rerun it on resume.
    try{await write(base+'.start',{id:row.id})}
    catch(e){if(e.code==='EEXIST')continue;throw e}
    const start=performance.now();
    let raw=null,input=null,output=null,loadMs=null;
    try{
      const answer=fixture?await fixture(row):await local('chat',row.request);
      if(typeof answer.message.content!=='string')throw Error('REQUEST');
      raw=answer.message.content;
      input=answer.prompt_eval_count??null;
      output=answer.eval_count??null;
      loadMs=answer.load_duration==null?null:answer.load_duration/1e6;
    }catch{raw=null}
    await write(base+'.json',{id:row.id,raw,input,output,loadMs,modelMs:performance.now()-start});
  }
}

export async function evaluate(directory,approved){
  const {study,rows,digest}=await frozen(directory,approved);
  const results=[];
  const tasks=new Map(study.tasks.map(t=>[t.id,t]));
  for(const {id,task,mode,repeat} of rows){
    const start=performance.now(),t=tasks.get(task);
    const base=join(directory,'responses',id);
    const marker=await read(base+'.start');
    if(marker.id!==id)throw Error('Attempt mismatch');
    let answer;
    try{answer=await read(base+'.json')}catch(e){
      if(e.code!=='ENOENT')throw e;
      answer={id,raw:null,input:null,output:null,modelMs:null,loadMs:null};
    }
    const {raw,input,output,modelMs,loadMs}=answer;
    if(answer.id!==id)throw Error('Response mismatch');
    let verdict={success:false,regression:null,error:'REQUEST'};
    if(raw!==null){
      try{
        const actual=await collectSequence(t,mode,raw);
        verdict=blindScore({cases:t.cases,target:t.target},actual);
      }catch{verdict={success:false,regression:null,error:'INVALID'}}
    }
    results.push({id,task,group:t.group,family:t.family,mode,repeat,input,output,modelMs,loadMs,
      judgeMs:performance.now()-start,...verdict});
  }
  const metrics={protocol,digest,kind:study.kind,model:study.model,modelDigest:study.digest,results};
  const report=analyze(metrics);
  await write(join(directory,'metrics.json'),metrics);
  await write(join(directory,'report.json'),report);
  return metrics;
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const [action,a,b]=process.argv.slice(2);
  if(action==='prepare'&&a&&b)console.log(await prepare(parse(await readFile(a,'utf8')),b));
  else if(action==='generate'&&a&&b)await generate(a,b);
  else if(action==='evaluate'&&a&&b)console.log('Evaluated', (await evaluate(a,b)).results.length);
  else throw Error('prepare FILE DIRECTORY | generate DIRECTORY DIGEST | evaluate DIRECTORY DIGEST');
}
