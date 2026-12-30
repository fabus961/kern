import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { decodeImage, encodeImage } from '../src/codec.mjs';
import {
  check, compile, decompile, disassemble, load, parse, run, runAsync, slice, test as runTests
} from '../src/kern.mjs';

const examples = new URL('../examples/', import.meta.url);
const example = file => parse(readFileSync(new URL(file, examples), 'utf8'));
const vm = p => load(compile(p));

for (const file of readdirSync(examples).filter(file => file.endsWith('.kern.json')).sort()) {
  test('VM · alle eingebetteten Fälle aus ' + file, () => {
    const p = example(file);
    const bytes = compile(p);
    const loaded = load(bytes);
    assert.ok(p.tests.length > 0);
    assert.deepEqual(compile(decompile(bytes)), bytes);
    assert.equal(loaded.check().tests, 0);
    assert.equal(runTests(p).passed, p.tests.length);
    for (const t of p.tests) {
      const options = { state: t.state, mock: t.mock };
      const actual = loaded.run(t.in, options);
      assert.deepEqual(actual.out, t.out);
      if (t.next) assert.deepEqual(actual.state, t.next);
      assert.deepEqual(actual, run(p, t.in, options));
    }
  });
}

function callProgram() {
  return {
    kern: 1, in: { x: 'num' },
    fn: { up: { params: [['v', 'num']], let: { value: ['add', '$v', 1] }, return: '$value' } },
    let: { inc: ['call', 'up', '$x'] },
    out: { value: '$inc', label: '$$price' }
  };
}

test('VM · Disassemblierung unterscheidet Register, Konstanten und Funktionsziele', () => {
  const p = callProgram();
  const bytes = compile(p);
  assert.deepEqual(decompile(bytes), p);
  const a = disassemble(bytes);
  assert.equal(a.version, 1);
  assert.equal(a.code[0].op, 'call');
  assert.equal(a.code[0].function, 'up');
  assert.deepEqual(a.code[0].args, [0]);
  assert.equal(a.code[0].register, a.outputs[0][1]);
  const [lhs, rhs] = a.functions[0].code[0].args;
  assert.equal(lhs, 0);
  assert.equal(a.constants[-1 - rhs], 1);
  const loaded = load(bytes);
  bytes.fill(0);
  loaded.check().inputs.x = 'bool';
  assert.deepEqual(loaded.run({ x: 7 }).out, { value: 8, label: '$price' });
});

test('VM · gültige Binärhülle mit ungültigen Instruktionen wird vor dem Start abgewiesen', () => {
  // ABI 1: Konstanten, Eingaben, Zustand, API, Funktionen, Hauptblock, Ausgaben.
  const bytes = compile(callProgram());
  const edits = {
    opcode: a => { a[5][0][1] = 999; },
    functionIndex: a => { a[5][0][2] = 1; },
    argumentCount: a => { a[5][0].pop(); },
    inputType: a => { a[1][0][1] = -1; },
    register: a => { a[5][0][3] = 2; },
    selfReference: a => { a[5][0][3] = 1; },
    nonInteger: a => { a[5][0][3] = 0.1; },
    constant: a => { a[4][0][2][0][3] = -99; },
    functionResult: a => { a[4][0][3] = 2; },
    output: a => { a[6][0][1] = 99; },
    duplicateNode: a => { a[5].push([...a[5][0]]); },
    wrongType: a => { a[0][0] = true; }
  };
  for (const [label, edit] of Object.entries(edits)) {
    const image = decodeImage(bytes);
    edit(image);
    const invalid = encodeImage(image);
    assert.throws(() => load(invalid), { code: 'BYTECODE' }, label);
  }
  const stateImage = decodeImage(compile(example('monitor.kern.json')));
  stateImage[2][0][3] = 9000;
  assert.throws(() => load(encodeImage(stateImage)), { code: 'BYTECODE' });
});

test('VM · Vorwärtsreferenz und verzögerte Auswertung auch bei mehrfacher Nutzung', () => {
  const loaded = vm({
    kern: 1, in: { divisor: 'num' },
    let: {
      result: ['if', '$zero', 0, '$quotient'],
      quotient: ['div', 12, '$divisor'],
      zero: ['eq', '$divisor', 0]
    },
    out: { x: '$result', y: '$result' }
  });
  const a = loaded.run({ divisor: 0 }, { trace: true });
  assert.deepEqual(a.out, { x: 0, y: 0 });
  assert.deepEqual(a.trace.map(t => t.id), ['zero', 'result']);
  const b = loaded.run({ divisor: 4 }, { trace: true });
  assert.deepEqual(b.out, { x: 3, y: 3 });
  assert.deepEqual(b.trace.map(t => t.id), ['zero', 'quotient', 'result']);
});

