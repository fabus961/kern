import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDemoServer } from '../tools/demo-server.mjs';

const path = name => fileURLToPath(new URL('../' + name, import.meta.url));
const cli = path('cli.mjs');
const source = path('examples/monitor.kern.json');
const input = path('examples/monitor.input.json');
const mock = path('examples/monitor.mock.json');
const expected = { sampleCount: 3, averageMs: 240, alert: true };

async function workspace(t) {
  const dir = await mkdtemp(join(tmpdir(), 'kern CLI '));
  t.after(() => rm(dir, { recursive: true, force: true }));
  // The parent process must be free to serve HTTP requests while the CLI runs.
  async function invoke(args, failure = false, env = {}) {
    const child = spawn(process.execPath, [cli, ...args], {
      cwd: dir, env: {...process.env,...env}, stdio: ['ignore', 'pipe', 'pipe'], timeout: 10000
    });
    let stdout = '', stderr = '';
    child.stdout.setEncoding('utf8').on('data', text => { stdout += text; });
    child.stderr.setEncoding('utf8').on('data', text => { stderr += text; });
    const [exit, signal] = await once(child, 'close');
    assert.equal(signal, null, 'CLI stopped by signal ' + signal);
    if (failure) {
      assert.notEqual(exit, 0, stdout);
      assert.equal(stdout, '');
      const { error } = JSON.parse(stderr);
      assert.ok(error.code && error.message);
      assert.equal(typeof error.path, 'string');
      return error;
    }
    assert.equal(exit, 0, stderr);
    assert.equal(stderr, '');
    return JSON.parse(stdout);
  }
  return { dir, invoke };
}

test('CLI · compile, inspect, decompile and recompile the same executable bytes', async t => {
  const { dir, invoke } = await workspace(t);
  await invoke(['compile', source, 'monitor.kbc']);
  const bytes = await readFile(join(dir, 'monitor.kbc'));
  assert.equal(bytes.subarray(0, 4).toString(), 'KERN');
  const assembly = await invoke(['disasm', 'monitor.kbc']);
  assert.ok(assembly.code.some(line => line.id === 'mean' && line.op === 'div'));
  const decoded = await invoke(['decompile', 'monitor.kbc']);
  const { tests, ...executable } = JSON.parse(await readFile(source, 'utf8'));
  assert.ok(tests.length > 0);
  assert.deepEqual(decoded, executable);
  await writeFile(join(dir, 'decoded.json'), JSON.stringify(decoded));
  await invoke(['compile', 'decoded.json', 'again.kbc']);
  assert.deepEqual(await readFile(join(dir, 'again.kbc')), bytes);
});

test('CLI · offline mock, explicit service access and zero writes on missing configuration', async t => {
  const { dir, invoke } = await workspace(t);
  await invoke(['run', source, input, '--state', 'counter.json'], true);
  assert.deepEqual(await readdir(dir), []);
  const answer = await invoke(['run', source, input, '--trace', '--mock', mock]);
  assert.deepEqual(answer.out, expected);
  assert.deepEqual(answer.state, { runs: 1, alerts: 1 });
  assert.ok(answer.trace.some(node => node.id === 'averageMs' && node.value === 240));
  assert.deepEqual(await readdir(dir), []);
});

test('CLI · source and bytecode share state across processes, HTTP failure rolls back', async t => {
  const { dir, invoke } = await workspace(t);
  const server = createDemoServer();
  const requests = [];
  server.on('request', req => requests.push([req.method, req.url]));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => {
    server.close(resolve);
    server.closeAllConnections();
  }));
  const base = 'http://127.0.0.1:' + server.address().port;
  const config = route => writeFile(join(dir, 'services.json'),
    JSON.stringify({ samples: { url: base + route } }));
  const args = ['--state', 'counter.json', '--services', 'services.json'];
  const state = join(dir, 'counter.json');
  await config('/samples');
  await invoke(['compile', source, 'monitor.kbc']);
  const first = await invoke(['run', source, input, ...args]);
  assert.deepEqual(first.out, expected);
  assert.deepEqual(first.state, { runs: 1, alerts: 1 });
  assert.deepEqual(JSON.parse(await readFile(state, 'utf8')), { kernState: 1, value: first.state });

  const second = await invoke(['run', 'monitor.kbc', input, ...args]);
  assert.deepEqual(second.out, expected);
  assert.deepEqual(second.state, { runs: 2, alerts: 2 });
  const saved = await readFile(state);
  assert.deepEqual(JSON.parse(saved.toString()), { kernState: 1, value: second.state });

  await config('/missing');
  const failure = await invoke(['run', 'monitor.kbc', input, ...args], true);
  assert.equal(failure.code, 'SERVICE_HTTP');
  assert.deepEqual(await readFile(state), saved);
  assert.ok(!(await readdir(dir)).includes('counter.json.lock'));
  assert.deepEqual(requests, [['GET', '/samples'], ['GET', '/samples'], ['GET', '/missing']]);
});

