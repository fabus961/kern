import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalog, check, compile, disassemble, load, parse, run, test as runTests } from '../src/kern.mjs';

const read = path => parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const programs = read('examples/operations.json');
const schema = read('kern.schema.json').$defs;

// Kern 1 in opcode order. Keep the expected signatures independent of catalog().
const signatures = [
  ['add sub mul div mod min max', 'num num -> num'],
  ['abs floor ceil round', 'num -> num'],
  ['gt ge lt le', 'num num -> bool'],
  ['eq ne', 'T T -> bool'],
  ['and or', 'bool bool -> bool'],
  ['not', 'bool -> bool'],
  ['if', 'bool T T -> T'],
  ['concat', 'str str -> str'],
  ['len', 'T[] -> num'],
  ['at', 'T[] num -> T'],
  ['sum', 'num[] -> num'],
  ['range', 'num -> num[]'],
  ['call', 'fn ... -> return'],
  ['map', 'fn T[] -> U[]'],
  ['filter', 'fn T[] -> T[]'],
  ['fold', 'fn T[] U -> U']
].flatMap(([names, signature]) => names.split(' ').map(name => [name, signature]));

test('K-01 · Signaturen, Reihenfolge, Beispiele und Funktionsposition im Schema', () => {
  assert.deepEqual(Object.entries(catalog().ops), signatures);
  assert.deepEqual(Object.keys(programs).sort(), signatures.map(([name]) => name).sort());
  for (const [name, signature] of signatures) {
    const rule = schema.instruction.oneOf.find(({ prefixItems: [first] }) =>
      (first.enum ?? [first.const]).includes(name));
    const prefix = signature.startsWith('fn ') ? [{ $ref: '#/$defs/id' }] : [];
    assert.deepEqual(rule.prefixItems.slice(1), prefix, name);
    assert.deepEqual(rule.items, { $ref: '#/$defs/operand' }, name);
  }
});

for (const [opcode, [name, signature]] of signatures.entries()) {
  test('K-01 · ' + name + ' · Sollwerte, Register, Operanden und Fehlerpfade', () => {
    const p = programs[name];
    const [op, ...args] = p.let.result;
    assert.equal(op, name);
    const bytes = compile(p);
    const vm = load(bytes);
    const [line] = disassemble(bytes).code;
    assert.equal(line.opcode, opcode);
    assert.deepEqual(line.args, Object.keys(p.in).map((_, i) => i));
    assert.equal(line.function, Object.keys(p.fn ?? {})[0]);
    assert.ok(p.tests.length >= 2);
    assert.equal(runTests(p).passed, p.tests.length);
    for (const { in: input, out } of p.tests) {
      assert.deepEqual(run(p, input).out, out);
      assert.deepEqual(vm.run(input).out, out);
    }

    const withArgs = values => ({ ...p, let: { result: [name, ...values] } });
    const path = '/let/result';
    const invalidLengths = name === 'call'
      ? [[], [args[0], ...Array(129).fill(0)]]
      : [args.slice(1), [...args, 0]];
    for (const bad of invalidLengths) {
      assert.throws(() => check(withArgs(bad)), { code: 'ARITY', path });
    }
    // Replace each operand independently, including the inactive branch of if.
    const types = signature.split(' -> ')[0].split(' ');
    const hasFn = types[0] === 'fn';
    if (hasFn) {
      assert.throws(() => check(withArgs(['$fn', ...args.slice(1)])), { code: 'ID', path: path + '/1' });
      assert.throws(() => check(withArgs(['missing', ...args.slice(1)])), { code: 'FUNCTION', path: path + '/1' });
    }
    for (let i = hasFn ? 1 : 0; i < args.length; i++) {
      const bad = [...args];
      bad[i] = p.in[args[i].slice(1)] === 'str' ? false : 'wrong';
      // The first T fixes the type. The mismatch is diagnosed at the second T.
      const position = types[i] === 'T' ? types.lastIndexOf('T') + 1 : i + 1;
      assert.throws(() => check(withArgs(bad)), { code: 'TYPE', path: hasFn ? path : path + '/' + position });
    }
  });
}

test('K-01 · zulässige Textoperanden, Referenzen und wörtliche Dollarzeichen', () => {
  const expression = (op, ...args) => ({ kern: 1, in: {}, let: { x: [op, ...args] }, out: { value: '$x' } });
  assert.ok(schema.operand.oneOf.some(rule =>
    rule.type === 'string' && rule.maxLength >= 3 && rule.not?.pattern === '^\\$'));
  assert.throws(() => check(expression('round', '1.5')), { code: 'TYPE', path: '/let/x/1' });
  assert.throws(() => check(expression('concat', '$missing', '')), { code: 'REF', path: '/let/x/1' });
  const p = expression('concat', '$$price', '$$');
  assert.equal(run(p).out.value, '$price$');
  assert.equal(load(compile(p)).run().out.value, '$price$');
});

test('K-01 · erst bei der Ausführung ungültige Zahlen und Listenindizes', () => {
  for (const [name, input, code] of [
    ['div', { a: 10, divisor: 0 }, 'ZERO'],
    ['mod', { a: 10, divisor: 0 }, 'ZERO'],
    ['range', { n: -1 }, 'RANGE'],
    ['range', { n: 1.5 }, 'RANGE'],
    ['range', { n: 8193 }, 'RANGE'],
    ['at', { items: [], index: 0 }, 'INDEX'],
    ['at', { items: ['a'], index: 1 }, 'INDEX'],
    ['at', { items: ['a'], index: 0.5 }, 'INDEX']
  ]) {
    const p = programs[name];
    const vm = load(compile(p));
    const error = { code, path: '/let/result' };
    assert.throws(() => run(p, input), error);
    assert.throws(() => vm.run(input), error);
  }
});
