import {slice} from '../../src/kern.mjs';
export const model='qwen3.5:4b';
export const digest='ff544017a06cdf40bf2203bbcf68c0848e90c09e541996d236d59fed8e60f6de';
export const options={temperature:0,seed:1931,num_predict:512,num_ctx:4096};

function task(id,inputs,goal,rows,base){
  const cases=rows.map(([x,answer,keep])=>({input:{x},expected:{answer,...(base?{keep}:{})}}));
  const variant=base?'change':'new';
  return {id,group:inputs.endsWith('[]')?'list':'number',inputs,goal,cases,variant,base};
}
function original(type,rule,keep,js){
  return {js,program:{kern:1,in:{x:type},let:{...keep,rule},out:{answer:'$rule',keep:'$stable'}}};
}
export const tasks=[
  task('A','num','Return answer=true exactly when x is at least 17.',[[17,true],[16.5,false],[18,true],[-2,false]]),
  task('B','num','Return answer equal to x clamped into the closed interval [2,9].',[[-4,2],[2,2],[5,5],[9,9],[10,9]]),
  task('C','num[]','Return answer equal to the sum of all elements of x, zero for an empty list.',[[[],0],[[4,-5],-1],[[1,2,3],6],[[0],0]]),
  task('D','num[]','Return answer=true exactly when x has an odd number of elements.',[[[],false],[[4],true],[[0,0],false],[[2,4,6],true]]),
  task('E','num','Change answer to x strictly greater than 42.',[[42,false,84],[43,true,86],[41,false,82],[-1,false,-2]],
    original('num',['ge','$x',42],{stable:['mul','$x',2]},'x=>({answer:x>=42,keep:x*2})')),
  task('F','num','Change answer to the smaller of x and 12.',[[20,12,20],[12,12,12],[0,0,0],[-7,-7,7]],
    original('num',['max','$x',12],{stable:['abs','$x']},'x=>({answer:Math.max(x,12),keep:Math.abs(x)})')),
  task('G','num[]','Change answer to the sum of x, zero when empty.',[[[],0,true],[[2,3],5,false],[[0],0,false],[[-1,1],0,false]],
    original('num[]',['len','$x'],{size:['len','$x'],stable:['eq','$size',0]},'x=>({answer:x.length,keep:x.length===0})')),
  task('H','num[]','Change answer to the number of elements of x.',[[[],0,0],[[10],1,100],[[-5,2],2,9],[[1,1,1],3,9]],
    original('num[]',['sum','$x'],{total:['sum','$x'],stable:['mul','$total','$total']},'x=>({answer:x.reduce((a,b)=>a+b,0),keep:x.reduce((a,b)=>a+b,0)**2})'))
];

const reference='Kern 1 JSON uses {"kern":1,"in":{"x":"num"},"let":{"a":["add","$x",1]},"out":{"answer":"$a"}}. Use the specified type for x. Flat named nodes only. References start with $. Operations add sub mul div mod min max ge gt le lt eq ne take two arguments. Unary abs len sum. len counts list elements. sum adds list elements. No nested expressions.';
export function prompt(t,mode){
  const js=mode==='js',edit=mode.endsWith('patch');
  const contract=js?'Return one JavaScript arrow function expression x=>({answer:...}) using the input value directly.':
    reference+' '+(edit?'Return only a JSON array of replacements [{"id":"nodeName","was":["oldOp","$x",1],"set":["newOp","$x",1]}] using exact old instructions.':'Return one complete Kern JSON program.');
  const given=!t.base?'':js?t.base.js:JSON.stringify(mode==='slice-patch'?slice(t.base.program,'answer'):t.base.program);
  return [contract,'Input x has type '+t.inputs+'. '+t.goal,
    t.base?'Preserve all other outputs. Starting code: '+given:'',
    'No markdown, prose or tests.'].filter(Boolean).join('\n');
}
export function design(){
  let state=1931;
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  return tasks.flatMap(task=>{
    const modes=['js','kern',...(task.base?['full-patch','slice-patch']:[])];
    for(let i=modes.length-1;i>0;i--){
      const j=Math.floor(random()*(i+1));
      [modes[i],modes[j]]=[modes[j],modes[i]];
    }
    return modes.map(mode=>({task,mode}));
  });
}
