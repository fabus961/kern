// A deliberately small independent model: bounded integers and numeric lists.
import {isDeepStrictEqual} from 'node:util';
import {pathToFileURL} from 'node:url';
import {check,run,load,compile} from '../src/kern.mjs';

export function generate(seed) {
  if(!Number.isInteger(seed)||seed<0||seed>0xffffffff) throw Error('Generator · uint32 erwartet');
  let s=seed;
  const pick=n=>((s=(Math.imul(s,1664525)+1013904223)>>>0)>>>8)%n;
  const nodes={sum:['sum','$xs'],count:['len','$xs'],base:['add','$prev','$sum']};
  const pool=['$sum','$count','$base','$prev'];
  const any=()=>pool[pick(pool.length)];
  const count=2+pick(7);
  for(let i=0;i<count;i++){
    nodes['v'+i]=[['sub','add'][pick(2)],any(),pick(2)?any():pick(11)-5];
    pool.push('$v'+i);
  }
  nodes.above=['gt',pool.at(-1),pick(9)-4];
  nodes.choose=['if','$above',pool.at(-1),'$base'];
  nodes.total=['sub','$choose','$count'];
  const p={kern:1,in:{xs:'num[]'},state:{prev:{type:'num',init:pick(11)-5,next:'$choose'}},
    let:nodes,out:{value:'$choose',adjusted:'$total',shared:'$base'}};
  const inputs=[[],Array.from({length:1+pick(6)},()=>pick(13)-6),[pick(5)]].map(xs=>({xs}));
  return {p,inputs};
}

export function oracle(p,input,state){
  const values={...input,...state};
  function read(v){
    if(typeof v!=='string')return v;
    const id=v.slice(1);
    if(Object.hasOwn(values,id))return values[id];
    const [op,x,y,z]=p.let[id];
    const a=read(x);
    switch(op){
      case 'add':return a+read(y);
      case 'sub':return a-read(y);
      case 'gt':return a>read(y);
      case 'if':return read(a?y:z);
      case 'len':return a.length;
      case 'sum':{let total=0; for(const item of a)total+=item;return total;}
      default:throw Error('Generator · unbekannte Operation '+op);
    }
  }
  return {out:Object.fromEntries(Object.entries(p.out).map(([k,v])=>[k,read(v)])),
    state:{prev:read(p.state.prev.next)}};
}

function compare(p,input,state,target){
  const expected=oracle(p,input,state);
  let actual;
  try {
    const {out,state:next}=target(p,input,state);
    actual={out,state:next};
  } catch(e){actual={error:e.code??e.name,path:e.path};}
  if(!isDeepStrictEqual(actual,expected))return {expected,actual};
}

const targets={
  source:(p,input,state)=>run(p,input,{state}),
  bytecode:(p,input,state)=>load(compile(p)).run(input,{state})
};
export function probe(seed, engines=targets, generator=generate){
  let p,inputs;
  try{
    ({p,inputs}=generator(seed));
    check(p);
  }catch(e){throw Error('Generator · seed '+seed+' · '+e.message,{cause:e});}
  let state={prev:p.state.prev.init};
  for(const [step,input] of inputs.entries()){
    for(const [engine,target] of Object.entries(engines)){
      let delta=compare(p,input,state,target);
      if(!delta)continue;
      // Preserve a valid, failing program while dropping outputs and unused nodes.
      let graph=structuredClone(p);
      for(const field of ['out','let']){
        for(const id of Object.keys(graph[field]).reverse()){
          const smaller=structuredClone(graph);
          delete smaller[field][id];
          try{check(smaller);}catch{continue;}
          const diff=compare(smaller,input,state,target);
          if(diff){graph=smaller;delta=diff;}
        }
      }
      return {seed,step,engine,graph,input,state,...delta,replay:'node tools/graph-check.mjs '+seed};
    }
    state=oracle(p,input,state).state;
  }
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const seed=Number(process.argv[2]);
  const failure=probe(seed);
  console.log(JSON.stringify(failure??{seed,ok:true},null,2));
  if(failure)process.exitCode=1;
}
