import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {spawn,spawnSync,execFileSync} from 'node:child_process';
import {createContainerHost,createTestHost,restrictions} from './batch.mjs';

const docker=process.argv.includes('--docker');
const image=docker?execFileSync('docker',['image','inspect','--format','{{.Id}}','kern-isolation:check'],{encoding:'utf8'}).trim():null;
const cmd=docker?['docker','run','--rm','-i',...restrictions,image]:[process.execPath,'tools/isolation/runner.mjs'];
function launch(settings={}){
  const flags=Object.entries(settings).flatMap(([k,v])=>['--env',k+'='+v]);
  const args=docker?[...cmd.slice(1,-1),...flags,cmd.at(-1)]:cmd.slice(1);
  return [cmd[0],args,{encoding:'utf8',timeout:30000,env:{...process.env,...settings}}];
}
function send(input,status=0,settings){
  const [command,args,options]=launch(settings);
  const child=spawnSync(command,args,{...options,input});
  assert.equal(child.status,status,child.stderr);
  assert.doesNotMatch(child.stdout+child.stderr,/SYNTHETIC_PRIVATE/);
  return child.stdout.trim().split('\n').map(s=>JSON.parse(s));
}
const read=k=>readFileSync(new URL('../../examples/monitor.'+k+'.json',import.meta.url),'utf8');
const init={source:read('kern'),mock:read('mock')},job={input:read('input')};
const lines=items=>items.map(x=>JSON.stringify(x)+'\n').join('');
const answers=send(lines([{unexpected:'SYNTHETIC_PRIVATE'},init,job,init,{input:'SYNTHETIC_PRIVATE'},job]));
assert.equal(answers.length,6);
assert.deepEqual(answers[0],{error:'REQUEST'});
assert.deepEqual(answers[1],{ready:true});
assert.equal(answers[2].result.state.runs,1);
assert.deepEqual(answers[3],{error:'REQUEST'});
assert.deepEqual(answers[4],{error:'GUEST'});
assert.equal(answers[5].result.state.runs,2);
assert.equal(send(lines([init,job]))[1].result.state.runs,1);
for(const raw of ['{}',Buffer.from([255,10]),'x'.repeat(1000001)]){
  assert.deepEqual(send(raw,1),[{error:'FRAME'}]);
}
assert.deepEqual(send('',1,{KERN_SESSION_MS:'900001'}),[{error:'CONFIG'}]);
assert.deepEqual(send(lines([{bad:true},{bad:true},init]),2,{KERN_MAX_FRAMES:'2'}),
  [{error:'REQUEST'},{error:'REQUEST'},{error:'QUOTA'}]);
for(const settings of [{KERN_IDLE_MS:'250'},{KERN_SESSION_MS:'250'}]){
  const child=spawn(...launch(settings));
  let output='';
  child.stdout.on('data',data=>{output+=data});
  child.stderr.on('data',data=>{output+=data});
  child.stdin.on('error',()=>{});
  const done=new Promise((resolve,reject)=>{
    child.once('close',resolve);child.once('error',reject);
  });
  child.stdin.write('{"source":"SYNTHETIC_PRIVATE');
  const drip=setInterval(()=>child.stdin.write('x'),40);
  try{
    assert.equal(await done,2);
    assert.equal(output,'');
  }finally{clearInterval(drip);child.stdin.destroy()}
}
console.log('OK · Fristen für Teilzeilen, Sitzungsdauer und Kontingent');
console.log('OK · Sitzung, Neustart, Vertraulichkeit, Größenlimit und UTF-8 · '+(docker?'OCI':'Node'));

const createHost=options=>docker?createContainerHost(image,options):createTestHost(options);
assert.throws(()=>createContainerHost('kern-isolation:check'),{code:'IMAGE'});
assert.throws(()=>createHost({capacity:9}),{code:'CONFIG'});
if(!docker){
  const one=createHost({capacity:8}),two=createHost({capacity:8});
  const runs=Array.from({length:8},()=>assert.rejects(one.grant().run(init.source,[job.input]),{code:'ABORT'}));
  await assert.rejects(two.grant().run(init.source,[job.input]),{code:'CAPACITY'});
  await Promise.all([one.close(),two.close(),...runs]);
  assert.equal(one.stats().active,0);
}
const host=createHost({capacity:2});
const left=host.grant({batches:2}),right=host.grant(),other=host.grant({batches:2});
const args=[init.source,[job.input,job.input],{mock:init.mock}];
try{
  await assert.rejects(left.run(init.source,Array(33).fill(job.input)),{code:'LIMIT'});
  const first=left.run(...args);
  const second=right.run(init.source,[job.input],{mock:'{"samples":{"data":{"values":[20]}}}'});
  await assert.rejects(left.run(...args),{code:'BUSY'});
  await assert.rejects(other.run(...args),{code:'CAPACITY'});
  const [a,b]=await Promise.all([first,second]);
  assert.deepEqual(a.map(r=>r.state),[{runs:1,alerts:1},{runs:2,alerts:2}]);
  assert.deepEqual(b[0].state,{runs:1,alerts:0});
  assert.equal((await left.run(...args))[0].state.runs,1);
  await assert.rejects(right.run(...args),{code:'QUOTA'});
  await assert.rejects(other.run(init.source,[job.input,'SYNTHETIC_PRIVATE'],{mock:init.mock}),{code:'REJECTED'});
  const cancelled=assert.rejects(other.run(...args),{code:'ABORT'});
  await other.revoke();
  await cancelled;
  await assert.rejects(other.run(...args),{code:'CLOSED'});
  const snapshot=host.stats();
  assert.ok(Object.isFrozen(snapshot));
  assert.deepEqual(Object.keys(snapshot).sort(),['aborted','active','completed','elapsedMs','failed','grants','rejected','started','stopped']);
  assert.deepEqual([snapshot.active,snapshot.completed,snapshot.failed,snapshot.aborted,snapshot.rejected],[0,3,1,1,5]);
}finally{await host.close()}
assert.equal(host.stats().grants,0);
assert.throws(()=>host.grant(),{code:'CLOSED'});
await host.close();
console.log('OK · Berechtigungen, Parallelität, isolierte Stapel, Widerruf, Zähler · '+(docker?'OCI':'Node'));

if(docker&&process.env.GITHUB_ACTIONS==='true'){
  const evidence={commit:process.env.GITHUB_SHA,image,restrictions,stats:host.stats(),
    checks:['frames','timeouts','capacity','separation','quota','revoke','shutdown']};
  writeFileSync(join(process.env.RUNNER_TEMP,'private-runner.json'),JSON.stringify(evidence,null,2)+'\n',
    {flag:'wx',mode:0o600});
}
