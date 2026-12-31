import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {activeWorkers,isolated} from '../isolation/compartment.mjs';
import {manifest,verdict} from './s2.mjs';
import {evaluate,inspect,judge} from './s2-runner.mjs';
import {rehearsal} from './s2-fixtures.mjs';

const encode=JSON.stringify;
const js=(source,api={})=>encode({source,api});
function control(task,mode){
  const program=structuredClone(task.base.program);
  const counter=task.id==='counter',id=counter?'ok':'n';
  const set=counter?['ge','$x',3]:['add','$reading','$offset'];
  if(mode==='js')return js(counter?task.base.js.replace('x>3','x>=3'):
    '(i,s,read)=>{const a=read("reading");return {out:{value:a+read("offset"),original:a},state:{}}}',task.api);
  if(mode==='kern'){
    program.let[id]=set;
    return encode(program);
  }
  return encode([{id,was:program.let[id],set}]);
}

export async function verifyS2(){
  const study=rehearsal();
  const [counter,sensor]=study.tasks;
  const {protocol,digest,rows}=manifest(study);
  const attempts=rows.map(({task,id,mode})=>({id,started:true,raw:control(task==='counter'?counter:sensor,mode)}));
  const {metrics,summary}=await evaluate(study,{protocol,digest,attempts});
  assert.equal(summary.attempts,7);
  assert.equal(summary.potentialHarms,0);
  assert.ok(metrics.results.every(r=>r.success&&!r.regression&&r.input===null));
  assert.ok(summary.comparisons.every(c=>c.tokenSaving===null));
  assert.doesNotMatch(encode({metrics,summary}),/readFixture|\bprior\b|\boffset\b|\breading\b|running sum/);

  const lost=attempts.map(row=>({...row,raw:null}));
  const missing=await evaluate(study,{protocol,digest,attempts:lost});
  assert.equal(missing.summary.potentialHarms,7);
  assert.ok(missing.metrics.results.every(r=>r.error==='REQUEST'&&r.regression===null));
  lost[0].started=false;
  await assert.rejects(evaluate(study,{protocol,digest,attempts:lost}),/not started/);
  const duplicate=[attempts[1],...attempts.slice(1)];
  await assert.rejects(evaluate(study,{protocol,digest,attempts:duplicate}),/Attempt mismatch/);

  // The target already matches. A difference only in the desired state must not qualify.
  const ineffective=rehearsal(),first=ineffective.tasks[0];
  first.cases[0].out.ok=false;
  first.cases[0].next.count=19;
  first.changeState=['count'];
  await assert.rejects(inspect(ineffective),/target/);
  const correct=JSON.parse(control(counter,'js')).source;
  for(const broken of [
    correct.replace('sum:sum+x','sum:count===1?sum:sum+x'),
    correct.replace('sum:sum+x,',''),
    correct.replace('sum:sum+x','sum:"3"')
  ])assert.deepEqual(await judge(counter,'js',js(broken)),verdict('state'));
  const extra=await judge(counter,'js',js(correct.replace('prior:sum','prior:sum,extra:0')));
  assert.deepEqual(extra.reasons,['output']);
  assert.ok(extra.regression);
  assert.deepEqual(await judge(counter,'kern','{'),verdict('INVALID'));
  const altered=JSON.parse(control(sensor,'kern'));
  altered.api.reading.path=[];
  assert.deepEqual(await judge(sensor,'kern',encode(altered)),verdict('declaration'));
  const changed=structuredClone(sensor.api);
  changed.other={path:[],type:'num'};
  assert.deepEqual(await judge(sensor,'js',js('()=>0',changed)),verdict('declaration'));
  // All these programs would otherwise return the correct values on these cases.
  const output='return {out:{value:a===9?11:3,original:a},state:{}}';
  for(const code of [
    'const a=read("reading");',
    'read("offset");const a=read("reading");',
    'const a=read("reading");read("reading");read("offset");',
    'const a=read("reading");try{read("undeclared")}catch{}read("offset");'
  ]){
    const raw=js('(i,s,read)=>{'+code+output+'}',sensor.api);
    assert.deepEqual(await judge(sensor,'js',raw),verdict('access'));
  }
  const fixture=structuredClone(sensor);
  fixture.cases[0].mock.reading.unrelated='HIDDEN_S2';
  const clean=JSON.parse(control(sensor,'js')).source.replace('const a=',`
    if(payload.includes("HIDDEN_S2")||typeof fetch!=="undefined"||typeof process!=="undefined")throw Error();
    const a=`);
  assert.equal((await judge(fixture,'js',js(clean,sensor.api))).success,true);
  assert.equal(await isolated('JSON.stringify(typeof readFixture)',''),'undefined');
  assert.equal(activeWorkers(),0);
  return {protocol,kind:study.kind,positive:summary.attempts,modelRequests:0};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  console.log(await verifyS2());
}
