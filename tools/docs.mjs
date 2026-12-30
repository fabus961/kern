// Rebuild the model context directly from the VM, CLI, schema and public fixtures.
// Nothing here contacts external services. --check never writes to the checkout.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {dirname, relative, resolve, sep} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import * as vm from '../src/kern.mjs';
import * as modules from '../src/modules.mjs';
import * as client from '../src/client.js';
import * as host from '../src/host.mjs';
import {read, editorExamples, readExample, renderEditor} from './build.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const file = path => resolve(root, path);
const cli = (...args) => execFileSync(process.execPath, ['cli.mjs', ...args], {cwd:root, encoding:'utf8'}).trimEnd();
const code = str => '`' + str + '`';
const block = (str, lang='text') => ['```'+lang, str, '```'].join('\n');
const table = (headers, rows) => [headers, headers.map(()=>'---'), ...rows].map(row=>'| '+row.join(' | ')+' |').join('\n');
const note = '<!-- Generiert mit npm run docs:sync. Quellen und Pflege stehen in docs/ai/README.md. -->';

export function checkSchema(schema, catalog) {
  const d = schema.$defs;
  const limits = catalog.limits;
  assert.equal(schema.properties.kern.const, catalog.kern, 'Schema · Sprachversion');
  assert.deepEqual(d.type.enum, catalog.types, 'Schema · Typen');
  for(const [key,expected] of Object.entries({
    in:limits.inputs,out:limits.inputs,fn:limits.functions,state:limits.inputs,api:limits.api,let:limits.nodes
  })){
    const def = key==='let' ? d.nodes : schema.properties[key];
    assert.equal(def.maxProperties,expected,'Schema · '+key);
  }
  assert.equal(schema.properties.tests.maxItems,limits.tests,'Schema · Tests');
  const actual = {};
  for(const def of d.instruction.oneOf){
    const first = def.prefixItems[0];
    for(const op of first.enum ?? [first.const]){
      assert(!Object.hasOwn(actual,op),'Schema · doppelte Operation '+op);
      actual[op] = [def.minItems,def.maxItems];
    }
  }
  const expected = Object.fromEntries(Object.entries(catalog.ops).map(([op,sig])=>{
    const arity = sig.split(' -> ')[0].split(' ').length;
    return [op,op==='call'?[2,limits.inputs+2]:[arity+1,arity+1]];
  }));
  assert.deepEqual(actual, expected, 'Schema · Operationen und Anzahl der Argumente');
}

function collect() {
  const pkg=vm.parse(read('package.json')),schema=vm.parse(read('kern.schema.json'));
  const catalog=vm.catalog();
  checkSchema(schema,catalog);
  assert.equal(cli('--version'),pkg.version,'CLI-Version und package.json');
  assert.deepEqual(vm.parse(cli('ops')),catalog,'CLI und Laufzeit');
  const cases=editorExamples.map(name=>{
    const {p,input,mock}=readExample(name);
    const report=vm.test(p);
    assert(report.passed>0 && !report.failed, name+' · Tests fehlen oder scheitern');
    const binary=vm.compile(p),program='examples/'+name+'.kern.json';
    const value=vm.load(binary).run(input,{mock});
    const args=['run',program,'examples/'+name+'.input.json'];
    if(mock)args.push('--mock','examples/'+name+'.mock.json');
    assert.deepEqual(vm.parse(cli(...args)),value,'CLI-Beispiel '+name);
    return {name,program,command:'node cli.mjs '+args.join(' '),tests:report.passed,
      jsonBytes:Buffer.byteLength(JSON.stringify({...p,tests:undefined})),bytecodeBytes:binary.length,
      expected:value.out,...(value.state?{next:value.state}:{})};
  });
  const docPaths=['src/kern.mjs','src/codec.mjs','src/host.mjs','src/modules.mjs','src/client.js','src/client.d.ts','examples/batch.bundle.json','examples/batch.module.json','kern.schema.json','cli.mjs',
    'web/app.js','web/workspace.js','web/reference.js','web/launch.js','web/lessons.json','web/en.json','web/index.html','web/style.css','docs/ai/prompt.md','package.json','examples/operations.json',
    ...editorExamples.flatMap(name=>['kern','input','mock','patch'].map(kind=>'examples/'+name+'.'+kind+'.json').filter(p=>existsSync(file(p))))];
  const sources=Object.fromEntries(docPaths.map(path=>[path,createHash('sha256').update(read(path)).digest('hex')]));
  return {format:1,version:pkg.version,node:pkg.engines.node,license:pkg.license,
    language:catalog.kern,required:schema.required,optional:Object.keys(schema.properties).filter(k=>!schema.required.includes(k)),
    types:catalog.types,limits:catalog.limits,
    operations:Object.entries(catalog.ops).map(([name,signature],opcode)=>({opcode,name,signature})),
    exports:{runtime:Object.keys(vm).sort(),host:Object.keys(host).sort(),modules:Object.keys(modules).sort(),client:Object.keys(client).sort()},cli:cli('--help').split('\n'),
    examples:cases,paths:{prompt:'AI.md',guide:'docs/ai/README.md',schema:'kern.schema.json',
      handbook:'docs/users/README.md',decisions:'docs/decisions/README.md',roadmap:'ROADMAP.md',roles:'docs/roles/README.md'},
    sources};
}

