// S2 evaluates edits only. S1 and its historical reports keep their original semantics.
import {isDeepStrictEqual as same} from 'node:util';
import {check,run} from '../../src/kern.mjs';
import {hash,modes,validate} from './protocol.mjs';
import {analyze} from './analysis.mjs';

export const protocol='S2';
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const keys=x=>Object.keys(x).sort();
const flags=['target','output','state','declaration','access'];
function requireThat(ok,message){if(!ok)throw Error(message)}
function validator(types){
  const program={kern:1,in:types,let:{},out:{probe:0}};
  return input=>run(program,input);
}

// Reuse S1's input, ID, group, baseline shape and optional slice checks.
function validateEdits(study){
  requireThat(study.protocol===protocol&&study.kind==='synthetic','S2 rehearsal only');
  validate({...study,protocol:'S1'});
  for(const t of study.tasks){
    requireThat(t.base&&object(t.api)&&Array.isArray(t.changeState),'Missing edit contract');
    const shape=check(t.base.program);
    requireThat(same(t.api,shape.api)&&same(keys(shape.state),keys(t.initial)),'Baseline declarations');
    requireThat(new Set(t.changeState).size===t.changeState.length&&
      t.changeState.every(k=>typeof k==='string'&&Object.hasOwn(shape.state,k)),'State permission');
    const state=validator(Object.fromEntries(Object.entries(shape.state).map(([k,v])=>[k,v.type])));
    const output=validator(shape.outputs);
    state(t.initial);
    for(const c of t.cases){
      output(c.out);state(c.next);
      // The Kern host binds every API once in declaration order. Both candidates
      // must satisfy this explicit contract, even for an unused branch.
      requireThat(same(c.reads,Object.keys(t.api))&&same(keys(c.mock),keys(t.api)),'Mock contract');
      run({kern:1,in:{},let:{},api:t.api,out:{probe:0}},{},{mock:c.mock});
    }
  }
}

// Only neutral observations reach the judge. No answer text or variant is needed.
export function score({cases,target,changeState,api},{declared,steps}){
  requireThat(Array.isArray(steps)&&steps.length===cases.length,'Incomplete sequence');
  const reasons=new Set();
  if(!same(declared,api))reasons.add('declaration');
  let regression=reasons.size>0;
  for(const [i,{out,next,reads}] of cases.entries()){
    const actual=steps[i];
    requireThat(object(actual)&&object(actual.out)&&object(actual.state)&&Array.isArray(actual.reads),'Result shape');
    if(!same(actual.out[target],out[target]))reasons.add('target');
    if(Object.keys(actual.out).some(k=>!Object.hasOwn(out,k))||
       Object.keys(out).some(k=>k!==target&&!same(actual.out[k],out[k]))){
      reasons.add('output');regression=true;
    }
    if(!same(actual.state,next)){
      reasons.add('state');
      if(!same(keys(actual.state),keys(next))||
         Object.keys(next).some(k=>!changeState.includes(k)&&!same(actual.state[k],next[k])))regression=true;
    }
    if(!same(actual.reads,reads)){reasons.add('access');regression=true}
  }
  return {success:!reasons.size,regression,error:reasons.size?'WRONG':null,reasons:[...reasons].sort()};
}

export function baseline(task,js,kern){
  requireThat(same(js,kern),'Baseline disagreement');
  const result=score(task,js);
  requireThat(result.reasons.includes('target')&&!result.regression,'Ineffective or conflicting target');
}

// Reconstruct the entire expected population, independently of incoming results.
export function manifest(study){
  validateEdits(study);
  const digest=hash(study);
  const rows=[];
  for(let repeat=0;repeat<study.repeats;repeat++){
    for(const {id:task,group,family,...t} of study.tasks){
      for(const mode of modes(t)){
        const id=hash([protocol,digest,task,repeat,mode]).slice(0,24);
        rows.push({id,task,group,family,mode,repeat});
      }
    }
  }
  return {protocol,digest,rows};
}

export function verdict(reason){
  requireThat(['access','declaration','state','INVALID','REQUEST'].includes(reason),'Unknown outcome');
  const invalid=reason==='INVALID'||reason==='REQUEST';
  return {success:false,regression:invalid?null:true,error:invalid?reason:'WRONG',reasons:invalid?[]:[reason]};
}

export function validVerdict(row){
  const {success,regression,error,reasons}=row;
  if(!Array.isArray(reasons)||new Set(reasons).size!==reasons.length||!reasons.every(x=>flags.includes(x)))return false;
  if(error==='INVALID'||error==='REQUEST')return success===false&&regression===null&&!reasons.length;
  if(error===null)return success===true&&regression===false&&!reasons.length;
  if(error!=='WRONG'||success!==false||typeof regression!=='boolean'||!reasons.length)return false;
  if(reasons.some(x=>['output','access','declaration'].includes(x)))return regression;
  return !regression||reasons.includes('state');
}

export function report(study,{protocol:version,digest,results}){
  const expected=manifest(study);
  requireThat(version===protocol&&digest===expected.digest,'Plan mismatch');
  requireThat(Array.isArray(results)&&results.length===expected.rows.length,'Incomplete plan');
  const byId=new Map(results.map(row=>[row.id,row]));
  requireThat(byId.size===results.length,'Duplicate attempt');
  const counts=Object.fromEntries(flags.map(k=>[k,0]));
  const rows=expected.rows.map(meta=>{
    const row=byId.get(meta.id);
    requireThat(row&&Object.entries(meta).every(([k,v])=>v===row[k]),'Unexpected attempt');
    requireThat(validVerdict(row),'Invalid verdict');
    for(const key of ['input','output','modelMs','judgeMs']){
      const n=row[key];
      requireThat(n===null||(Number.isSafeInteger(n)&&n>=0),'Invalid measurement');
    }
    for(const reason of row.reasons)counts[reason]++;
    return row;
  });
  // Omit answers, cases, programs and any additional input metadata.
  const aggregate=analyze({protocol,digest,kind:study.kind,results:rows});
  const safety=rows.filter(r=>r.regression===true||r.regression===null).length;
  return {...aggregate,attempts:rows.length,potentialHarms:safety,counts};
}
