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
