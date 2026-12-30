import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse, check, run, test as checkTests, slice, patch } from '../src/kern.mjs';

const syncFile = new URL('../examples/sync.kern.json', import.meta.url);

test('Sync: alle 32 Belegungen stimmen mit der Referenz und dem Teilausschnitt überein', () => {
  const full = parse(readFileSync(syncFile, 'utf8'));
  const part = slice(full, 'canContinue');
  assert.deepEqual(Object.keys(part.in).sort(), ['internet', 'jobStarted', 'nasOnline']);
  assert.deepEqual(Object.keys(part.out), ['canContinue']);
  check(part);
  for (let mask = 0; mask < 32; mask++) {
    const [jobStarted, nasOnline, internet, pcOn, browserOpen] =
      [1, 2, 4, 8, 16].map(bit => Boolean(mask & bit));
    const needed = { jobStarted, nasOnline, internet };
    const inputs = { ...needed, pcOn, browserOpen };
    const { out } = run(full, inputs);
    const label = JSON.stringify(inputs);
    assert.equal(out.canContinue, jobStarted && nasOnline && internet, label);
    assert.equal(out.canView, nasOnline && pcOn && browserOpen, label);
    assert.equal(run(part, needed).out.canContinue, out.canContinue, label);
  }
});

function squaredDistance(limit) {
  return {
    kern: 1,
    in: { x: 'num', y: 'num' },
    let: {
      delta: ['sub', '$x', '$y'],
      square: ['mul', '$delta', '$delta'],
      excess: ['sub', '$square', limit],
      above: ['gt', '$excess', 0],
      capped: ['if', '$above', limit, '$square'],
      restored: ['add', '$delta', '$y']
    },
    out: { value: '$capped', original: '$restored' }
  };
}

test('Arithmetik: geteilte Knoten und Verzweigungen liefern min((x−y)², Grenze)', () => {
  for (const limit of [0, 1, 12, 25, 1000]) {
    const program = squaredDistance(limit);
    const part = slice(program, 'value');
    assert.ok(!Object.hasOwn(part.let, 'restored'));
    for (let x = -6; x <= 6; x++) {
      for (let y = -6; y <= 6; y++) {
        const expected = Math.min((x - y) ** 2, limit);
        const label = JSON.stringify({ limit, x, y });
        const { out } = run(program, { x, y });
        assert.equal(out.original, x, label);
        assert.equal(out.value, expected, label);
        assert.equal(run(part, { x, y }).out.value, expected, label);
      }
    }
  }
});

test('Der Prüfer erkennt Rückkopplungen und fehlende Referenzen vor der Ausführung', () => {
  const cycle = squaredDistance(12);
  cycle.let.delta = ['sub', '$square', '$y'];
  assert.throws(() => check(cycle));
  const missing = squaredDistance(12);
  missing.let.delta = ['sub', '$unknown', '$y'];
  assert.throws(() => check(missing));
});

test('Zahleneingaben werden weder still ergänzt noch aus Strings konvertiert', () => {
  const program = squaredDistance(12);
  check(program);
  assert.throws(() => run(program, { x: 5 }));
  assert.throws(() => run(program, { x: '5', y: 1 }));
});

test('Ein Patch ist atomar, prüft den Ausgangszustand und führt die eingebetteten Tests aus', () => {
  const program = squaredDistance(12);
  program.tests = [
    { in: { x: 5, y: 1 }, out: { value: 12, original: 5 } },
    { in: { x: 0, y: 3 }, out: { value: 9, original: 0 } }
  ];
  const before = structuredClone(program);
  const swap = { id: 'restored', was: ['add', '$delta', '$y'], set: ['add', '$y', '$delta'] };
  const broken = { id: 'square', was: ['mul', '$delta', '$delta'], set: ['add', '$delta', '$delta'] };
  assert.throws(() => patch(program, [swap, broken]));
  assert.deepEqual(program, before);
  const updated = patch(program, [swap]);
  assert.deepEqual(program, before);
  assert.deepEqual(updated.let.restored, swap.set);
  assert.throws(() => patch(updated, [swap]));
  const result = checkTests(updated);
  assert.equal(result.passed, 2);
  assert.equal(result.failed, 0);
});
