import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawn,spawnSync} from 'node:child_process';

const docker=process.argv.includes('--docker');
const cmd=docker?['docker','run','--rm','-i','--network=none','--read-only','--cap-drop=ALL',
  '--security-opt=no-new-privileges','--memory=256m','--memory-swap=256m','--cpus=1','--pids-limit=64',
  '--user=10001:10001','kern-isolation:check']:[process.execPath,'tools/isolation/runner.mjs'];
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
