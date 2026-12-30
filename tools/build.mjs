import {readFileSync,writeFileSync} from 'node:fs';
import {check, test, run, parse, compile, load} from '../src/kern.mjs';
import assert from 'node:assert/strict';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8').replaceAll('\r\n','\n');
const data={};
for(const name of ['sync','upload','batch','latency','monitor']){
  const p=parse(read('examples/'+name+'.kern.json'));
  const input=parse(read('examples/'+name+'.input.json'));
  const mock=p.api?parse(read('examples/'+name+'.mock.json')):undefined;
  check(p);
  assert.deepEqual(run(p,input,{mock}),load(compile(p)).run(input,{mock}));
  if(test(p).failed) throw Error(name+' · Tests fehlgeschlagen');
  data[name]={p,input,mock};
}
const moduleText=(read('src/codec.mjs')+'\n'+read('src/kern.mjs'))
  .replace(/^import .* from '\.\/codec\.mjs';$/gm,'').replace(/^export /gm,'');
const html=read('web/index.html')
  .replace('/* STYLE */',()=>read('web/style.css'))
  .replace('/* RUNTIME */',()=>moduleText)
  .replace('/* DATA */',()=>JSON.stringify({examples:data,prompt:read('AI.md')}).replaceAll('<','\\u003c'))
  .replace('/* APP */',()=>read('web/app.js'));
writeFileSync(process.argv[2]||new URL('../Kern.html',import.meta.url),html);