export function artifacts() {
  const ctx=collect();
  const data=ctx.operations.map(x=>[x.opcode,code(x.name),code(x.signature)]);
  const prompt=[read('docs/ai/prompt.md').trimEnd(),
    '## Vertrag für Kern '+ctx.language,
    'Pflichtfelder sind '+ctx.required.join(', ')+'. Optional sind '+ctx.optional.join(', ')+'. Typen sind '+ctx.types.join(', ')+'.',
    'T und U stehen für abgeleitete Typen. fn steht für einen Funktionsnamen. Die Signaturen beschreiben die Argumente nach dem Operator.',
    block(ctx.operations.map(x=>x.name+' '+x.signature).join('\n')),
    'Obergrenzen der Laufzeit in JSON. inputs zählt Eingaben, API-Bindungen und Zustandsfelder gemeinsam. string und json zählen UTF-16-Codeeinheiten.',
    block(JSON.stringify(ctx.limits),'json')].join('\n\n')+'\n';
  const ref=['# Technische Referenz für Kern '+ctx.version,note,
    '[Anleitung](README.md) · [Maschinenlesbarer Kontext](context.json) · [Schema](../../kern.schema.json) · [Bytecode](../../BYTECODE.md)',
    '## Programmformat',
    'Pflichtfelder sind '+ctx.required.map(code).join(', ')+'. Optional sind '+ctx.optional.map(code).join(', ')+'.',
    'Die Reihenfolge der Typen und Operationen legt deren numerische Codes im Binärformat fest. T und U sind Typvariablen.',
    table(['Typcode','Typ'],ctx.types.map((t,i)=>[i,code(t)])),
    table(['Opcode','Name','Signatur'],data),
    '## Laufzeitgrenzen',
    'Die Eingabegrenze zählt auch Zustände und APIs. Textgrößen sind in UTF-16-Codeeinheiten angegeben. Das Schritt- und Datenbudget gilt gemeinsam für alle Tests eines Programms.',
    table(['Schlüssel','Grenze'],Object.entries(ctx.limits).map(([k,v])=>[code(k),v])),
    '## JavaScript',
    '[Laufzeit](../../src/kern.mjs) exportiert '+ctx.exports.runtime.map(code).join(', ')+'.',
    '[Node-Host](../../src/host.mjs) exportiert '+ctx.exports.host.map(code).join(', ')+'.',
    '[Module](../../src/modules.mjs) exportiert '+ctx.exports.modules.map(code).join(', ')+'.',
    '[Client](../../src/client.js) exportiert '+ctx.exports.client.map(code).join(', ')+'.',
    '## CLI',block(ctx.cli.join('\n')),
    '## Geprüfte Beispiele',
    'JSON-Größen gelten für kompakten UTF-8-Quelltext ohne Tests. Die Befehle verwenden lokale Testdaten. Die Tabelle zählt Bytes.',
    table(['Programm','Tests','JSON','Bytecode'],ctx.examples.map(x=>['['+x.name+'](../../'+x.program+')',x.tests,x.jsonBytes,x.bytecodeBytes])),
    ...ctx.examples.flatMap(x=>['### '+x.name,block(x.command,'sh'),block(JSON.stringify({out:x.expected,...(x.next?{state:x.next}:{})},null,2),'json')])
  ].join('\n\n')+'\n';
  return {'AI.md':prompt,'docs/ai/context.json':JSON.stringify(ctx,null,2)+'\n','docs/ai/reference.md':ref,'Kern.html':renderEditor(prompt)};
}

