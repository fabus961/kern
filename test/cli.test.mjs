import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { catalog } from '../src/kern.mjs';

const cli = fileURLToPath(new URL('../cli.mjs', import.meta.url));
const program = {
  kern: 1, in: { x: 'num' }, let: { y: ['add', '$x', 1] }, out: { value: '$y' },
  tests: [{ in: { x: 1 }, out: { value: 2 } }]
};
const json = JSON.stringify(program);

function invoke(args, input = '', expected = 0) {
  const { status, error, stdout, stderr } = spawnSync(process.execPath, [cli, ...args], {
    input, encoding: 'utf8', timeout: 10000
  });
  if (error) throw error;
  assert.equal(status, expected, stderr || stdout);
  if (!stderr) return JSON.parse(stdout);
  assert.ok(expected > 0, stderr);
  assert.equal(stdout, '');
  const failure = JSON.parse(stderr).error;
  assert.ok(failure.code && failure.message);
  assert.ok(Object.hasOwn(failure, 'path'));
  return failure;
}

test('CLI · read files with spaces and a UTF-8 BOM, allow stdin and inline JSON', t => {
  const dir = mkdtempSync(join(tmpdir(), 'kern cli '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'add one.json');
  const inputs = join(dir, 'inputs.json');
  writeFileSync(file, '\uFEFF' + json);
  writeFileSync(inputs, '{"x":7}');
  assert.deepEqual(invoke(['run', file, inputs]).out, { value: 8 });
  assert.deepEqual(invoke(['run', file, '{"x":1}']).out, { value: 2 });
  const traced = invoke(['run', file, '-', '--trace'], '{"x":-5}');
  assert.deepEqual(traced.out, { value: -4 });
  assert.ok(traced.trace && traced.steps > 0);
  assert.ok(invoke(['check', '-'], json));
  assert.deepEqual(invoke(['ops']), catalog());
});

test('CLI · ops NAME liefert ein direkt prüfbares Programm für die Standardeingabe', () => {
  const example = invoke(['ops', 'round']);
  assert.deepEqual(example.let.result, ['round', '$x']);
  const source = JSON.stringify(example);
  assert.equal(invoke(['test', '-'], source).passed, example.tests.length);
  assert.deepEqual(invoke(['run', '-', '{"x":-1.5}'], source).out, { value: -1 });
  for (const name of ['unknown', 'constructor', '__proto__', 'toString', '']) {
    assert.equal(invoke(['ops', name], '', 2).code, 'E_USAGE');
  }
  assert.equal(invoke(['ops', 'add', 'sub'], '', 2).code, 'E_USAGE');
});

test('CLI · use empty inputs by default and emit a runnable slice', () => {
  const fixed = { kern: 1, in: {}, let: { n: ['add', 2, 1] }, out: { answer: '$n' } };
  assert.deepEqual(invoke(['run', JSON.stringify(fixed)]).out, { answer: 3 });
  const sliced = invoke(['slice', json, 'value']);
  const result = invoke(['run', '-', '{"x":5}'], JSON.stringify(sliced));
  assert.deepEqual(result.out, { value: 6 });
});

test('CLI · failing tests keep results on stdout and signal exit 1', () => {
  assert.equal(invoke(['test', json]).passed, 1);
  const failing = { ...program, tests: [{ in: { x: 1 }, out: { value: 99 } }] };
  const report = invoke(['test', '-'], JSON.stringify(failing), 1);
  assert.equal(report.failed, 1);
});

test('CLI · patch prints the checked program and leaves the original unchanged', t => {
  const dir = mkdtempSync(join(tmpdir(), 'kern-patch-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'program.json');
  writeFileSync(file, json);
  const change = { id: 'y', was: program.let.y, set: ['add', 1, '$x'] };
  const patched = invoke(['patch', file, JSON.stringify([change])]);
  assert.deepEqual(patched.let.y, change.set);
  invoke(['patch', file, '-'], JSON.stringify([{ ...change, set: ['sub', '$x', 1] }]), 1);
  assert.equal(readFileSync(file, 'utf8'), json);
});

test('CLI · report invalid JSON, unavailable inputs and usage as structured errors', () => {
  invoke(['check', '-'], '{', 1);
  invoke(['run', json, '{}'], '', 1);
  for (const args of [['constructor'], ['run'], ['run', '-', '-'], ['check', json, '--trace']]) {
    assert.equal(invoke(args, '', 2).code, 'E_USAGE');
  }
});

test('CLI · operation diagnostics name the command that actually runs in a checkout',()=>{
  const failure=invoke(['ops','missing'],'',2)
  assert.equal(failure.code,'E_USAGE')
  assert.match(failure.message,/node cli\.mjs ops\./)
})
