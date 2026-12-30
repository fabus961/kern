import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalog, check, parse, patch, run, slice, test as runTests } from '../src/kern.mjs';

const limits = catalog().limits;
const example = name => parse(readFileSync(new URL('../examples/' + name + '.json', import.meta.url), 'utf8'));
const expr = operation => ({ kern: 1, in: {}, let: { result: operation }, out: { value: '$result' } });

test('Beispiele: 14 eingebettete Fälle und alle drei Eingabedateien', () => {
  for (const [name, count, expected] of [
    ['sync', 5, { canContinue: true, canView: false }],
    ['upload', 5, { mode: 'chunked', partCount: 13 }],
    ['batch', 4, { parts: [2, 3, 11], total: 16 }]
  ]) {
    const program = example(name + '.kern');
    const report = runTests(program);
    assert.equal(report.passed, count, name);
    assert.equal(report.failed, 0, name);
    assert.deepEqual(run(program, example(name + '.input')).out, expected);
  }
});

test('if, and und or überspringen Division durch null, prüfen aber beide Zweige statisch', () => {
  const cases = [
    [['if', true, 12, '$quotient'], 12],
    [['and', false, '$positive'], false],
    [['or', true, '$positive'], true]
  ];
  for (const [operation, expected] of cases) {
    const program = expr(operation);
    program.let.quotient = ['div', 1, 0];
    program.let.positive = ['gt', '$quotient', 0];
    const { trace, out } = run(program, {}, { trace: true });
    assert.equal(out.value, expected);
    assert.deepEqual(trace.map(entry => entry.id), ['result']);
    program.let.result[1] = !program.let.result[1];
    assert.throws(() => run(program), { code: 'ZERO', path: '/let/quotient' });
  }
  assert.throws(() => check(expr(['if', true, 1, '1'])), { code: 'TYPE' });
});

test('Trace: einmalige Auswertung geteilter Knoten, keine ungenutzten Knoten', () => {
  const program = {
    kern: 1, in: { n: 'num' },
    let: { end: ['mul', '$start', '$start'], dead: ['mod', 1, 0], start: ['add', '$n', 1] },
    out: { square: '$end', next: '$start' }
  };
  const result = run(program, { n: 2 }, { trace: true });
  assert.equal(result.steps, 2);
  assert.deepEqual(result.trace, [
    { id: 'start', op: 'add', value: 3 },
    { id: 'end', op: 'mul', value: 9 }
  ]);
  assert.deepEqual(run(program, { n: 9 }), { out: { square: 100, next: 10 }, steps: 2 });
});

function pipeline() {
  return {
    kern: 1,
    in: { xs: 'num[]', label: 'str' },
    fn: {
      positive: { params: [['n', 'num']], let: { ok: ['gt', '$n', 0] }, return: '$ok' },
      square: {
        params: [['n', 'num']],
        let: { unused: ['call', 'identity', '$n'], value: ['mul', '$n', '$n'] },
        return: '$value'
      },
      identity: { params: [['x', 'num']], let: {}, return: '$x' },
      subtract: {
        params: [['total', 'num'], ['item', 'num']],
        let: { value: ['sub', '$total', '$item'] }, return: '$value'
      },
      remaining: {
        params: [['values', 'num[]']],
        let: {
          keep: ['filter', 'positive', '$values'],
          costs: ['map', 'square', '$keep'],
          balance: ['fold', 'subtract', '$costs', 100]
        },
        return: '$balance'
      }
    },
    let: { amount: ['call', 'remaining', '$xs'], title: ['concat', '$label', '!'] },
    out: { total: '$amount', title: '$title' },
    tests: [
      { in: { xs: [2, -3, 4], label: 'A' }, out: { total: 80, title: 'A!' } },
      { in: { xs: [2, -3, 4], label: 'B' }, out: { total: 80, title: 'B!' } },
      { in: { xs: [], label: '' }, out: { total: 100, title: '!' } }
    ]
  };
}

test('call, filter, map, fold: eigenes Umfeld pro Aufruf und definierter Startwert', () => {
  const p = pipeline();
  assert.equal(runTests(p).passed, 3);
  assert.equal(check(p).functions.remaining.returns, 'num');
  for (const xs of [[], [-1, 0], [1, 5, 2], [1.5, 0.5, -2, 1.5]]) {
    const expected = 100 - xs.filter(x => x > 0).reduce((sum, n) => sum + n ** 2, 0);
    const result = run(p, { xs, label: '$label' }, { trace: true });
    assert.deepEqual(result.out, { total: expected, title: '$label!' });
    assert.deepEqual(result.trace.map(x => x.id), ['amount', 'title']);
  }
});

test('slice folgt Funktionsaufrufen transitiv und reduziert lokale Knoten und Testfälle', () => {
  const p = pipeline();
  const part = slice(p, 'total');
  assert.deepEqual(Object.keys(part.fn).sort(), ['positive', 'remaining', 'square', 'subtract']);
  assert.deepEqual(Object.keys(part.fn.square.let), ['value']);
  assert.deepEqual(Object.keys(part.let), ['amount']);
  assert.deepEqual(part.in, { xs: 'num[]' });
  assert.equal(part.tests.length, 2);
  assert.equal(runTests(part).passed, 2);
  assert.deepEqual(slice(p, 'title').in, { label: 'str' });
  assert.throws(() => slice(p, 'missing'), { code: 'OUTPUT' });
  part.fn.square.let.value[0] = 'sub';
  assert.equal(p.fn.square.let.value[0], 'mul');
});

