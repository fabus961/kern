import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { createServices, withState, inspectState } from '../src/host.mjs';

async function server(t, handler) {
  const local = createServer(handler);
  local.listen(0, '127.0.0.1');
  await once(local, 'listening');
  t.after(() => new Promise(resolve => {
    local.close(resolve);
    local.closeAllConnections();
  }));
  return 'http://127.0.0.1:' + local.address().port;
}
async function stateFile(t) {
  const dir = await mkdtemp(join(tmpdir(), 'kern host '));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return { dir, file: join(dir, 'counter.json') };
}

test('host · validate fixed destinations, method, field allowlist and timeouts up front', () => {
  const url = 'https://example.invalid/path';
  for (const pos of [url, 'http://localhost:9000', 'http://[::1]:80/', 'http://127.0.0.1']) {
    assert.equal(typeof createServices({ api: { url: pos } }).api, 'function');
  }
  for (const bad of [
    {}, { url: 'http://example.invalid' }, { url: '//localhost/' }, { url: 'file:///a' },
    { url: 'http://127.1' }, { url: 'http://2130706433' }, { url: 'http://localhost.invalid' },
    { url: 'https://user:PASS@example.invalid/' }, { url: 'https://@example.invalid/' },
    { url: 'https://x#fragment' }, { url: 'http://localhost\\@example.invalid' },
    { url, method: 'PUT' }, { url, tokenEnv: 'bad-name' }, { url, fields: ['x', 'x'] },
    { url, timeoutMs: 0 }, { url, timeoutMs: 60001 }, { url, timeoutMs: 1.5 },
    { url, headers: {} }, { url, fields: ['__proto__'] }, { url, fields: 'x' }
  ]) {
    assert.throws(() => createServices({ svc: bad }), { code: 'SERVICE_CONFIG' });
  }
  assert.throws(() => createServices({ constructor: { url } }), { code: 'SERVICE_CONFIG' });
});

test('host · explicit GET and POST fields only, config snapshot, token read from environment', async t => {
  const base = await server(t, async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const url = new URL(req.url, 'http://localhost');
    res.end(JSON.stringify({
      params: Object.fromEntries(url.searchParams), method: req.method,
      body: chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : null,
      authorized: req.headers.authorization === 'Bearer demoToken'
    }));
  });
  const env = 'KERN_TEST_API_' + process.pid;
  t.after(() => { delete process.env[env]; });
  const url = base + '/sample?fixed=1';
  const config = {
    plain: { url }, post: { url, method: 'POST' }, get: { url, fields: ['x', 'n'] },
    auth: { url, fields: ['values', 'n'], tokenEnv: env, method: 'POST' }
  };
  const clients = createServices(config);
  config.get.url = 'http://example.invalid/';
  config.get.fields.push('secret');
  const input = { x: 'a/b ?&=+#ü', n: 9, secret: 'private', values: [2, 4], url: 'ignored' };
  const empty = { params: { fixed: '1' }, method: 'GET', body: null, authorized: false };
  assert.deepEqual(await clients.plain(input), empty);
  assert.deepEqual(await clients.post(input), { ...empty, method: 'POST', body: {} });
  assert.deepEqual(await clients.get(input), { ...empty, params: { fixed: '1', x: input.x, n: '9' } });
  await assert.rejects(clients.get({}), { code: 'SERVICE_INPUT' });
  await assert.rejects(clients.auth(input), { code: 'SERVICE_AUTH' });
  process.env[env] = 'demoToken';
  assert.deepEqual(await clients.auth(input), {
    ...empty, method: 'POST', body: { values: [2, 4], n: 9 }, authorized: true
  });
});

test('host · no redirects or retries, sanitize transport and parse errors', async t => {
  const calls = [];
  const base = await server(t, (req, res) => {
    calls.push(req.url.split('?')[0]);
    if (req.url.startsWith('/redirect')) res.writeHead(307, { location: '/forbidden' });
    else if (req.url.startsWith('/fail')) res.writeHead(500, 'SECRET_IN_STATUS');
    res.end('{"SECRET_IN_RESPONSE":0,"SECRET_IN_RESPONSE":1}');
  });
  for (const [part, code] of [['redirect', 'SERVICE_HTTP'], ['fail', 'SERVICE_HTTP'], ['bad', 'SERVICE_JSON']]) {
    const { svc } = createServices({ svc: { url: base + '/' + part + '?key=SECRET_FROM_URL' } });
    await assert.rejects(svc({}), e => {
      assert.equal(e.code, code);
      assert.equal(e.path, '/services/svc');
      assert.doesNotMatch(e.stack + JSON.stringify(e), /SECRET/);
      return true;
    });
  }
  assert.deepEqual(calls, ['/redirect', '/fail', '/bad']);
});

