import {readFileSync} from 'node:fs';
import {design} from './tasks.mjs';
import assert from 'node:assert/strict';

const data=name=>JSON.parse(readFileSync(new URL('../../docs/decisions/'+name+'.json',import.meta.url)));
const rows=data('pilot-full');
const patch=process.argv.includes('--patch');
if(patch)rows.push(...data('pilot-patches'));

const planned=design().filter(({mode})=>patch||!mode.endsWith('patch'));
assert.equal(rows.length,planned.length);
for(const {task,mode} of planned)assert.equal(rows.filter(r=>r.task===task.id&&r.mode===mode).length,1);
for(const mode of new Set(rows.map(r=>r.mode))){
  for(const family of ['number','list','all']){
    const group=rows.filter(r=>r.mode===mode&&(family==='all'||r.family===family)&&(patch?r.variant==='change':true));
    const sum=k=>group.every(r=>Number.isFinite(r[k]))?group.reduce((n,r)=>n+r[k],0):null;
    const ok=group.filter(r=>r.success).length;
    const tokens=sum('input')===null||sum('output')===null?null:sum('input')+sum('output');
    console.log([mode,family,group.length,ok,group.filter(r=>r.error==='INVALID').length,
      group.filter(r=>r.regression===true).length,group.filter(r=>r.regression!==null).length,
      sum('input'),sum('output'),ok&&tokens?tokens/ok:'—',sum('modelMs'),sum('judgeMs'),sum('totalMs')].join(' '));
  }
}
function compare(left,right){
  for(const family of ['number','list','all']){
    const pairs=rows.filter(r=>r.mode===left&&(family==='all'||r.family===family)).map(r=>{
      const other=rows.find(v=>v.task===r.task&&v.mode===right);
      return Number(r.success)-Number(other.success);
    });
    const delta=pairs.reduce((a,b)=>a+b)/pairs.length;
    const width=Math.sqrt(2*Math.log(40)/pairs.length);
    console.log(left,right,family,delta,Math.max(-1,delta-width),Math.min(1,delta+width));
  }
}
if(patch){compare('full-patch','kern');compare('slice-patch','full-patch')}
else compare('kern','js');
