import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,mkdtempSync,rmSync,cpSync,writeFileSync,readFileSync,appendFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {checkText,checkSchema} from '../tools/docs.mjs';
import {read} from '../tools/build.mjs';
import {catalog} from '../src/kern.mjs';
import {assess,simulate} from '../tools/study/reviews.mjs';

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
  cpSync(join(root,'docs/users'),join(dir,'docs/users'),{recursive:true,filter:path=>path.endsWith('users')});
  // Provide the linked manuals without copying any private local files.
  for(const name of ['docs/ai/README.md','BYTECODE.md','docs/users/ledger.md','docs/users/vault.md'])writeFileSync(join(dir,name),'# Handbuch\n');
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
  for(const [name,invalid,pattern] of [
    ['docs/ai/reference.md','\nStale\n',/Veraltet.*docs\/ai\/reference.md/],
    ['docs/ai/README.md','\n~~~json\n{\n~~~\n',/docs\/ai\/README.md · /],
    ['docs/ai/README.md','\n[Ziel](missing.md)\n',/docs\/ai\/README.md · .*Linkziel fehlt/]
  ]){
    const path=join(dir,name);
    const original=readFileSync(path,'utf8');
    writeFileSync(path,original+invalid);
    const broken=invoke('--check');
    assert.equal(broken.status,1);
    assert.match(broken.stderr,pattern);
    assert.equal(readFileSync(path,'utf8'),original+invalid);
    writeFileSync(path,original);
  }
  for(let i=0;i<2;i++){
    for(const name of targets)rmSync(join(dir,name));
    const build=invoke('--write');
    assert.equal(build.status,0,build.stderr);
    assert.deepEqual(targets.map(f=>readFileSync(join(dir,f),'utf8')),before);
  }
  assert.equal(invoke('--check').status,0);
  appendFileSync(join(dir,'docs/ai/prompt.md'),'\nErgänzung\n');
  const drift=invoke('--check');
  assert.equal(drift.status,1);
  assert.match(drift.stderr,/AI.md.*context.json.*Kern.html/);
});

test('The AI contract and role directory expose the real package and all operating guides',()=>{
  const pkg=JSON.parse(read('package.json'));
  const ctx=JSON.parse(read('docs/ai/context.json'));
  assert.deepEqual(ctx.package,{
    name:pkg.name,
    bin:Object.keys(pkg.bin),
    imports:Object.keys(pkg.exports).map(key=>pkg.name+key.slice(1))
  });
  assert.ok(read('AI.md').includes('## Contract for Kern '+ctx.language));
  const root=new URL('../docs/roles/',import.meta.url);
  const folders=readdirSync(root,{withFileTypes:true}).filter(entry=>entry.isDirectory()).map(entry=>entry.name);
  const rows=[...read('docs/roles/README.md').matchAll(/^\| \[.+?\]\(([\w-]+)\/README\.md\) \| ([^|]+) \|/gm)];
  const links=rows.map(match=>match[1]);
  const assigned=new Set();
  for(const [,directory,ids] of rows){
    const guide=read('docs/roles/'+directory+'/README.md');
    assert.ok(guide.includes('**'+ids+'** ·'),directory+' assignments differ from the directory');
    for(const id of ids.split(', '))assigned.add(id);
  }
  const roadmap=new Set(read('ROADMAP.md').match(/\bR-\d+\b/g));
  assert.deepEqual([...roadmap].filter(id=>!assigned.has(id)),[],'Roadmap items without an owner');
  assert.deepEqual(links.sort(),folders.sort());
  for(const name of ['release','accessibility','privacy','operations'])assert.ok(links.includes(name));
  const procedure=read('docs/maintainers/README.md');
  for(const term of ['feat:', 'fix:', 'BREAKING CHANGE:', 'OIDC','kern-graph'])assert.ok(procedure.includes(term),term);
});

test('The review guide uses the denominators and rates of the synthetic exercise',()=>{
  const {totals}=assess(1931,simulate(1931));
  const guide=read('docs/decisions/rehearsals.md');
  for(const {decisions,faults} of [totals.current,totals.kern]){
    assert.ok(guide.includes('One false approval out of '+faults+' is '+100/faults+'%'));
    assert.ok(guide.includes('One interruption out of '+decisions+' is '+100/decisions+'%'));
  }
});

test('Key controls in the user manual match the English editor',()=>{
  const labels=JSON.parse(read('web/en.json'));
  const guide=read('docs/users/editor.md');
  for(const key of ['Datenfluss','Protokoll','Teilprogramm','KI-Prompt kopieren','Sprache & KI','Upload-Planer']){
    assert.ok(labels[key] && guide.includes('**'+labels[key]+'**'),key);
  }
});
