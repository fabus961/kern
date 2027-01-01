// Check a tracked snapshot, never package the working tree.
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir,release} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

export function checkPaths(entries){
  const paths=new Set();
  for(const entry of entries){
    const [mode,path]=entry.split('\t');
    const allowed=['tools/isolation/Dockerfile','tools/isolation/Dockerfile.dockerignore'].includes(path)||/^(?:docs|examples|test|src|tools|web)\/[\w./-]+\.(?:md|mjs|js|ts|json|html|css|svg|jpg|py|txt)$/.test(path)
      || /^(?:[A-Z_0-9-]+\.md|LICENSE|Kern\.html|package(?:-lock)?\.json|kern\.schema\.json|cli\.mjs|\.gitignore|\.editorconfig|\.gitattributes|\.githooks\/pre-commit|\.github\/[\w./-]+)$/.test(path);
    const privateFile=/(?:^|\/)\.env|(?:^|[/.])(?:state|session|workspace|private|services|credentials|secrets?|tokens?|keys?)(?:\.json|\/|$)/i.test(path);
    const privateStudy=/(?:^|\/)(?:requests|responses|node_modules|__pycache__)(?:\/|$)|(?:^|\/)(?:frozen|metrics|report|studie|pruefblatt|geprueft|operator\.private|run-\d+)\.json$/i.test(path);
    if(!/^100(644|755) /.test(mode)||!allowed||privateStudy||(privateFile&&path!=='examples/monitor.services.json'))
      throw Error('Archivpfad prüfen · '+path);
    paths.add(path);
  }
  for(const name of ['LICENSE','README.md','CHANGELOG.md','CONTRIBUTING.md','SECURITY.md','Kern.html',
    'tools/ledger.lock.json','tools/ledger-sync.mjs','tools/vault-integration.mjs','docs/users/vault.md','src/vault.mjs','src/vault-cost.mjs','src/vault-cli.mjs','src/ledger.mjs','src/ledger-cli.mjs','src/ledger-core.mjs','web/ledger.js','docs/users/ledger.md',
    'src/kern_vm.py','src/client.js','src/client.d.ts','src/modules.mjs','examples/batch.bundle.json',
    'tools/isolation/Dockerfile','tools/isolation/Dockerfile.dockerignore','tools/isolation/batch.mjs',
    'tools/typecheck/package-lock.json','tools/client-check.ts','test/fixtures/kern-1.0.json',
    'tools/browser/package-lock.json','tools/isolation/package-lock.json',
    'examples/monitor.kern.json','test/compatibility.test.mjs','docs/users/README.md','src/kern.mjs'])
    assert.ok(paths.has(name),'Fehlt · '+name);
  return paths.size;
}

export function checkLock(lock){
  assert.equal(lock.lockfileVersion,3);
  const packages=Object.entries(lock.packages).filter(([name])=>name);
  assert.ok(packages.length);
  const licenses=new Set();
  for(const [name,item] of packages){
    const url=new URL(item.resolved);
    assert.ok(url.origin==='https://registry.npmjs.org'&&!url.password&&!url.username&&!url.search&&!url.hash,name);
    assert.match(item.integrity,/^sha512-[A-Za-z0-9+/]{86}==$/,name);
    assert.ok(item.license,name);
    licenses.add(item.license);
  }
  return {packages:packages.length,licenses:[...licenses].sort()};
}

export function completeSuite(tap){
  const count=label=>{
    const value=tap.match(new RegExp('^# '+label+' (\\d+)$','m'));
    assert.ok(value,'Missing TAP summary: '+label);
    return Number(value[1]);
  };
  const tests=count('tests');
  assert.ok(tests>0);
  for(const field of ['skipped','cancelled','todo','fail'])assert.equal(count(field),0,field);
  assert.equal(count('pass'),tests);
  return tests;
}

function prepare(destination){
  const cwd=new URL('../',import.meta.url);
  const git=(...args)=>execFileSync('git',args,{cwd,maxBuffer:32*1024*1024});
  const commit=git('rev-parse','HEAD').toString().trim();
  const files=checkPaths(git('ls-tree','-rz',commit).toString().split('\0').slice(0,-1));
  const archive=git('archive','--format=tar',commit);
  const sha256=createHash('sha256').update(archive).digest('hex');
  assert.deepEqual(archive,git('archive','--format=tar',commit));
  const dir=mkdtempSync(join(tmpdir(),'kern-release-'));
  try{
    execFileSync('tar',['-xf','-'],{cwd:dir,input:archive});
    const read=path=>readFileSync(join(dir,path),'utf8');
    const pkg=JSON.parse(read('package.json'));
    assert.equal(pkg.license,'MIT');
    assert.equal(pkg.private,true);
    if (Object.keys(pkg.dependencies || {}).length) {
      checkLock(JSON.parse(read('package-lock.json')))
      execFileSync('npm',['ci','--offline','--ignore-scripts','--no-audit','--no-fund'],{cwd:dir})
    }
    const dependencies=Object.fromEntries(['browser','isolation','typecheck'].map(name=>
      [name,checkLock(JSON.parse(read('tools/'+name+'/package-lock.json')))]));
    for(const entry of Object.values(pkg.exports)){
      for(const path of typeof entry==='string'?[entry]:Object.values(entry))assert.ok(read(path).length);
    }
    assert.match(read('LICENSE'),/MIT License/);
    assert.deepEqual(JSON.parse(read('examples/monitor.services.json')),
      {samples:{url:'http://127.0.0.1:4387/samples'}});
    const node=(...args)=>execFileSync(process.execPath,args,{cwd:dir,encoding:'utf8'});
    assert.equal(node('cli.mjs','--version').trim(),pkg.version);
    node('tools/ledger-sync.mjs','--check');
    node('tools/docs.mjs','--check');
    const tests=completeSuite(node('--test','--test-reporter=tap'));
    const python=execFileSync('python3',['--version'],{cwd:dir,encoding:'utf8'}).trim();
    const linked=JSON.parse(node('cli.mjs','link','examples/batch.bundle.json'));
    assert.equal(JSON.parse(node('cli.mjs','test',JSON.stringify(linked))).passed,4);
    const demo=JSON.parse(node('tools/demo.mjs'));
    assert.deepEqual(demo.runs.at(-1).state,{runs:2,alerts:1});
    const source='examples/monitor.kern.json';
    node('cli.mjs','compile',source,'probe.kbc');
    node('cli.mjs','run','probe.kbc','examples/monitor.input.json','--mock','examples/monitor.mock.json','--state','probe.state.json');
    const bytecode=readFileSync(join(dir,'probe.kbc'))[4];
    const state=[JSON.parse(read('probe.state.json')).kernState];
    node('cli.mjs','state-migrate',source,'probe.state.json','copy.state.json','--instance','demo');
    state.push(JSON.parse(read('copy.state.json')).kernState);
    if(destination)writeFileSync(destination,archive,{flag:'wx',mode:0o600});
    return {commit,tests,python,files,bytes:archive.length,sha256,dependencies,package:pkg.version,language:JSON.parse(node('cli.mjs','ops')).kern,
      bytecode,state,node:process.version,platform:process.platform,os:release(),arch:process.arch};
  }finally{rmSync(dir,{recursive:true,force:true});}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)
  console.log(JSON.stringify(prepare(process.argv[2]),null,2));
