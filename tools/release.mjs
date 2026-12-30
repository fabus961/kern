// Check a tracked snapshot, never package the working tree.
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
      || /^(?:[A-Z_0-9-]+\.md|LICENSE|Kern\.html|package\.json|kern\.schema\.json|cli\.mjs|\.gitignore|\.editorconfig|\.gitattributes|\.githooks\/pre-commit|\.github\/[\w./-]+)$/.test(path);
    const privateFile=/(?:^|\/)\.env|(?:^|[/.])(?:state|session|private|services|credentials|secrets?|tokens?|keys?)(?:\.json|\/|$)/i.test(path);
    if(!/^100(644|755) /.test(mode)||!allowed||(privateFile&&path!=='examples/monitor.services.json'))
      throw Error('Archivpfad prüfen · '+path);
    paths.add(path);
  }
  for(const name of ['LICENSE','README.md','CHANGELOG.md','CONTRIBUTING.md','SECURITY.md','Kern.html',
    'examples/monitor.kern.json','test/compatibility.test.mjs','docs/users/README.md','src/kern.mjs'])
    assert.ok(paths.has(name),'Fehlt · '+name);
  return paths.size;
}

function prepare(destination){
  const cwd=new URL('../',import.meta.url);
  const git=(...args)=>execFileSync('git',args,{cwd,maxBuffer:32*1024*1024});
  const commit=git('rev-parse','HEAD').toString().trim();
  const files=checkPaths(git('ls-tree','-rz',commit).toString().split('\0').slice(0,-1));
  const archive=git('archive','--format=tar',commit);
  const dir=mkdtempSync(join(tmpdir(),'kern-release-'));
  try{
    execFileSync('tar',['-xf','-'],{cwd:dir,input:archive});
    const read=path=>readFileSync(join(dir,path),'utf8');
    const pkg=JSON.parse(read('package.json'));
    assert.equal(pkg.license,'MIT');
    assert.match(read('LICENSE'),/MIT License/);
    assert.deepEqual(JSON.parse(read('examples/monitor.services.json')),
      {samples:{url:'http://127.0.0.1:4387/samples'}});
    const node=(...args)=>execFileSync(process.execPath,args,{cwd:dir,encoding:'utf8'});
    assert.equal(node('cli.mjs','--version').trim(),pkg.version);
    node('tools/verify.mjs');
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
    return {commit,files,bytes:archive.length,package:pkg.version,language:JSON.parse(node('cli.mjs','ops')).kern,
      bytecode,state,node:process.version,platform:process.platform,os:release(),arch:process.arch};
  }finally{rmSync(dir,{recursive:true,force:true});}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)
  console.log(JSON.stringify(prepare(process.argv[2]),null,2));
