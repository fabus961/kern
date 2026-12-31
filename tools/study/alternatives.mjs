// Public R-07 exercises. All three implementations use the same local host.
import {readFileSync} from 'node:fs';
import {compile,load} from '../../src/kern.mjs';

export const config=Object.freeze({upload:{limit:60,block:10},monitor:{display:'ge',count:'gt'}});
const comparisons={gt:(x,y)=>x>y,ge:(x,y)=>x>=y};

function upload(size,split,block){
  if(size<=0)return {mode:'reject',partCount:0};
  return split?{mode:'chunked',partCount:Math.ceil(size/block)}:{mode:'direct',partCount:1};
}
function monitor(list,threshold,state,show,count){
  const n=list.length;
  const avg=n?list.reduce((sum,x)=>sum+x,0)/n:0;
  return {out:{sampleCount:n,averageMs:avg,alert:n>0&&show(avg,threshold)},
    state:{runs:state.runs+1,alerts:state.alerts+Number(n>0&&count(avg,threshold))}};
}
function prepared(name){
  const program=JSON.parse(readFileSync(new URL('../../examples/'+name+'.kern.json',import.meta.url)));
  // A new specification uses an external immutable oracle, not the old example's tests.
  delete program.tests;
  if(name==='upload')program.let.chunked=['gt','$sizeMB',60];
  else{
    program.let.show=['ge','$averageMs','$thresholdMs'];
    program.let.display=['and','$hasData','$show'];
    program.out.alert='$display';
  }
  return load(compile(program));
}

export function implementation(name,method,settings=config){
  if(!['upload','monitor'].includes(name)||!['js','config','kern'].includes(method))throw Error('Unknown variant');
  if(method==='kern'){
    const vm=prepared(name);
    return async (input,state,services)=>{
      const result=await vm.runAsync(input,{state,services});
      return {out:result.out,state:result.state??{}};
    };
  }
  if(name==='upload'){
    if(method==='js')return async ({sizeMB})=>({out:upload(sizeMB,sizeMB>60,10),state:{}});
    const {limit,block}=settings.upload;
    if(!Number.isFinite(limit)||!Number.isFinite(block)||limit<=0||block<=0)throw Error('Invalid setting');
    return async ({sizeMB})=>({out:upload(sizeMB,sizeMB>limit,block),state:{}});
  }
  const {display,count}=settings.monitor;
  if(method==='config'&&(!Object.hasOwn(comparisons,display)||!Object.hasOwn(comparisons,count)))throw Error('Invalid comparator');
  const show=method==='js'?(a,b)=>a>=b:comparisons[display];
  const record=method==='js'?(a,b)=>a>b:comparisons[count];
  return async (input,state,services)=>{
    const response=await services.samples(input);
    return monitor(response.data.values,input.thresholdMs,state,show,record);
  };
}

// A rolled-back run never mutates the caller's saved state.
export async function step(solve,input,previous,values,{abort=false}={}){
  const reads=[];
  const samples=async request=>{
    reads.push({name:'samples',input:structuredClone(request)});
    return {data:{values:structuredClone(values)}};
  };
  const draft=await solve(structuredClone(input),structuredClone(previous),{samples});
  if(abort)return {committed:false,reads,state:structuredClone(previous)};
  return {committed:true,reads,...draft};
}
