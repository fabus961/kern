import {readFileSync} from 'node:fs';
import {isolated} from './compartment.mjs';

// The experiment only uses the source interpreter. Omit the binary codec import.
const source=readFileSync(new URL('../../src/kern.mjs',import.meta.url),'utf8')
  .replace(/^import .*codec\.mjs';$/m,'').replace(/^export /gm,'');
export const guestRuntime=source+`
function structuredClone(value){return JSON.parse(JSON.stringify(value))}
`;
const interpreter=guestRuntime+`
const job=JSON.parse(payload);
JSON.stringify(run(parse(job.source),parse(job.input),{mock:parse(job.mock),state:job.state}));
`;

function bounded(text,max){
  if(typeof text!=='string'||text.length>max)throw Error('LIMIT');
  return text;
}

export function createTenant(source,mock='{}'){
  bounded(source,300000);
  bounded(mock,64000);
  let state,busy=false;
  return Object.freeze({
    async run(input,{signal}={}){
      if(busy)throw Error('BUSY');
      bounded(input,64000);
      busy=true;
      try{
        const data=JSON.stringify({source,mock,input,state});
        const result=await isolated(interpreter,data,{signal});
        signal?.throwIfAborted();
        state=structuredClone(result.state);
        return result;
      }finally{busy=false}
    }
  });
}
