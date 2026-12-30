import {mkdir,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {design,model,digest,options,prompt} from './tasks.mjs';
import {collect,score} from './judge.mjs';

const root='http://127.0.0.1:11434/api/';
const dir=resolve(process.argv[2]??'');
if(!process.argv[2]||dir.startsWith(process.cwd()))throw Error('Choose a new directory outside the repository');
const request=async(endpoint,body)=>{
  const response=await fetch(root+endpoint,{redirect:'error',signal:AbortSignal.timeout(90000),
    ...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
  if(!response.ok)throw Error('HTTP '+response.status);
  return response.json();
};
const tags=await request('tags');
if(!tags.models.some(m=>m.name===model&&m.digest===digest))throw Error('Model mismatch');
await mkdir(dir,{mode:0o700});
const save=(name,value)=>writeFile(join(dir,name+'.json'),JSON.stringify(value,null,2)+'\n',{flag:'wx',mode:0o600});
const results=[];
for(const [i,{task,mode}] of design().entries()){
  const id='run-'+String(i+1).padStart(2,'0');
  const content=prompt(task,mode);
  const start=performance.now();
  let response,elapsed,verdict;
  try{
    response=await request('chat',{model,options,stream:false,think:false,messages:[{role:'user',content}]});
  }catch{verdict={error:'REQUEST',success:false,regression:null}}
  elapsed=performance.now()-start;
  const raw=response?.message?.content??'';
  await save(id,{content,raw});
  const judge=performance.now();
  if(!verdict){
    try{verdict=score(task,await collect(task,mode,raw))}
    catch{verdict={error:'INVALID',success:false,regression:null}}
  }
  const row={id,task:task.id,family:task.group,variant:task.variant,mode,
    input:response?.prompt_eval_count??null,output:response?.eval_count??null,
    loadMs:response?Math.round(response.load_duration/1e6):null,
    modelMs:Math.round(elapsed),judgeMs:Math.round(performance.now()-judge),
    totalMs:Math.round(performance.now()-start),...verdict};
  await save(id+'-metrics',row);
  results.push(row);
  console.log(id,'/ 24');
}
await save('metrics',results);