test('host · enforce actual UTF-8 byte limit while reading chunked responses', async t => {
  const base = await server(t, (req, res) => {
    res.write('"');
    res.write('ü'.repeat(499_999));
    res.end(req.url === '/max' ? '"' : 'x"');
  });
  const { max, over } = createServices({ max: { url: base + '/max' }, over: { url: base + '/over' } });
  assert.equal((await max({})).length, 499_999);
  await assert.rejects(over({}), { code: 'SERVICE_LIMIT' });
});

test('host · deadline includes the body and external AbortSignal interrupts reads', { timeout: 5000 }, async t => {
  const stop = new AbortController();
  const base = await server(t, (req, res) => {
    res.write('{"pending":');
    if (req.url === '/cancel') stop.abort(new Error('SECRET'));
  });
  const { slow, cancel } = createServices({
    slow: { url: base + '/slow', timeoutMs: 150 }, cancel: { url: base + '/cancel' }
  });
  await assert.rejects(slow({}), { code: 'SERVICE_TIMEOUT' });
  await assert.rejects(cancel({}, { signal: stop.signal }), { code: 'SERVICE_ABORT' });
  await assert.rejects(cancel({}, { signal: stop.signal }), { code: 'SERVICE_ABORT' });
});

test('state · private staging and atomic commit, return full result, preserve only state', async t => {
  const { file, dir } = await stateFile(t);
  const first = { out: { other: true }, state: { count: 1 }, steps: 4 };
  assert.equal(await withState(file, prev => {
    assert.equal(prev, undefined);
    return first;
  }), first);
  const before = await readFile(file, 'utf8');
  assert.deepEqual(JSON.parse(before), { kernState: 1, value: first.state });
  await withState(file, async prev => {
    assert.deepEqual(prev, { count: 1 });
    prev.count++;
    assert.equal(await readFile(file, 'utf8'), before);
    return { out: {}, state: prev };
  });
  assert.deepEqual(JSON.parse(await readFile(file, 'utf8')), { kernState: 1, value: { count: 2 } });
  assert.deepEqual(await readdir(dir), ['counter.json']);
});

test('state · reject concurrent writer before invoking it, preserve owner lock', async t => {
  const { file } = await stateFile(t);
  let ran = false;
  await withState(file, async () => {
    await assert.rejects(withState(file, () => { ran = true; }), { code: 'STATE_LOCKED', path: '/state' });
    assert.equal(ran, false);
    await assert.rejects(withState(file, () => {}), { code: 'STATE_LOCKED' });
    return { state: { winner: 1 } };
  });
  assert.deepEqual(JSON.parse(await readFile(file, 'utf8')).value, { winner: 1 });
});

test('state · rollback on failed operation or invalid state and release lock', async t => {
  const { file, dir } = await stateFile(t);
  const before = '{"kernState":1,"value":{"n":3}}\n';
  await writeFile(file, before);
  const failure = Object.assign(new Error('Graph error'), { code: 'TYPE', path: '/in/items' });
  await assert.rejects(withState(file, async prev => {
    prev.n = 99;
    throw failure;
  }), error => error === failure);
  for (const value of [undefined, [], null, { n: NaN }, { n: Infinity }, { x: undefined }]) {
    await assert.rejects(withState(file, () => ({ state: value })), { code: 'STATE_FORMAT' });
  }
  await assert.rejects(withState(file, () => ({ state: { s: 'ä'.repeat(500_000) } })), { code: 'STATE_LIMIT' });
  assert.equal(await readFile(file, 'utf8'), before);
  assert.deepEqual(await readdir(dir), ['counter.json']);
});

test('state · unrelated or externally changed files are never replaced', async t => {
  const { file, dir } = await stateFile(t);
  for (const text of ['original', '{}', '{"kernState":1,"value":[]}', '{"kernState":1,"value":{},"foreign":true}']) {
    await writeFile(file, text);
    await assert.rejects(withState(file, () => assert.fail('must not run')), { code: 'STATE_FORMAT' });
    assert.equal(await readFile(file, 'utf8'), text);
  }
  await writeFile(file, '{"kernState":1,"value":{}}');
  await assert.rejects(withState(file, async () => {
    await writeFile(file, 'new content');
    return { state: {} };
  }), { code: 'STATE_CHANGED' });
  assert.equal(await readFile(file, 'utf8'), 'new content');
  assert.deepEqual(await readdir(dir), ['counter.json']);
});

test('K-08 · Abbruch vor dem Umbenennen hinterlässt nur das Original',async t=>{
  const {file,dir}=await stateFile(t);
  await withState(file,()=>({state:{n:2}}));
  const options={instance:'test',shape:{state:{n:{type:'num'}}},signal:AbortSignal.abort()};
  await assert.rejects(inspectState(file,options,file+'.new'),{code:'ABORT'});
  assert.deepEqual(await readdir(dir),['counter.json']);
  assert.equal(JSON.parse(await readFile(file)).value.n,2);
});