test('K-05 · synthetische Marker in Anfrage, Trace, Zustand und Diagnosen',async t=>{
  const {invoke,dir}=await workspace(t);
  const token='ONLY_IN_HEADER',env={KERN_FAKE_BEARER:token};
  const seen=[];
  const server=createServer((req,res)=>{
    seen.push([req.headers.authorization,req.url]);
    if(seen.length===2)return res.end('invalid '+token);
    res.end(JSON.stringify({answer:'RESULT_MARKER',private:'RAW_RESPONSE_MARKER'}));
  });
  server.listen(0,'127.0.0.1');await once(server,'listening');
  t.after(()=>{server.closeAllConnections();server.close()});
  const config={remote:{url:'http://127.0.0.1:'+server.address().port,fields:['x'],tokenEnv:'KERN_FAKE_BEARER'}};
  const p={kern:1,in:{x:'str',other:'str'},api:{remote:{type:'str',path:['answer']}},
    state:{last:{type:'str',init:'STATE_MARKER',next:'$x'}},let:{},out:{value:'$remote'}};
  const args=['run',JSON.stringify(p),'{"x":"INPUT_MARKER","other":"UNUSED_MARKER"}',
    '--state','demo.state.json','--trace','--services',JSON.stringify(config)];
  const result=await invoke(args,false,env);
  assert.deepEqual(result.sources,{last:'STATE_MARKER',remote:'RESULT_MARKER'});
  const failure=await invoke(args,true,env);
  assert.equal(failure.code,'SERVICE_JSON');
  const bytes=await readFile(join(dir,'demo.state.json'),'utf8');
  assert.deepEqual(JSON.parse(bytes).value,{last:'INPUT_MARKER'});
  assert.deepEqual(seen,Array(2).fill(['Bearer '+token,'/?x=INPUT_MARKER']));
  assert.doesNotMatch(JSON.stringify({result,failure,bytes}),/ONLY_IN_HEADER|RAW_RESPONSE_MARKER|UNUSED_MARKER/);
  const bad=await invoke([...args.slice(0,-1),'{'+token],true,env);
  assert.doesNotMatch(JSON.stringify(bad),/ONLY_IN_HEADER/);
});
test('K-05 · fehlerhafter Patch meldet nur Testpfad und Anzahl',async t=>{
  const {invoke}=await workspace(t);
  const p={kern:1,in:{},let:{x:['concat','MARK','!']},out:{s:'$x'},tests:[{in:{},out:{s:'MARK!'}}]};
  const err=await invoke(['patch',JSON.stringify(p),JSON.stringify([{id:'x',was:p.let.x,set:['concat','MARK','?']}])],true);
  assert.equal(err.path,'/tests/0');
  assert.doesNotMatch(err.message,/MARK/);
});

test('K-07 · Plan zeigt beide Zweige ohne Anfragen, Pfade, Token oder Eingabewerte',async t=>{
  const {invoke}=await workspace(t);
  let requests=0;
  const server=createServer((req,res)=>{requests++;res.end('1')});
  server.listen(0,'127.0.0.1');await once(server,'listening');
  t.after(()=>{server.closeAllConnections();server.close()});
  const origin='http://127.0.0.1:'+server.address().port;
  const api={type:'num',path:[]};
  const source=JSON.stringify({kern:1,in:{id:'num'},api:{yes:api,no:api},
    let:{pick:['if',true,'$yes','$no']},out:{value:'$pick'}});
  const config={yes:{url:origin+'/private?key=hidden',tokenEnv:'KERN_NOT_SET'},
    no:{url:origin+'/also-private',fields:['id'],method:'POST'}};
  const plan=file=>['plan',file,'--services',JSON.stringify(config)];
  await invoke(['compile',source,'sample.kbc']);
  for(const file of [source,'sample.kbc'])assert.deepEqual(await invoke(plan(file)),[
    {name:'yes',method:'GET',origin,fields:[]},{name:'no',method:'POST',origin,fields:['id']}
  ]);
  assert.equal((await invoke(['plan',source],true)).code,'E_USAGE');
  config.no.fields=['absent'];
  assert.equal((await invoke(plan(source),true)).code,'SERVICE_CONFIG');
  delete config.no;
  assert.equal((await invoke(plan(source),true)).code,'SERVICE');
  assert.equal(requests,0);
});

test('K-08 · Vorprüfung, Migration einer Kopie, fremde Instanz und Rückweg',async t=>{
  const {dir,invoke}=await workspace(t);
  const old=join(dir,'old.json'),copy=join(dir,'new.json');
  const run=['run',source,input,'--mock',mock,'--state'];
  await invoke([...run,old]);
  const original=await readFile(old);
  const instance=['--instance','lab'];
  assert.deepEqual(await invoke(['state-check',source,old,...instance]),
    {sourceVersion:1,bound:false,compatible:true,copied:false});
  assert.deepEqual(await readdir(dir),['old.json']);
  assert.equal((await invoke([...run,old,...instance],true)).code,'STATE_LEGACY');
  await invoke(['state-migrate',source,old,copy,...instance]);
  const before=await readFile(copy);
  assert.equal(JSON.parse(before).kernState,2);
  assert.equal((await invoke(['state-migrate',source,old,copy,...instance],true)).code,'STATE_EXISTS');
  for(const args of [[],['--instance','other']])
    assert.equal((await invoke([...run,copy,...args],true)).code,'STATE_INSTANCE');
  const other=JSON.stringify({kern:1,in:{},let:{},out:{ok:true},state:{runs:{type:'bool',init:false,next:true}}});
  for(const file of [copy,old])assert.equal((await invoke(['state-check',other,file,...instance],true)).code,'STATE_SCHEMA');
  assert.deepEqual(await readFile(copy),before);
  assert.equal((await invoke([...run,copy,...instance])).state.runs,2);
  assert.deepEqual(await readFile(old),original);
  assert.equal((await invoke([...run,old])).state.runs,2);
});
