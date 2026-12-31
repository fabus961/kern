// R-10. Exercise the accounting contract only. No prompts, task solutions or model clients.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {capacity} from './scenarios.mjs';

const families=['simple','shared','state','typed'];
const models=['mock-1','mock-2'],arms=[...'ABCDEF'];
const outcomes=['hit','syntax','domain','search','contract','timeout'];
const limits={context:8192,output:1024,requestMs:90000};
const integer=(n,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=0&&n<=max;

// Alternate which size gets two groups so both sizes occur in every family.
export function slots(){
  let seed=1931;
  const rows=[];
  for(const [i,family] of families.entries()){
    for(let n=1;n<=3;n++){
      const group=family+'-'+n,size=(i+n)%2?'small':'large';
      for(const task of [group+'-a',group+'-b']){
        const order=models.flatMap(model=>arms.map(arm=>({family,group,size,task,model,arm})));
        for(let j=order.length-1;j>0;j--){
          seed=(Math.imul(seed,1664525)+1013904223)>>>0;
          const k=Math.floor(seed/2**32*(j+1));
          [order[j],order[k]]=[order[k],order[j]];
        }
        rows.push(...order);
      }
    }
  }
  assert.equal(rows.length,capacity().attempts);
  return rows;
}

// The artificial faults rotate across arms. Numbers are deliberately made up.
export function simulate({timeMs=capacity().attempts*limits.requestMs,tokenCap=capacity().attempts*limits.context}={}){
  assert.ok(integer(timeMs)&&integer(tokenCap),'Budget');
  const records=[];
  for(const slot of slots()){
    if(timeMs<limits.requestMs||tokenCap<limits.context)break;
    const i=records.length;
    const outcome=i%5===0?outcomes[1+(i/5)%5]:'hit';
    const elapsedMs=outcome==='timeout'?limits.requestMs:1000;
    const input=slot.size==='small'?800:3200,output=outcome==='timeout'?null:100;
    records.push({slot,started:true,outcome,input,output,elapsedMs});
    timeMs-=elapsedMs;
    tokenCap-=input+(output??limits.output);
  }
  return records;
}

function totals(rows){
  const count=outcome=>rows.filter(r=>r.outcome===outcome).length;
  const tokens=rows.some(r=>r.input===null||r.output===null)?null:
    rows.reduce((n,r)=>n+r.input+r.output,0);
  const hits=count('hit');
  return {attempts:rows.length,hits,errors:Object.fromEntries(outcomes.slice(1).map(k=>[k,count(k)])),
    elapsedMs:rows.reduce((n,r)=>n+r.elapsedMs,0),tokens,tokensPerHit:hits&&tokens!==null?tokens/hits:null};
}

export function account(records){
  const plan=slots();
  assert.ok(Array.isArray(records)&&records.length===plan.length,'Incomplete or extra attempts');
  for(const [i,slot] of plan.entries()){
    const row=records[i];
    assert.deepEqual(row?.slot,slot,'Unexpected slot '+i);
    const {started,outcome,input,output,elapsedMs}=row;
    assert.ok(started===true&&outcomes.includes(outcome),'Unstarted or unknown outcome');
    assert.ok(integer(elapsedMs,limits.requestMs)&&(elapsedMs===limits.requestMs)===(outcome==='timeout'),'Deadline');
    assert.ok((input===null||integer(input,limits.context-limits.output))&&
      (output===null||integer(output,limits.output)),'Token limit');
  }
  const strata=[];
  for(const model of models)for(const family of families){
    const rows=records.filter(r=>r.slot.model===model&&r.slot.family===family);
    const byArm=Object.fromEntries(arms.map(arm=>[arm,totals(rows.filter(r=>r.slot.arm===arm))]));
    const b=byArm.B.tokensPerHit,f=byArm.F.tokensPerHit;
    strata.push({model,family,groups:new Set(rows.map(r=>r.slot.group)).size,byArm,
      savingFvsB:b>0&&f!==null?1-f/b:null});
  }
  return {kind:'synthetic-accounting',modelRequests:0,attempts:records.length,
    failures:records.filter(r=>r.outcome!=='hit').length,limits:{...limits},strata};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  console.log(JSON.stringify(account(simulate()),null,2));
}
