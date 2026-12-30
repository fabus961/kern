import {isDeepStrictEqual} from 'node:util';
import {isolated} from '../isolation/compartment.mjs';
import {guestRuntime} from '../isolation/service.mjs';

export async function collect(task,mode,raw){
  const inputs=task.cases.map(c=>c.input);
  if(mode==='js'){
    const script='const cases=JSON.parse(payload); const solve=(\n'+raw+'\n); JSON.stringify(cases.map(i=>solve(i.x)))';
    return isolated(script,JSON.stringify(inputs));
  }
  const code=guestRuntime+`
    const {inputs,base,edit,raw}=JSON.parse(payload);
    const proposal=parse(raw);
    const p=edit?patch(base,proposal):proposal;
    JSON.stringify(inputs.map(i=>run(p,i).out));`;
  return isolated(code,JSON.stringify({inputs,base:task.base?.program,edit:mode.endsWith('patch'),raw}));
}

// Only task, outputs and the reference cases reach the scoring function.
export function score(task,actual){
  if(!Array.isArray(actual)||actual.length!==task.cases.length)throw Error('RESULT');
  const regression=task.base?task.cases.some(({expected},i)=>actual[i]?.keep!==expected.keep):null;
  const success=task.cases.every(({expected},i)=>isDeepStrictEqual(actual[i],expected));
  return {success,regression,error:success?null:'WRONG'};
}
