import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeImage, decodeImage } from '../src/codec.mjs';

const header = [0x4b, 0x45, 0x52, 0x4e, 1];
const bytes = (...payload) => Uint8Array.of(...header, ...payload);
function invalid(fn) {
  assert.throws(fn, { name: 'KernError', code: 'BYTECODE', path: /^\/bytecode\/\d+$/, message: /.+/ });
}
function roundTrip(value) {
  const packed = encodeImage(value);
  assert.ok(packed instanceof Uint8Array);
  const decoded = decodeImage(packed);
  assert.deepEqual(decoded, value);
  assert.deepEqual(encodeImage(decoded), packed);
  return packed;
}

test('Bytecode · feste Referenz für Header, Tags, LEB128, UTF-8 und Little Endian', () => {
  const values = [0, 127, 128, 255, 256, -1, -128, -129, null, false, true, 0.5, 'ä', { x: 1 }];
  assert.deepEqual(roundTrip(values), bytes(
    0xce, 0, 127, 0xf3, 0, 0xf3, 127, 0xf3, 128, 1, 0xf4, 0, 0xf4, 127, 0xf4, 128, 1,
    0xf0, 0xf1, 0xf2, 0xf5, 0, 0, 0, 0, 0, 0, 0xe0, 0x3f, 0x82, 0xc3, 0xa4, 0xe1, 0x81, 0x78, 1
  ));
});

test('Bytecode · Objekt, Registerlisten, Unterprogramme und Bytebereiche', () => {
  const image = {
    in: ['a', 'b'], out: ['result'], body: [[3, 0, 1], [1, 3, 1], [0, 4]],
    constants: [1.25, null, false, 0, 'Größe'], fn: [{ params: 1, code: [[4, 0], [1, 1]] }]
  };
  const b = roundTrip(image);
  assert.ok(b.length < JSON.stringify(image).length);
  assert.deepEqual(decodeImage(b.buffer), image);
  const framed = Buffer.concat([Buffer.of(1, 2, 3), b, Buffer.of(4, 5)]);
  assert.deepEqual(decodeImage(framed.subarray(3, -2)), image);
  const longer = Object.fromEntries(Array.from({ length: 16 }, (_, i) => ['k' + i, [i, true]]));
  assert.deepEqual([...roundTrip(longer).slice(5, 7)], [0xf8, 16]);
  const registers = Array.from({ length: 8192 }, (_, i) => i % 128);
  assert.equal(roundTrip(registers).length, 5 + 3 + registers.length);
});

test('Bytecode · sichere Ganzzahlgrenzen, negative Null, sehr große und kleine Zahlen', () => {
  const nums = [0, -0, Number.MIN_VALUE, Number.MAX_VALUE, Number.MAX_SAFE_INTEGER, 2 ** 53];
  for (let k = 0; k < 53; k++) nums.push(2 ** k - 1, 2 ** k, 2 ** k + 1);
  roundTrip([...nums, ...nums.map(n => -n)]);
  for (const n of [NaN, Infinity, -Infinity, 0, 1]) {
    const b = bytes(0xf5, ...new Uint8Array(8));
    new DataView(b.buffer).setFloat64(6, n, true);
    invalid(() => decodeImage(b));
    if (!Number.isFinite(n)) invalid(() => encodeImage(n));
  }
});

test('Bytecode · UTF-8, leere Werte, BOM und isolierte UTF-16-Surrogate bleiben erhalten', () => {
  roundTrip(['', [], {}, null, '\ufeffText', '\ufeff', '🛠️', '\u0000', 'é', 'e\u0301', '世界',
    { '\udc01': 'A\ud800', '\ud800': 'B\udc00', '�': '\ud800\ud800\udfff', '': '💡' }]);
  assert.deepEqual(roundTrip('\ud800'), bytes(0xf9, 1, 0, 0xd8));
  assert.equal(roundTrip('a'.repeat(63))[5], 0xbf);
  assert.deepEqual([...roundTrip('ä'.repeat(32)).slice(5, 7)], [0xf6, 64]);
  roundTrip(['界'.repeat(32768), '🙂'.repeat(16384)]);
});

