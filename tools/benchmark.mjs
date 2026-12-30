import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {cpus,platform,release,arch} from 'node:os';
import assert from 'node:assert/strict';
import {parse,check,compile,load,run} from '../src/kern.mjs';

const read=(name,kind)=>parse(readFileSync(new URL('../examples/'+name+'.'+kind+'.json',import.meta.url),'utf8'));
function params(name){
  return [read(name,'input'),name==='monitor'?{mock:read(name,'mock')}:{}];
}
if(process.argv[2]==='--cold'){
  const [, , ,name,mode]=process.argv;
  const data=readFileSync(0),args=params(name);
  const result=mode==='binary'?load(data).run(...args):run(parse(data.toString()),...args);
  console.log(JSON.stringify({result,peakKiB:process.resourceUsage().maxRSS}));
}else{
  const stats=list=>{
    const sorted=list.toSorted((a,b)=>a-b);
    return [.25,.5,.75].map(q=>Number(sorted[Math.floor(q*sorted.length)].toFixed(2)));
  };
  const measure=f=>{
    for(let i=0;i<200;i++)f();
    return stats(Array.from({length:25},()=>{
      const start=performance.now();
      for(let j=0;j<200;j++)f();
      return (performance.now()-start)*1000/200;
    }));
  };
  const output={node:process.version,cpu:cpus()[0].model,platform:[platform(),release(),arch()],programs:{}};
  for(const name of ['sync','batch','monitor']){
    const program=read(name,'kern');
    delete program.tests;
    const text=JSON.stringify(program),binary=compile(program),args=params(name),vm=load(binary);
    const expected=run(program,...args);
    assert.deepEqual(vm.run(...args),expected);
    const cold={source:{ms:[],peakKiB:[]},binary:{ms:[],peakKiB:[]}};
    for(let i=0;i<9;i++){
      for(const mode of (i%2?['source','binary']:['binary','source'])){
        const start=performance.now();
        const child=spawnSync(process.execPath,[fileURLToPath(import.meta.url),'--cold',name,mode],
          {input:mode==='source'?text:binary});
        cold[mode].ms.push(performance.now()-start);
        assert.equal(child.status,0,child.stderr.toString());
        const {peakKiB,result}=JSON.parse(child.stdout);
        assert.deepEqual(result,expected);
        cold[mode].peakKiB.push(peakKiB);
      }
    }
    for(const times of Object.values(cold))for(const k of Object.keys(times))times[k]=stats(times[k]);
    const us={parse:measure(()=>parse(text)),check:measure(()=>check(program)),compile:measure(()=>compile(program)),
      load:measure(()=>load(binary)),source:measure(()=>run(program,...args)),prepared:measure(()=>vm.run(...args))};
    const delta=us.source[1]-us.prepared[1];
    const threshold=initial=>delta>0?Math.max(1,Math.floor(initial/delta)+1):null;
    output.programs[name]={bytes:[Buffer.byteLength(text),binary.length],cold,us,
      prebuilt:threshold(us.load[1]-us.parse[1]),local:threshold(us.load[1]+us.compile[1])};
  }
  console.log(JSON.stringify(output,null,2));
}
