// One command, local loopback only. No account or running service needed.
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createDemoServer } from './demo-server.mjs';
import { parse, compile, load, test } from '../src/kern.mjs';
import { createServices, withState } from '../src/host.mjs';
const read=async file=>parse(await readFile(new URL('../examples/'+file,import.meta.url),'utf8'));
const program=await read('monitor.kern.json');
const input=await read('monitor.input.json');
const report=test(program);
if(report.failed)throw Error('Tests fehlgeschlagen');
const binary=compile(program),vm=load(binary);
const dir=await mkdtemp(join(tmpdir(),'kern-monitor-')), file=join(dir,'monitor.state.json');
const server=createDemoServer();
try{
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const services=createServices({samples:{url:'http://127.0.0.1:'+server.address().port+'/samples'}});
  const runs=[];
  for(const thresholdMs of [input.thresholdMs,250]){
    const result=await withState(file,state=>vm.runAsync({thresholdMs},{services,state}));
    runs.push({thresholdMs,...result});
  }
  console.log(JSON.stringify({tests:report.passed,bytes:binary.length,runs},null,2));
}finally{
  server.close();
  await rm(dir,{recursive:true,force:true});
}
