import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {run} from '../../src/kern.mjs';
import {schedule,sheet,protocol,deadline} from './reviews.mjs';

// Compute both visible tests and the selectable equality probe ahead of time.
// The browser receives the same cases without grading keys or executable input.
export function preview(row){
  const {proposal}=sheet(row);
  const upload='split' in proposal;
  const field=upload?'sizeMB':'averageMs';
  const expr=Object.values(proposal)[0];
  const limit=Array.isArray(expr)?expr[2]:Number(expr.split(' ')[2]);
  const codes=Object.entries(proposal).map(([k,v])=>k+' = '+(Array.isArray(v)?JSON.stringify(v):v));
  const probes=[limit-1,limit,limit+1].map(value=>{
    let out;
    if(row.method==='kern'){
      const graph={kern:1,in:{[field]:'num'},let:proposal,
        out:Object.fromEntries(Object.keys(proposal).map(k=>[k,'$'+k]))};
      out=run(graph,{[field]:value}).out;
    }else{
      out={};
      for(const [k,line] of Object.entries(proposal)){
        const [name,op,n]=line.split(' ');
        if(name!==field||Number(n)!==limit||!['>','>='].includes(op))throw Error('Unsupported declaration');
        out[k]=op==='>'?value>limit:value>=limit;
      }
    }
    return {value,...out};
  });
  const tests=[probes[0],probes[2]].filter((probe,i)=>
    upload?probe.split===Boolean(i):probe.show===Boolean(i)&&probe.increment===Boolean(i)).length;
  return {upload,limit,probes,tests,code:codes.join('\n')};
}

export function renderReview(){
  const seed=1931,plan=schedule(seed);
  const tasks={};
  for(const method of ['kern','current']){
    const ids=['practice',...new Set(plan.map(r=>r.id))];
    tasks[method]=Object.fromEntries(ids.map(id=>[id,preview({id,method})]));
  }
  const data=JSON.stringify({seed,protocol,deadline,plan,tasks}).replaceAll('<','\\u003c');
  const read=name=>readFileSync(new URL(name,import.meta.url),'utf8').replaceAll('\r\n','\n');
  const html=read('review.html').replace('/*DATA*/',()=>data).replace('/*UI*/',()=>read('review-ui.js'));
  const script=html.match(/<script>([\s\S]+?)<\/script>/)[1];
  return html.replace('APP_HASH',createHash('sha256').update(script).digest('base64'));
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)process.stdout.write(renderReview());