test('Typprüfung meldet fehlerhafte Funktionssignaturen am Aufrufort', () => {
  for (const op of [
    ['call', 'positive', '$xs'],
    ['filter', 'square', '$xs'],
    ['map', 'remaining', '$xs'],
    ['fold', 'subtract', '$xs', false]
  ]) {
    const p = pipeline();
    p.let.amount = op;
    assert.throws(() => check(p), { code: 'TYPE', path: '/let/amount' });
  }
  const p = pipeline();
  p.fn.square.let.value = ['range', '$n'];
  assert.throws(() => check(p), { code: 'TYPE', path: '/fn/remaining/let/costs' });
});

test('Lokale Variablen sind isoliert, auch indirekte Rekursion wird abgelehnt', () => {
  const p = pipeline();
  p.fn.identity.return = '$xs';
  assert.throws(() => check(p), { code: 'REF', path: '/fn/identity/return' });
  p.fn.identity.return = '$again';
  p.fn.identity.let.again = ['call', 'square', '$x'];
  assert.throws(() => check(p), { code: 'CYCLE' });
});

test('Parser unterscheidet Zeichen in Strings von Schlüsseln und erkennt Unicode-Dubletten', () => {
  assert.throws(() => parse(String.raw`{"let":{"n":1,"\u006e":2}}`), { code: 'DUPLICATE' });
  assert.throws(() => parse(String.raw`{"a\"b":1,"a\u0022b":2}`), { code: 'DUPLICATE' });
  const input = [{ n: '"n":99,{}[]' }, { n: '1e1000' }];
  assert.deepEqual(parse(JSON.stringify(input)), input);
  assert.throws(() => parse('{"n":1e1000}'), { code: 'NUMBER' });
  assert.equal(run(expr(['concat', '$$price', '$$'])).out.value, '$price$');
});

test('Operatoren unterscheiden Laufzeitfehler und verletzte Typen', () => {
  for (const [op, code] of [
    [['mod', 17, 0], 'ZERO'], [['mul', Number.MAX_VALUE, 2], 'VALUE'],
    [['eq', 0, false], 'TYPE'], [['sum', 5], 'TYPE'], [['add', 1], 'ARITY'],
    [['noSuchOp', 1], 'OP'], [['range', limits.list + 1], 'RANGE'], [['range', 1.5], 'RANGE']
  ]) assert.throws(() => run(expr(op)), { code });
  const p = expr(['at', '$items', '$index']);
  p.in = { items: 'str[]', index: 'num' };
  assert.equal(run(p, { items: ['a'], index: 0 }).out.value, 'a');
  for (const index of [-1, 0.5, 1]) {
    assert.throws(() => run(p, { items: ['a'], index }), { code: 'INDEX' });
  }
  assert.throws(() => run(p, { items: ['a', 1], index: 0 }), { code: 'TYPE', path: '/in/items' });
});

test('Größen- und Tiefengrenzen greifen bereits beim Einlesen und Prüfen', () => {
  assert.throws(() => parse(' '.repeat(limits.json) + '0'), { code: 'LIMIT' });
  const nested = '['.repeat(limits.depth + 1) + ']'.repeat(limits.depth + 1);
  assert.throws(() => parse(nested), { code: 'LIMIT' });
  const p = expr(['add', 1, 1]);
  for (let i = 0; i < limits.nodes; i++) p.let['n' + i] = ['add', i, 1];
  assert.throws(() => check(p), { code: 'LIMIT' });
});

test('Verschachtelte Funktionsaufrufe teilen sich das Schrittbudget', () => {
  const p = expr(['map', 'count', '$items']);
  p.in = { n: 'num' };
  p.let.items = ['range', '$n'];
  p.fn = {
    identity: { params: [['x', 'num']], let: {}, return: '$x' },
    count: {
      params: [['n', 'num']],
      let: { xs: ['range', '$n'], ys: ['map', 'identity', '$xs'], count: ['len', '$ys'] },
      return: '$count'
    }
  };
  const n = Math.ceil(Math.sqrt(2 * limits.steps)) + 1;
  assert.throws(() => run(p, { n }), { code: 'LIMIT', path: '/fn/count/let/ys' });
  assert.deepEqual(run(p, { n: 3 }).out.value, [0, 1, 2]);
});

test('Das Datenbudget begrenzt die Vervielfachung langer Strings', () => {
  const p = expr(['map', 'repeat', '$items']);
  p.let.items = ['range', Math.ceil(limits.cells / limits.string) + 1];
  p.fn = { repeat: { params: [['x', 'num']], let: {}, return: 'a'.repeat(limits.string) } };
  assert.throws(() => run(p), { code: 'LIMIT', path: '/let/result' });
});

test('Testbericht unterscheidet abweichende Ergebnisse von Ausführungsfehlern', () => {
  const p = expr(['div', 8, '$n']);
  p.in = { n: 'num' };
  p.tests = [0, 1, 2].map(n => ({ in: { n }, out: { value: 4 } }));
  const r = runTests(p);
  assert.equal(r.failed, 2);
  assert.equal(r.results[0].error.code, 'ZERO');
  assert.deepEqual(r.results[1], { index: 1, ok: false, expected: { value: 4 }, actual: { value: 8 } });
  assert.equal(r.results[2].ok, true);
});

test('Funktionspatches erkennen veraltete Änderungen und fehlgeschlagene Regressionstests', () => {
  const p = pipeline();
  const change = { fn: 'positive', id: 'ok', was: ['gt', '$n', 0], set: ['lt', 0, '$n'] };
  const updated = patch(p, [change]);
  assert.equal(runTests(updated).passed, 3);
  assert.throws(() => patch(updated, [change]), { code: 'STALE' });
  assert.throws(() => patch(p, [change, change]), { code: 'PATCH' });
  assert.throws(() => patch(p, [{ ...change, set: ['lt', '$n', 0] }]), { code: 'TEST' });
});
