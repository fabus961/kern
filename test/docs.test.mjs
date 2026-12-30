import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,cpSync,writeFileSync,readFileSync,appendFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {checkText,checkSchema} from '../tools/docs.mjs';
import {read} from '../tools/build.mjs';
import {catalog} from '../src/kern.mjs';

test('Docs · Fehler bei nicht vorhandenem Link, defektem JSON und falschem Testergebnis',()=>{
  const text='[Verweis](../README.md)';
  assert.throws(()=>checkText(text,'docs/start.md',()=>{throw Error()}),/Linkziel fehlt/);
  assert.throws(()=>checkText('~~~json\n{\n~~~','x.md'),{code:'JSON'});
  const p={kern:1,in:{},let:{},out:{value:1},tests:[{in:{},out:{value:2}}]};
  assert.throws(()=>checkText('~~~json\n'+JSON.stringify(p)+'\n~~~','x.md'),/falsche Erwartungen/);
  assert.equal(checkText('~~~txt\n[nein](missing.md)\n~~~','x.md').links,0);
});

test('Docs · Abweichungen zwischen Operationskatalog und Schema werden erkannt',()=>{
  const schema=JSON.parse(read('kern.schema.json'));
  checkSchema(schema,catalog());
  schema.$defs.instruction.oneOf[0].minItems++;
  assert.throws(()=>checkSchema(schema,catalog()),/Anzahl der Argumente/);
});

test('Docs · schreibfreie Prüfung und reproduzierbare Reparatur in separater Arbeitskopie',t=>{
  const dir=mkdtempSync(join(tmpdir(),'kern-docs-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const root=fileURLToPath(new URL('../',import.meta.url));
  const targets=['AI.md','docs/ai/context.json','docs/ai/reference.md','Kern.html'];
  for(const name of ['src','tools','web','examples','cli.mjs','package.json','LICENSE','kern.schema.json','docs/ai/prompt.md',...targets]){
    cpSync(join(root,name),join(dir,name),{recursive:true,filter:path=>!path.endsWith('.md')||path.endsWith(name)});
  }
  // Provide the linked manuals without copying any private local files.
  for(const name of ['docs/ai/README.md','BYTECODE.md'])writeFileSync(join(dir,name),'# Handbuch\n');
  const before=targets.map(f=>readFileSync(join(dir,f),'utf8'));
  const invoke=arg=>spawnSync(process.execPath,['tools/docs.mjs',arg],{cwd:dir,encoding:'utf8',timeout:30000});
  appendFileSync(join(dir,'AI.md'),'falsch');
  const check=invoke('--check');
  assert.equal(check.status,1);
  assert.match(check.stderr,/AI.md/);
  assert.equal(readFileSync(join(dir,'AI.md'),'utf8'),before[0]+'falsch');
  for(let i=0;i<2;++i){
    const fixed=invoke('--write');
    assert.equal(fixed.status,0,fixed.stderr);
    assert.deepEqual(targets.map(f=>readFileSync(join(dir,f),'utf8')),before);
  }
  appendFileSync(join(dir,'docs/ai/prompt.md'),'\nErgänzung\n');
  const drift=invoke('--check');
  assert.equal(drift.status,1);
  assert.match(drift.stderr,/AI.md.*context.json.*Kern.html/);
});
