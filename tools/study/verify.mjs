import {dryRun} from './decision.mjs';
import assert from 'node:assert/strict';
import {tasks,design} from './tasks.mjs';
import {collect,score} from './judge.mjs';
import {run} from '../../src/kern.mjs';

assert.equal(design().length,24);
for(const t of tasks.filter(t=>t.base)){
  const initial=await collect(t,'js',t.base.js);
  assert.deepEqual(initial,t.cases.map(c=>run(t.base.program,c.input).out));
  assert.equal(score(t,initial).success,false);
  const old=t.base.program.let.rule;
  const patch=[{id:'rule',was:old,set:[{ge:'gt',max:'min',len:'sum',sum:'len'}[old[0]],...old.slice(1)]}];
  const fixed=await collect(t,'slice-patch',JSON.stringify(patch));
  assert.equal(score(t,fixed).success,true);
  delete fixed[0].keep;
  assert.equal(score(t,fixed).regression,true);
}
assert.equal(score(tasks[0],await collect(tasks[0],'js','x=>({answer:x>17})')).success,false);
assert.equal(score(tasks[0],await collect(tasks[0],'kern','{"kern":1,"in":{"x":"num"},"let":{"a":["ge","$x",17]},"out":{"answer":"$a"}}')).success,true);
console.log('OK · paired programs and negative controls');

import {synthetic} from './synthetic.mjs';
const rehearsal=await synthetic();
console.log('OK · S1 · '+rehearsal.results.length+' synthetic attempts · no model requests');

import {analyze} from './analysis.mjs';
const report=analyze(rehearsal);
assert.equal(report.comparisons.length,9);
assert.equal(report.comparisons.find(c=>c.family==='mock').tokenSaving,null);
assert.equal(report.comparisons.find(c=>c.family==='threshold').groups,1);
assert.ok(report.comparisons.every(c=>c.tokenSavingInterval===null));
const group=(id,repeats)=>Array.from({length:repeats},(_,repeat)=>['js','kern'].map(mode=>({
  task:id,repeat,group:id,family:'check',mode,input:mode==='js'?10:5,output:0,modelMs:0,judgeMs:0,
  success:true,regression:null,error:null
}))).flat();
const sample={results:[...group('one',10),...group('two',1)]};
const comparison=analyze(sample).comparisons[0];
assert.equal(comparison.groups,2);
assert.equal(comparison.tokenSaving,0.5);
assert.deepEqual(comparison.tokenSavingInterval,[0.5,0.5]);
assert.deepEqual(analyze(sample).comparisons[0],comparison);
sample.results[0].success=false;
sample.results.at(-1).success=false;
assert.equal(analyze(sample).comparisons[0].difference,-0.45);
assert.equal(analyze(sample).comparisons[0].tokenSavingInterval,null);
assert.throws(()=>analyze({results:sample.results.slice(1)}),/Unpaired/);
console.log('OK · Paare, Gruppengewichtung, fehlende Kosten und Wiederholbarkeit');

import {verifyS2} from './s2-verify.mjs';
const s2=await verifyS2();
console.log('OK · S2 · '+s2.positive+' positive controls · negative controls · no model requests');

import {hash} from './protocol.mjs';
import {rehearse,exercises,grade,summarize} from './arms.mjs';
const prefix=await rehearse({stopAfter:5});
assert.equal(prefix.complete,false);
const complete=await rehearse({resume:prefix});
assert.equal(complete.passed,true);
assert.equal(complete.results.length,12);
assert.equal(complete.modelRequests,0);
assert.deepEqual(complete.results.slice(0,5),prefix.results);
const interrupted=await rehearse({interruptAt:12});
assert.equal(interrupted.complete,false);
const continued=await rehearse({resume:interrupted});
assert.equal(continued.passed,false);
assert.equal(continued.results.at(-1).error,'REQUEST');
assert.equal(continued.results.length,12);
await assert.rejects(rehearse({maxInput:1}),/Input budget/);
await assert.rejects(rehearse({maxOutput:1}),/Output budget/);
const totals=summarize(complete);
assert.equal(totals.pairs.length,2);
assert.equal(totals.byArm.B.hits,2);
assert.equal(totals.byArm.F.required,2);
assert.equal(totals.byArm.F.byFamily.state.successful,1);
assert.equal(totals.tokenSaving,null);
assert.doesNotMatch(JSON.stringify(totals),/thresholdAlert|adjustedReading|HIDDEN_|mock.*bias/);
assert.throws(()=>summarize(prefix),/Incomplete/);
const broken=structuredClone(complete);
broken.results[0]=broken.results[1];
broken.checkpoint=hash(broken.results);
assert.throws(()=>summarize(broken),/attempt|time/);
const lost=continued.results.at(-1).arm;
assert.equal(summarize(continued).byArm[lost].lost,1);
assert.equal(summarize(continued).byArm[lost].outputBytes,null);
const [task,service]=exercises().tasks;
const stale=await grade(task,'B',JSON.stringify({was:'const thresholdAlert = x > 3;',set:'const thresholdAlert = x > 4;'}));
assert.deepEqual(stale.reasons,['target']);
assert.equal(stale.regression,false);
const badState=structuredClone(task.base.program);
badState.let.thresholdAlert=['ge','$x',3];
badState.let.n=['add','$count',2];
assert.deepEqual((await grade(task,'C',JSON.stringify(badState))).reasons,['state']);
const extraRead=service.base.js.replace('= original;','= original + read("offset");');
const badAccess=await grade(service,'A',JSON.stringify({source:extraRead,api:service.api}));
assert.deepEqual(badAccess.reasons,['access']);
for(const arm of ['D','E','F'])assert.equal((await grade(task,arm,'[{"id":"thresholdAlert","was":0,"set":1}]')).error,'INVALID');
prefix.results.pop();
await assert.rejects(rehearse({resume:prefix}),/Wrong plan/);
console.log('OK · R-09 · 12 synthetic submissions, six arms, budgets, interruption and resume');

const decision=await dryRun();
assert.equal(decision.modelRequests,0);
assert.equal(decision.fieldApproved,false);
assert.equal(decision.observedNeed,null);
assert.equal(decision.ownerDecision,null);
assert.deepEqual(decision.examples,{unsafe:'stop',existingSettings:'maintain',incompleteReview:'unresolved',
  reviewOnly:'test-preview-only',assumedSavingLowUse:'withhold-adoption',
  assumedSavingTypicalUse:'withhold-adoption',assumedSavingHighUse:'consider-reversible-trial'});
console.log('OK · R-04 to R-12 · synthetic counterexamples and decision branches, no field approval');