function swapProgram() {
  return {
    kern: 1, in: {}, let: {},
    state: {
      a: { type: 'num', init: 3, next: '$b' },
      b: { type: 'num', init: 4, next: '$a' }
    },
    out: { a: '$a', b: '$b' }
  };
}

test('Zustand · paralleler Tausch, Rückgabe und erneuter Start mit Initialwerten', () => {
  const p = swapProgram();
  const loaded = vm(p);
  const first = loaded.run();
  assert.deepEqual(first.out, { a: 3, b: 4 });
  assert.deepEqual(first.state, { a: 4, b: 3 });
  const second = loaded.run({}, { state: Object.freeze(first.state), trace: true });
  assert.deepEqual(second.sources, first.state);
  assert.deepEqual(second.out, first.state);
  assert.deepEqual(second.state, first.out);
  assert.deepEqual(loaded.run(), first);
  p.tests = [{ in: {}, out: first.out, next: first.out }];
  const failed = runTests(p);
  assert.equal(failed.failed, 1);
  assert.deepEqual(failed.results[0].actualState, first.state);
});

test('Zustand · vollständige Werte und Typen werden vor Ausführung geprüft', () => {
  const p = swapProgram();
  const loaded = vm(p);
  assert.throws(() => loaded.run({}, { state: { a: 3 } }), { code: 'MISSING', path: '/state/b' });
  assert.throws(() => loaded.run({}, { state: { a: 3, b: true } }), { code: 'TYPE', path: '/state/b' });
  assert.throws(() => check({ ...p, in: { a: 'num' } }), { code: 'DUPLICATE' });
  assert.throws(() => check({ ...p, api: { a: { type: 'num', path: [] } } }), { code: 'DUPLICATE' });
  for (const field of ['init', 'next']) {
    const invalid = structuredClone(p);
    invalid.state.a[field] = 'text';
    assert.throws(() => compile(invalid), { code: 'TYPE', path: '/state/a/' + field });
  }
});

test('Slice · nur gelesene Zustände und APIs, keine Fortschreibung im Ausschnitt', () => {
  const p = swapProgram();
  p.api = { delta: { type: 'num', path: ['n'] }, extra: { type: 'bool', path: [] } };
  p.let.plus = ['add', '$a', '$delta'];
  p.out = { plus: '$plus', flag: '$extra' };
  p.tests = [{
    in: {}, state: { a: 7, b: 8 }, mock: { delta: { n: 2 }, extra: true },
    out: { plus: 9, flag: true }, next: { a: 8, b: 7 }
  }];
  const part = slice(p, 'plus');
  assert.deepEqual(part.state, { a: { type: 'num', init: 3, next: '$a' } });
  assert.deepEqual(part.api, { delta: p.api.delta });
  assert.deepEqual(part.tests, [{ in: {}, state: { a: 7 }, mock: { delta: { n: 2 } }, out: { plus: 9 } }]);
  assert.equal(runTests(part).passed, 1);
  const { out, state } = vm(part).run({}, { state: { a: 7 }, mock: { delta: { n: 2 } } });
  assert.deepEqual(out, { plus: 9 });
  assert.deepEqual(state, { a: 7 });
  assert.equal(runTests(p).passed, 1);
});

function serviceProgram() {
  return {
    kern: 1, in: { factor: 'num' },
    api: {
      left: { type: 'num', path: ['list', 0, 'amount'] },
      right: { type: 'num', path: [] }
    },
    let: { diff: ['sub', '$left', '$right'], product: ['mul', '$diff', '$factor'] },
    out: { product: '$product' }
  };
}
const payload = () => ({ left: { list: [{ amount: 8 }] }, right: 3 });

