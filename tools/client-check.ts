import {catalog,checkText,evaluate,type Diagnostic} from 'kern-local/client';

export function preview(source:string){
  const checked=checkText(source);
  if(!checked.ok){
    const error: Diagnostic=checked.error;
    return {path:error.path,offset:error.location?.offset};
  }
  const result=evaluate(source,{x:2});
  if(!result.ok)return result.error.message;
  return {signature:catalog().ops.round,answer:result.value.out.answer};
}

// @ts-expect-error Kern lists are homogeneous.
evaluate('{}',{x:[true,2]});
// @ts-expect-error The client exposes no capability to make network requests.
evaluate('{}',{},{services:{}});