test('Bytecode · keine Schlüsselüberschreibung oder Änderung des Objektprototyps', () => {
  const source = JSON.parse('{"__proto__":{"a":1},"constructor":null,"prototype":[],"toString":"ok"}');
  const copy = decodeImage(roundTrip(source));
  assert.equal(Object.getPrototypeOf(copy), Object.prototype);
  assert.ok(Object.hasOwn(copy, '__proto__'));
  assert.equal(copy.a, undefined);
  assert.deepEqual(copy.__proto__, { a: 1 });
  invalid(() => decodeImage(bytes(0xe2, 0x81, 0x61, 0, 0x81, 0x61, 1)));
  invalid(() => decodeImage(bytes(0xe1, 1, 2)));
});

test('Bytecode · abgeschnittene Daten, falsche Kennungen, unbekannte Tags und Restbytes', () => {
  const b = encodeImage([{'längeres Feld': [0.1, '\udfff', 10000000]}, 'A'.repeat(145)]);
  for (let i = 0; i < b.length; i++) invalid(() => decodeImage(b.subarray(0, i)));
  for (let i = 0; i < header.length; i++) {
    const bad = b.slice();
    bad[i] ^= 1;
    invalid(() => decodeImage(bad));
  }
  for (let tag = 0xfa; tag <= 0xff; tag++) invalid(() => decodeImage(bytes(tag)));
  invalid(() => decodeImage(bytes(1, 2)));
  const detached = b.buffer;
  structuredClone(detached, { transfer: [detached] });
  for (const input of [null, {}, [], 'KERN', new Uint16Array(8), b, detached]) invalid(() => decodeImage(input));
});

test('Bytecode · nicht minimale, übergroße und falsche Längen werden abgelehnt', () => {
  for (const payload of [
    [0xf3, 0x80, 0], [0xf4, ...Array(8).fill(0x80), 1],
    [0xf3, ...Array(7).fill(0xff), 15], [0xf4, ...Array(7).fill(0xff), 15],
    [0xf7, ...Array(7).fill(0xff), 16], [0xf7, 31, ...Array(31).fill(0)],
    [0xf8, 0], [0xf6, 1, 65], [0xf7, 0xa0, 0, ...Array(32).fill(0)],
    [0xf7, 32, 0], [0xf8, 16, 0x80, 1], [0xf6, 65, 65]
  ]) invalid(() => decodeImage(bytes(...payload)));
});

test('Bytecode · ungültige UTF-8-Folgen und unnötiges UTF-16 werden abgelehnt', () => {
  for (const payload of [
    [0x81, 0x80], [0x82, 0xc0, 0x80], [0x83, 0xed, 0xa0, 0x80],
    [0x84, 0xf4, 0x90, 0x80, 0x80], [0xf9, 1, 65, 0], [0xf9, 0]
  ]) invalid(() => decodeImage(bytes(...payload)));
});

test('Bytecode · Größen-, Text-, Tiefen- und Eintragsgrenzen gelten in beide Richtungen', () => {
  invalid(() => decodeImage(new Uint8Array(4 * 1024 * 1024 + 1)));
  invalid(() => encodeImage(Array(128).fill('a'.repeat(32768))));
  invalid(() => encodeImage('a'.repeat(32769)));
  const text = new Uint8Array(9 + 32769).fill(65);
  text.set(bytes(0xf6, 0x81, 0x80, 0x02));
  invalid(() => decodeImage(text));
  let nested = 0;
  for (let i = 0; i < 160; i++) nested = [nested];
  roundTrip(nested);
  invalid(() => encodeImage([nested]));
  invalid(() => decodeImage(bytes(...Array(161).fill(0xc1), 0)));
  invalid(() => encodeImage(Array(1_000_000)));
  // A pair of elements, then a list of 999,998 zeros. The total includes the root.
  const bomb = new Uint8Array(5 + 1 + 4 + 999998 + 1);
  bomb.set(bytes(0xc2, 0xf7, 0xbe, 0x84, 0x3d));
  invalid(() => decodeImage(bomb));
});

test('Bytecode · JSON-Datenfelder ohne Getter und Zyklen, gemeinsame Teilobjekte erlaubt', () => {
  const cyclic = {};
  cyclic.loop = [cyclic];
  for (const x of [undefined, 1n, Symbol(), new Date(), new Map(), new Uint8Array(1),
    () => 1, cyclic, [1, , 3], { [Symbol('test')]: 1 },
    { get field() { assert.fail('Ein Getter wurde ausgeführt'); } }
  ]) invalid(() => encodeImage(x));
  const shared = { x: 3 };
  roundTrip([shared, shared]);
});
