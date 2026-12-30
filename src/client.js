import {catalog,check,parse,diagnose,run} from './kern.mjs';

export {catalog};

function inspect(source,action){
  try{
    return {ok:true,value:action(parse(source))};
  }catch(error){
    if(error.name!=='KernError')throw error;
    return {ok:false,error:diagnose(source,error)};
  }
}

export function checkText(source){
  return inspect(source,p=>{
    const {inputs,outputs,tests}=check(p);
    return {inputs,outputs,tests};
  });
}

// Never forward arbitrary options to the host. This client has no service adapter.
export function evaluate(source,input,context={}){
  return inspect(source,p=>{
    const {out,steps,state}=run(p,input,{mock:context.mock,state:context.state});
    return {out,steps,...(state?{state}:{})};
  });
}
