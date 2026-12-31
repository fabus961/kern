import test from 'node:test';
import assert from 'node:assert/strict';
import {implementation,step} from '../tools/study/alternatives.mjs';

for(const method of ['js','config','kern']){
  test('R-07 · '+method+' · hypothetical 60 MB cutoff with no service access',async()=>{
    const solve=implementation('upload',method);
    for(const [sizeMB,mode,partCount] of [[0,'reject',0],[50.25,'direct',1],[60,'direct',1],[60.25,'chunked',7],[120,'chunked',12]]){
      assert.deepEqual(await step(solve,{sizeMB},{}),{committed:true,reads:[],state:{},out:{mode,partCount}});
    }
  });
  test('R-07 · '+method+' · display equality without incrementing the protected counter',async()=>{
    const solve=implementation('monitor',method);
    const input={thresholdMs:200},reads=[{name:'samples',input}];
    let state={runs:0,alerts:0};
    for(const [values,averageMs,alert,runs,alerts] of [
      [[180,240,300],240,true,1,1],[[150,250],200,true,2,1],[[],0,false,3,1],[[180],180,false,4,1]
    ]){
      const copy=structuredClone(state);
      const rollback=await step(solve,input,state,values,{abort:true});
      assert.deepEqual(rollback,{committed:false,reads,state:copy});
      assert.deepEqual(state,copy);
      const result=await step(solve,input,rollback.state,values);
      assert.deepEqual(result,{committed:true,reads,state:{runs,alerts},out:{sampleCount:values.length,averageMs,alert}});
      state=result.state;
    }
  });
}
test('R-07 · wrong configuration preserves the displayed value but violates the state contract',async()=>{
  const solve=implementation('monitor','config',{monitor:{display:'ge',count:'ge'}});
  const result=await step(solve,{thresholdMs:200},{runs:1,alerts:1},[150,250]);
  assert.equal(result.out.alert,true);
  assert.equal(result.state.alerts,2);
  assert.throws(()=>implementation('monitor','config',{monitor:{display:'gt',count:'invalid'}}));
  assert.throws(()=>implementation('upload','config',{upload:{limit:60,block:0}}));
});

import {matrix,compare} from '../tools/study/compare.mjs';
test('R-07 · complete old, changed and restored traces agree across all implementations',async()=>{
  const report=await matrix();
  assert.equal(report.rows.length,6);
  assert.equal(report.humanSetupMinutes,null);
  for(const name of ['upload','monitor']){
    const rows=report.rows.filter(r=>r.name===name);
    assert.deepEqual(rows.map(r=>r.method),['config','js','kern']);
    for(const row of rows){
      assert.deepEqual(row.trace,rows[0].trace);
      assert.equal(row.trace.length,name==='upload'?21:15);
      assert.equal(row.differences,name==='upload'?2:1);
      const runs=phase=>row.trace.filter(t=>t.phase===phase).map(t=>t.committed);
      assert.deepEqual(runs('before'),runs('restored'));
      assert.notDeepEqual(runs('before'),runs('after'));
      for(const t of Object.values(row.times))assert.ok(t.prepareMs>=0&&t.replayMs>=0);
    }
  }
});
test('R-07 · reject ignored settings, duplicate reads, bad counts and a stale rollback',async()=>{
  for(const monitor of [{display:['ge'],count:'gt'},{display:'ge',count:'gt',extra:1}])
    assert.throws(()=>implementation('monitor','config',{monitor}));
  assert.throws(()=>implementation('upload','config',{upload:{limit:60,block:10,extra:1}}));
  await assert.rejects(compare('monitor','config',(n,m,_,rev)=>implementation(n,m,
    rev==='after'?{monitor:{display:'ge',count:'ge'}}:undefined,rev)),/after mismatch/);
  await assert.rejects(compare('monitor','js',(...args)=>async (i,s,api)=>{
    await api.samples(i);
    return implementation(...args)(i,s,api);
  }),/abort mismatch/);
  let builds=0;
  await assert.rejects(compare('upload','kern',(...args)=>++builds===3?
    implementation('upload','kern'):implementation(...args)),/restored mismatch/);
});
