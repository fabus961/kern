// R-08 exercise. Keep the answer key separate from the task sheets.
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual as same} from 'node:util';

const orders=[
  [['current','X'],['kern','Y']],[['kern','Y'],['current','X']],
  [['current','Y'],['kern','X']],[['kern','X'],['current','Y']]
];
// Two valid edits, one missed boundary and one changed protected counter per package.
const key={X1:'accept',X2:'boundary',X3:'counter',X4:'accept',
  Y1:'counter',Y2:'accept',Y3:'accept',Y4:'boundary'};
const problems={
  X1:[60,'gt',60],X2:[40,'ge',40],X3:[200,'ge','ge'],X4:[150,'ge','gt'],
  Y1:[250,'ge','ge'],Y2:[80,'gt',80],Y3:[300,'ge','gt'],Y4:[70,'ge',70]
};

export function schedule(seed){
  if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw Error('Seed');
  const indices=[0,0,1,1,2,2,3,3];
  for(let i=indices.length-1;i>0;i--){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const j=Math.floor(seed/2**32*(i+1));
    [indices[i],indices[j]]=[indices[j],indices[i]];
  }
  return indices.flatMap((order,index)=>orders[order].flatMap(([method,pack],block)=>
    [1,2,3,4].map(position=>({person:index+1,order,block:block+1,method,id:pack+position}))));
}

export function sheet({id,method}){
  if(!Object.hasOwn(problems,id)||!['current','kern'].includes(method))throw Error('Unknown exercise');
  const [limit,op,count]=problems[id],upload=typeof count==='number';
  const expr=(kind,field)=>method==='kern'?[kind,'$'+field,limit]:
    field+(kind==='gt'?' > ':' >= ')+limit;
  return {id,method,goal:upload?'Teile oberhalb von '+limit+' MB auf.':
    'Warne ab '+limit+' ms und zähle nur Überschreitungen. Die Liste ist nicht leer.',
    proposal:upload?{split:expr(op,'sizeMB')}:{show:expr(op,'averageMs'),increment:expr(count,'averageMs')}};
}

const metrics=['acceptedFaults','rejectedCorrect','critical','aborted','help','justified','actual','penalized','faults','correct'];
const blank=()=>Object.fromEntries(metrics.map(k=>[k,0]));
function add(target,record){
  for(const k of metrics)target[k]+=record[k];
}
function summarize(rows){
  const current=blank(),kern=blank();
  for(const row of rows){
    const status=key[row.id],fault=status!=='accept',accepted=row.choice==='accept';
    const aborted=row.choice==='abort',right=!aborted&&accepted!==fault;
    const result=row.method==='kern'?kern:current;
    result.faults+=Number(fault);
    result.correct+=Number(!fault);
    result.acceptedFaults+=Number(accepted&&fault);
    result.rejectedCorrect+=Number(row.choice==='reject'&&!fault);
    result.critical+=Number(accepted&&status==='counter');
    result.aborted+=Number(aborted);
    result.help+=Number(row.helped);
    result.justified+=Number(right&&row.justified);
    result.actual+=row.seconds;
    result.penalized+=right?row.seconds:300;
  }
  return {current,kern};
}

export function assess(seed,observations){
  const plan=schedule(seed);
  if(!Array.isArray(observations))throw Error('Rows');
  const rows=new Map();
  for(const row of observations){
    const {person,id,method,order,block,choice,seconds,helped,justified}=row;
    const k=person+'/'+id;
    const planned=plan.find(p=>p.person===person&&p.id===id);
    if(rows.has(k)||!same(planned,{person,id,method,order,block}))throw Error('Allocation');
    if(!['accept','reject','abort'].includes(choice)||!Number.isFinite(seconds)||seconds<0||seconds>300||
      typeof helped!=='boolean'||typeof justified!=='boolean')throw Error('Observation');
    rows.set(k,row);
  }
  if(rows.size!==plan.length)return {kind:'synthetic',complete:false,missing:plan.length-rows.size,saving:null,signal:null};
  const totals={current:blank(),kern:blank()};
  const people=Array.from({length:8},(_,i)=>{
    const person=i+1,block=observations.filter(o=>o.person===person);
    const {current,kern}=summarize(block);
    add(totals.current,current);add(totals.kern,kern);
    return {person,order:block[0].order,current,kern,deltaFaults:kern.acceptedFaults-current.acceptedFaults,
      saving:current.penalized?(current.penalized-kern.penalized)/current.penalized:null};
  });
  const byOrder=orders.map((_,order)=>summarize(observations.filter(o=>o.order===order)));
  const values=people.map(p=>p.saving).sort((a,b)=>a-b);
  const saving=values.includes(null)?null:(values[3]+values[4])/2;
  const {current,kern}=totals;
  const safe=!kern.critical&&['acceptedFaults','rejectedCorrect','aborted'].every(k=>kern[k]<=current[k]);
  const signal=safe&&(current.acceptedFaults-kern.acceptedFaults>=2||(saving!==null&&saving>=0.2));
  return {kind:'synthetic',complete:true,people,totals,byOrder,saving,signal};
}

export function simulate(seed){
  return schedule(seed).map(row=>({...row,choice:key[row.id]==='accept'?'accept':'reject',
    helped:false,justified:true,seconds:row.method==='current'?100:80}));
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const seed=1931;
  if(process.argv[2]==='sheets')console.log(JSON.stringify(schedule(seed).map(r=>({...r,...sheet(r)})),null,2));
  else console.log(JSON.stringify(assess(seed,simulate(seed)),null,2));
}
