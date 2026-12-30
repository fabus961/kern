import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';

const docker=process.argv.includes('--docker');
const cmd=docker?['docker','run','--rm','-i','--network=none','--read-only','--cap-drop=ALL',
  '--security-opt=no-new-privileges','--memory=256m','--memory-swap=256m','--cpus=1','--pids-limit=64',
  '--user=10001:10001','kern-isolation:check']:[process.execPath,'tools/isolation/runner.mjs'];
function send(input,status=0){
  const child=spawnSync(cmd[0],cmd.slice(1),{input,encoding:'utf8',timeout:30000});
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
console.log('OK · Sitzung, Neustart, Vertraulichkeit, Größenlimit und UTF-8 · '+(docker?'OCI':'Node'));
