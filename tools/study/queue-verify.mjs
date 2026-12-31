import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync,unlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {init,runQueue,report} from './queue.mjs';
import {hash} from './protocol.mjs';

const root=mkdtempSync(join(tmpdir(),'kern-queue-'));
const script=fileURLToPath(new URL('./queue.mjs',import.meta.url));
function call(cmd,folder,n,expected=0){
  const child=spawnSync(process.execPath,[script,cmd,folder,...(n===null?[]:[String(n)])],{encoding:'utf8',timeout:45000});
  assert.equal(child.status,expected,child.stderr);
  return JSON.parse(child.stdout);
}

try{
  const fresh=join(root,'new');
  const manifest=call('init',fresh,null);
  assert.equal(manifest.attempts.length,12);
  assert.equal(manifest.modelDigest,null);
  assert.throws(()=>init(fresh),/EEXIST/);
  assert.equal(call('pause',fresh,0).attempts,0);
  assert.equal(call('pause',fresh,5).complete,false);
  assert.throws(()=>report(fresh),/Incomplete/);
  assert.equal(call('run',fresh,null).passed,true);
  const a=call('report',fresh,null);
  assert.equal(a.summary.pairs.length,2);
  assert.equal(call('run',fresh,null).passed,true);
  assert.deepEqual(report(fresh),a);
  assert.equal(readdirSync(fresh).length,25);
  const state=join(fresh,'plan.json');
  const descriptor=JSON.parse(readFileSync(state));
  descriptor.setup.version='unknown';
  descriptor.checksum=hash([descriptor.start,descriptor.setup]);
  writeFileSync(state,JSON.stringify(descriptor));
  assert.throws(()=>report(fresh),/environment/);

  const lost=join(root,'lost');
  init(lost);
  assert.equal(call('interrupt',lost,6).attempts,6);
  assert.equal(call('run',lost,null,1).passed,false);
  const {summary}=report(lost);
  const totals=Object.values(summary.byArm);
  assert.equal(totals.reduce((n,x)=>n+x.lost,0),1);
  assert.equal(totals.reduce((n,x)=>n+x.successful,0),11);
  const events=readdirSync(lost).filter(n=>n!=='plan.json').sort()
    .map(name=>JSON.parse(readFileSync(join(lost,name))).event);
  const starts=events.filter(e=>e.type==='start').map(e=>e.row.id);
  assert.equal(starts.length,12);
  assert.equal(new Set(starts).size,12);
  assert.doesNotMatch(JSON.stringify(events),/HIDDEN|thresholdAlert|adjustedReading|"cases":|"source":|"mock":|"prompt":|"answer":/);
  unlinkSync(join(lost,'004.json'));
  await assert.rejects(runQueue(lost),/gap/);
  assert.throws(()=>report(lost),/gap/);

  const active=join(root,'active');
  init(active);
  await runQueue(active,{interruptAt:1});
  await assert.rejects(runQueue(active),/active/);
  const marker=join(active,'000.json');
  const bad=JSON.parse(readFileSync(marker));
  bad.event.row.inputBytes=0;
  writeFileSync(marker,JSON.stringify(bad));
  await assert.rejects(runQueue(active),/Damaged/);

  const race=join(root,'race');
  init(race);
  const writers=await Promise.allSettled([runQueue(race,{stopAfter:1}),runQueue(race,{stopAfter:1})]);
  assert.equal(writers.filter(r=>r.status==='fulfilled').length,1);
  assert.equal(writers.find(r=>r.status==='rejected').reason.code,'EEXIST');
  assert.equal(readdirSync(race).length,3);
  const expired=join(root,'expired');
  init(expired);
  const path=join(expired,'plan.json'),plan=JSON.parse(readFileSync(path));
  plan.start-=3600001;
  plan.checksum=hash([plan.start,plan.setup]);
  writeFileSync(path,JSON.stringify(plan));
  await assert.rejects(runQueue(expired),/Wall budget/);
  assert.deepEqual(readdirSync(expired),['plan.json']);
  console.log('OK · R-09 · disk resume across processes, exactly 12 starts, race, deadline, missing event and corrupted state');
}finally{rmSync(root,{recursive:true,force:true})}
