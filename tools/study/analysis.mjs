import assert from 'node:assert/strict';

export const method={confidence:0.95,resamples:5000,seed:1931,qualityMargin:0.05,minSaving:0.2};
const widthFactor=2*Math.log(2/(1-method.confidence));
export const halfWidth=groups=>Math.sqrt(widthFactor/groups);
export const requiredGroups=Math.ceil(widthFactor/method.qualityMargin**2);
const comparisons=[['kern','js'],['full-patch','kern'],['slice-patch','full-patch']];
export function coverage(rows){
  const result=[];
  for(const [family,items] of groupBy(rows,r=>r.family)){
    for(const [left,right] of comparisons){
      const attempts=items.filter(row=>row.mode===left);
      if(!attempts.length)continue;
      const groups=new Set(attempts.map(row=>row.group)).size;
      result.push({family,left,right,pairs:attempts.length,groups,halfWidth:halfWidth(groups),
        missingGroups:Math.max(0,requiredGroups-groups)});
    }
  }
  return result;
}
const sum=items=>items.reduce((a,b)=>a+b,0);
const mean=items=>sum(items)/items.length;
const known=items=>items.every(x=>Number.isFinite(x)&&x>=0)?sum(items):null;
function groupBy(rows,key){
  const groups=new Map();
  for(const row of rows){
    const k=key(row);
    if(!groups.has(k))groups.set(k,[]);
    groups.get(k).push(row);
  }
  return groups;
}
function totals(rows){
  const solved=rows.filter(r=>r.success).length;
  const tokens=known(rows.flatMap(r=>[r.input,r.output]));
  const errors={};
  for(const code of ['INVALID','WRONG','REQUEST'])errors[code]=rows.filter(r=>r.error===code).length;
  return {attempts:rows.length,solved,errors,
    regressions:rows.filter(r=>r.regression===true).length,assessed:rows.filter(r=>r.regression!==null).length,
    tokens,tokensPerSuccess:tokens===null||!solved?null:tokens/solved,
    modelMs:known(rows.map(r=>r.modelMs)),judgeMs:known(rows.map(r=>r.judgeMs))};
}

// Draw entire families of related tasks together in both conditions.
function costInterval(blocks){
  if(blocks.length<2||blocks.some(pair=>pair.some(x=>x.tokens===null)))return null;
  let seed=method.seed;
  const ratios=[];
  for(let b=0;b<method.resamples;b++){
    let lt=0,rt=0,ls=0,rs=0;
    for(let i=0;i<blocks.length;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const [l,r]=blocks[Math.floor(seed/4294967296*blocks.length)];
      lt+=l.tokens;rt+=r.tokens;ls+=l.solved;rs+=r.solved;
    }
    // Never discard a sample merely because one side has no successes.
    if(!ls||!rs||!rt)return null;
    ratios.push(1-(lt/ls)/(rt/rs));
  }
  ratios.sort((a,b)=>a-b);
  return [ratios[Math.floor(.025*ratios.length)],ratios[Math.ceil(.975*ratios.length)-1]];
}

function compare(rows,left,right){
  const pairs=[...groupBy(rows,r=>r.task+'/'+r.repeat).values()].filter(g=>g.some(r=>r.mode===left));
  if(!pairs.length)return null;
  const subset=pairs.flatMap(group=>{
    const a=group.filter(r=>r.mode===left),b=group.filter(r=>r.mode===right);
    assert.ok(a.length===1&&b.length===1&&a[0].group===b[0].group,'Unpaired attempts');
    return [a[0],b[0]];
  });
  const stats=(list,mode)=>totals(list.filter(r=>r.mode===mode));
  const blocks=[...groupBy(subset,r=>r.group).values()].map(g=>[stats(g,left),stats(g,right)]);
  const difference=mean(blocks.map(([a,b])=>a.solved/a.attempts-b.solved/b.attempts));
  const margin=halfWidth(blocks.length);
  const a=stats(subset,left),b=stats(subset,right);
  return {left,right,groups:blocks.length,counts:{[left]:a,[right]:b},difference,
    qualityInterval:[Math.max(-1,difference-margin),Math.min(1,difference+margin)],
    tokenSaving:a.tokensPerSuccess!==null&&b.tokensPerSuccess>0?1-a.tokensPerSuccess/b.tokensPerSuccess:null,
    tokenSavingInterval:costInterval(blocks)};
}

export function analyze(metrics){
  const {results,...metadata}=metrics;
  const report={...metadata,method,comparisons:[]};
  const families=groupBy(results,r=>r.family);
  for(const [family,rows] of families){
    for(const [left,right] of comparisons){
      const result=compare(rows,left,right);
      if(result)report.comparisons.push({family,...result});
    }
  }
  return report;
}
