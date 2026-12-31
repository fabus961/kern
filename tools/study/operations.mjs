// R-11. Artificial paired work log over two calendar weeks. No production data.
import assert from 'node:assert/strict';
import {scenarios} from './scenarios.mjs';

const days=[1,2,3,4,5,8,9,10,11,12];
const methods=['current','kern'];
const fields=['change','review','questions','rework','rollback'];
const assumptions={monthly:20,setupHours:12,setupOther:0,extraFixed:60,hourly:60,maxMonths:12};

export function exampleLog(){
  return days.flatMap(day=>methods.map(method=>{
    const kern=method==='kern';
    return {day,method,completed:true,change:kern?8:13,review:2,
      questions:day===1&&kern?4:0,rework:day===9?10:0,rollback:day===9&&kern?6:0};
  }));
}

export function project(log){
  assert.ok(Array.isArray(log)&&log.length===days.length*2,'Incomplete log');
  const summary={};
  for(const method of methods){
    const rows=days.map(day=>{
      const matches=log.filter(r=>r.day===day&&r.method===method);
      assert.equal(matches.length,1,'Missing or duplicate day');
      const [row]=matches;
      assert.ok(row.completed===true,'Unresolved change');
      for(const field of fields)assert.ok(Number.isInteger(row[field])&&row[field]>=0,'Missing minutes');
      const minutes=fields.reduce((n,k)=>n+row[k],0);
      assert.ok(minutes>0&&minutes<=1440,'Minutes outside one day');
      return {...row,minutes};
    });
    const sum=k=>rows.reduce((n,r)=>n+r[k],0);
    const unaided=rows.slice(1).find(r=>r.questions===0);
    summary[method]={changes:rows.length,totalMinutes:sum('minutes'),questions:sum('questions'),
      rework:sum('rework'),rollback:sum('rollback'),firstUnaidedRepeat:unaided?.minutes??null};
  }
  const rate=key=>({minutes:summary[key].totalMinutes/summary[key].changes,other:0});
  const projections=scenarios({...assumptions,current:rate('current'),kern:rate('kern')})
    .map(row=>({...row,withinLimit:row.months!==null&&row.months<=assumptions.maxMonths}));
  return {kind:'synthetic',calendarDays:14,assumptions:{...assumptions},summary,projections};
}