test('API · vollständiger Mock, typisierte Pfade und echte Array-Indizes', async () => {
  const p = serviceProgram();
  const loaded = vm(p);
  const input = { factor: 2 };
  const expected = loaded.run(input, { mock: payload() });
  assert.deepEqual(expected.out, { product: 10 });
  assert.deepEqual(await loaded.runAsync(input, { mock: payload() }), expected);
  assert.throws(() => loaded.run(input), { code: 'SERVICE' });
  assert.throws(() => loaded.run(input, { mock: { right: 3 } }), { code: 'MISSING' });
  for (const list of [[], null, { 0: { amount: 8 } }, [Object.create({ amount: 8 })]]) {
    assert.throws(() => loaded.run(input, { mock: { left: { list }, right: 3 } }), { code: 'PATH' });
  }
  assert.throws(() => loaded.run(input, { mock: { ...payload(), right: '3' } }), { code: 'TYPE' });
  p.tests = [{ in: input, out: expected.out }];
  assert.throws(() => check(p), { code: 'SERVICE', path: '/tests/0/mock' });
});

test('API · ungültige Pfade oder URLs im Programm werden abgewiesen', () => {
  const p = serviceProgram();
  for (const path of ['list', [true], [null], [-1], [0.5], [8192], ['x'.repeat(129)], Array(17).fill('a')]) {
    p.api.left.path = path;
    assert.throws(() => compile(p), { code: 'PATH', path: '/api/left/path' });
  }
  p.api.left = { type: 'num', path: [], url: 'https://example.invalid' };
  assert.throws(() => compile(p), { code: 'FIELD', path: '/api/left/url' });
});

test('Async · beide Dienste starten vor der ersten Antwort und erhalten unabhängige Eingaben', async () => {
  for (const start of [runAsync.bind(null, serviceProgram()), vm(serviceProgram()).runAsync]) {
    const input = { factor: 2 };
    const seen = [];
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    const services = {
      async left(data) {
        seen.push(data.factor);
        data.factor = 99;
        await gate;
        return payload().left;
      },
      async right(data) {
        seen.push(data.factor);
        release();
        return payload().right;
      }
    };
    const pending = start(input, { services, timeoutMs: 2000 });
    input.factor = 100;
    assert.deepEqual((await pending).out, { product: 10 });
    assert.deepEqual(seen, [2, 2]);
  }
});

test('Async · Fehler vor dem Start lösen keine teilweise freigegebenen Dienste aus', async () => {
  const loaded = vm(serviceProgram());
  let calls = 0;
  const left = () => { calls++; return payload().left; };
  const services = { left, right: () => 3 };
  for (const [options, code] of [
    [{ services: { left } }, 'SERVICE'],
    [{ services, mock: payload() }, 'SERVICE'],
    [{ services, timeoutMs: 0 }, 'TIMEOUT'],
    [{ services, signal: AbortSignal.abort() }, 'ABORT']
  ]) await assert.rejects(loaded.runAsync({ factor: 2 }, options), { code });
  await assert.rejects(loaded.runAsync({}, { services }), { code: 'MISSING' });
  assert.equal(calls, 0);
});

test('Async · Abbruch und Zeitlimit beenden auch unkooperative Dienste', { timeout: 5000 }, async () => {
  const loaded = vm(serviceProgram());
  for (const code of ['ABORT', 'TIMEOUT']) {
    const controller = new AbortController();
    const signals = [];
    const wait = (_input, { signal }) => {
      signals.push(signal);
      return new Promise(() => {});
    };
    const pending = loaded.runAsync({ factor: 2 }, {
      services: { left: wait, right: wait }, signal: controller.signal,
      timeoutMs: code === 'TIMEOUT' ? 20 : 1000
    });
    if (code === 'ABORT') controller.abort();
    await assert.rejects(pending, { code });
    assert.equal(signals.length, 2);
    assert.ok(signals.every(signal => signal.aborted));
  }
});

test('Async · Dienstfehler stoppen parallele Aufrufe und geben keine Rohfehler aus', async () => {
  let sibling;
  const services = {
    left: () => { throw new Error('PRIVATE_RAW_DETAIL'); },
    right: (_input, { signal }) => {
      sibling = signal;
      return new Promise(() => {});
    }
  };
  await assert.rejects(runAsync(serviceProgram(), { factor: 2 }, { services }), error => {
    assert.equal(error.code, 'SERVICE');
    assert.equal(error.path, '/api/left');
    assert.doesNotMatch(error.message, /PRIVATE_RAW_DETAIL/);
    return true;
  });
  assert.equal(sibling.aborted, true);
});
