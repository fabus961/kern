// Private trusted launcher. Program input never chooses a command, image or principal.
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const runner=fileURLToPath(new URL('./runner.mjs',import.meta.url));
export const restrictions=Object.freeze(['--pull=never','--network=none','--read-only','--cap-drop=ALL',
  '--security-opt=no-new-privileges','--memory=256m','--memory-swap=256m','--cpus=1','--pids-limit=64',
  '--log-driver=none','--user=10001:10001']);
const limits={KERN_SESSION_MS:'30000',KERN_IDLE_MS:'10000',KERN_MAX_FRAMES:'33'};
let running=0;
const error=code=>Object.assign(new Error(code),{code});
function command(image){
  if(typeof image!=='string'||!/^sha256:[0-9a-f]{64}$/.test(image))throw error('IMAGE');
  const env=Object.entries(limits).flatMap(([k,v])=>['--env',k+'='+v]);
  return ()=>spawn('docker',['run','--rm','-i',...restrictions,...env,image],{stdio:['pipe','pipe','ignore']});
}
function lines(source,mock,inputs){
  if(typeof source!=='string'||source.length>300000||typeof mock!=='string'||mock.length>64000||
     !Array.isArray(inputs)||inputs.length<1||inputs.length>32)throw error('LIMIT');
  let body=JSON.stringify({source,mock})+'\n';
  let bytes=Buffer.byteLength(body);
  if(bytes>1000001)throw error('LIMIT');
  for(const input of inputs){
    if(typeof input!=='string'||input.length>64000)throw error('LIMIT');
    const line=JSON.stringify({input})+'\n';
    const size=Buffer.byteLength(line);
    bytes+=size;
    if(size>256001||bytes>2000000)throw error('LIMIT');
    body+=line;
  }
  return body;
}

function execute(launch,body,count,signal){
  return new Promise((resolve,reject)=>{
    const child=launch();
    let failure,timer,size=0;
    const chunks=[];
    const stop=code=>{
      if(timer)return;
      failure=code;
      child.kill('SIGTERM');
      timer=setTimeout(()=>child.kill('SIGKILL'),3000);
    };
    const abort=()=>stop('ABORT');
    signal.addEventListener('abort',abort,{once:true});
    const deadline=setTimeout(()=>stop('TIMEOUT'),45000);
    child.once('error',()=>{failure??='RUNNER'});
    child.stdin.on('error',()=>stop('RUNNER'));
    child.stdout.on('error',()=>stop('RUNNER'));
    child.stdout.on('data',chunk=>{
      size+=chunk.length;
      if(size>4000000)stop('LIMIT');
      else chunks.push(chunk);
    });
    child.once('close',code=>{
      clearTimeout(timer);
      clearTimeout(deadline);
      signal.removeEventListener('abort',abort);
      if(failure||code!==0)return reject(error(failure??(code===2?'TIMEOUT':'RUNNER')));
      try{
        const text=new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks));
        const [ready,...results]=text.trimEnd().split('\n').map(line=>JSON.parse(line));
        if(!text.endsWith('\n')||!ready?.ready||results.length!==count)throw error('RUNNER');
        if(results.some(row=>!row?.result?.out))return reject(error('REJECTED'));
        resolve(results.map(row=>row.result));
      }catch{reject(error('RUNNER'))}
    });
    child.stdin.end(body);
  });
}

function host(launch,{capacity=2}={}){
  if(!Number.isInteger(capacity)||capacity<1||capacity>8)throw error('CONFIG');
  const grants=new Set();
  let stopped=false,closing,active=0;
  const counts={started:0,completed:0,rejected:0,aborted:0,failed:0,elapsedMs:0};
  const refuse=code=>{counts.rejected++;throw error(code)};
  function grant({batches=1}={}){
    if(stopped)refuse('CLOSED');
    if(!Number.isInteger(batches)||batches<1||batches>100)refuse('CONFIG');
    if(grants.size>=64)refuse('CAPACITY');
    let revoked=false,current,controller;
    const permit=Object.freeze({
      async run(source,inputs,{mock='{}'}={}){
        if(revoked||stopped)refuse('CLOSED');
        if(current)refuse('BUSY');
        if(!batches)refuse('QUOTA');
        if(active>=capacity||running>=8)refuse('CAPACITY');
        let body;
        try{body=lines(source,mock,inputs)}catch{refuse('LIMIT')}
        const started=performance.now();
        controller=new AbortController();
        batches--;active++;running++;counts.started++;
        current=execute(launch,body,inputs.length,controller.signal);
        try{
          const answer=await current;
          if(revoked)throw error('ABORT');
          counts.completed++;
          return answer;
        }catch(e){
          if(e.code==='ABORT')counts.aborted++;else counts.failed++;
          throw error(['ABORT','LIMIT','REJECTED','TIMEOUT'].includes(e.code)?e.code:'RUNNER');
        }finally{
          counts.elapsedMs+=Math.round(performance.now()-started);
          current=controller=null;
          active--;running--;
        }
      },
      async revoke(){
        revoked=true;
        controller?.abort();
        await current?.catch(()=>{});
        grants.delete(permit);
      }
    });
    grants.add(permit);
    return permit;
  }
  return Object.freeze({
    grant,
    stats:()=>Object.freeze({...counts,active,grants:grants.size,stopped}),
    close(){
      stopped=true;
      return closing??=Promise.all([...grants].map(grant=>grant.revoke())).then(()=>{});
    }
  });
}

export const createContainerHost=(image,options)=>host(command(image),options);
// Explicitly for local contract tests. Never a fallback for a missing container runtime.
export const createTestHost=options=>host(()=>spawn(process.execPath,[runner],
  {env:limits,stdio:['pipe','pipe','ignore']}),options);