function files(dir) {
  const out=[];
  for(const entry of readdirSync(dir,{withFileTypes:true})){
    if(entry.name==='.git'||entry.name==='node_modules')continue;
    const path=resolve(dir,entry.name);
    if(entry.isDirectory()&&(dir!==root||['docs','.github'].includes(entry.name)))out.push(...files(path));
    else if(entry.isFile()&&entry.name.endsWith('.md'))out.push(relative(root,path).split(sep).join('/'));
  }
  return out.sort();
}
function slug(s){
  return s.toLowerCase().trim().replace(/[^\p{L}\p{M}\p{N}\s_-]/gu,'').replace(/ /g,'-');
}
export function checkText(text,path,load=p=>read(p)) {
  const lines=text.split('\n');
  let active=null, links=0, snippets=0;
  for(const [i,line] of lines.entries()){
    if(active){
      if(line.trim()===active.marker){
        if(['json','kern'].includes(active.lang)){
          const value=vm.parse(active.lines.join('\n'));
          if(active.lang==='kern'||value?.kern===1){
            const result=vm.test(value);
            assert.equal(result.failed,0,'Beispiel ab Zeile '+active.first+' hat falsche Erwartungen');
            vm.load(vm.compile(value));
          }
          snippets++;
        }
        active=null;
      }else active.lines.push(line);
      continue;
    }
    const start=line.match(/^\s*(`{3,}|~{3,})(\w*)\s*$/);
    if(start){active={marker:start[1],lang:start[2],lines:[],first:i+1};continue}
    const prose=line.replace(/`[^`]*`/g,'');
    for(const m of prose.matchAll(/\[[^\]]*\]\(([^\s)]+)\)/g)){
      const href=m[1];
      if(/^(https?:|mailto:)/.test(href))continue;
      const [address,fragment]=decodeURIComponent(href).split('#');
      const target=address?relative(root,resolve(dirname(file(path)),address)).split(sep).join('/'):path;
      assert(!target.startsWith('..')&&!address.startsWith('/'),'Ungültiges Linkziel '+href);
      let body;
      try{body=load(target)}catch{throw Error('Zeile '+(i+1)+' · Linkziel fehlt '+href)}
      if(fragment&&target.endsWith('.md')){
        const heads=[...body.matchAll(/^#{1,6}\s+(.+)$/gm)].map(x=>slug(x[1]));
        assert(heads.includes(fragment),'Zeile '+(i+1)+' · Sprungziel fehlt '+href);
      }
      links++;
    }
  }
  assert(!active,'Offener Codeblock ab Zeile '+active?.first);
  return {links,snippets};
}

export function sync(write=false) {
  const outputs=artifacts(), diff=[];
  for(const [path,content] of Object.entries(outputs)){
    if(!existsSync(file(path))||readFileSync(file(path),'utf8')!==content)diff.push(path);
  }
  if(write)for(const path of diff)writeFileSync(file(path),outputs[path]);
  const problems=[];
  if(!write&&diff.length)problems.push('Veraltet oder fehlend · '+diff.join(', ')+' · npm run docs:sync');
  const paths=files(root);
  let links=0,snippets=0;
  for(const path of paths){
    try{
      const result=checkText(read(path),path);
      links+=result.links; snippets+=result.snippets;
    } catch(e){problems.push(path+' · '+e.message)}
  }
  if(problems.length)throw Error(problems.join('\n'));
  console.log('Dokumentation · '+paths.length+' Seiten · '+links+' lokale Links · '+snippets+' JSON-Beispiele · '+(write?diff.length+' Dateien aktualisiert':'aktuell'));
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  try{
    if(!['--check','--write'].includes(process.argv[2]))throw Error('tools/docs.mjs --check | --write');
    sync(process.argv[2]==='--write');
  }catch(e){console.error(e.message);process.exitCode=1}
}
