import test from 'node:test'
import assert from 'node:assert/strict'
import { generateKeyPairSync } from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { createLedger, generateLedgerKey } from '../src/ledger.mjs'
import { encodeVault, decodeVault, planVault } from '../src/vault.mjs'
const program = JSON.parse(await readFile(new URL('../examples/upload.kern.json', import.meta.url)))
const policy = {
  bucket: 'example-kern-archive',
  region: 'eu-central-1',
  owner: '123456789012',
  prefix: 'ledger',
  retainUntil: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
  storageClass: 'STANDARD',
  maxBytes: 1024 * 1024,
  maxUsd: '0.01',
  rates: {
    gibMonth: '0.03',
    write1000: '0.006',
    read1000: '0.0005',
    retrievalGib: '0',
    transferGib: '0.1',
  },
}
async function fixture(t, n = 1) {
  const root = await mkdtemp(join(tmpdir(), 'kern-vault-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const key = generateLedgerKey(),
    book = createLedger(join(root, 'local'), { key })
  await book.init(program)
  for (let i = 1; i < n; i++) await book.test()
  const { publicKey, privateKey } = generateKeyPairSync('ed25519')
  const bundle = await book.export(),
    point = await book.checkpoint(privateKey.export({ format: 'pem', type: 'pkcs8' }))
  const plan = planVault(bundle, point, publicKey, policy)
  return { root, key, book, publicKey, bundle, point, plan }
}
test('L-14 · one binary object preserves the exact signed multi-segment range', async (t) => {
  const { root, key, publicKey, bundle, point, plan } = await fixture(t, 66)
  const raw = encodeVault(bundle, point, publicKey)
  assert.equal(raw.length, plan.object.bytes)
  assert.ok(raw.length < plan.object.portableBytes * 0.85)
  assert.ok(!raw.includes('chunked'))
  assert.ok(!raw.includes(key))
  const decoded = decodeVault(raw, publicKey)
  assert.deepEqual(decoded.bundle, bundle)
  assert.deepEqual(decoded.checkpoint, point)
  assert.equal(decoded.info.signedThrough, 66)
  const copy = createLedger(join(root, 'recovered'), { key })
  await copy.sync(decoded.bundle, decoded.checkpoint, publicKey)
  assert.deepEqual(await copy.program(), program)
  for (const sample of [raw.subarray(0, -1), Buffer.concat([raw, Buffer.from('x')])])
    assert.throws(() => decodeVault(sample, publicKey))
  const changed = Buffer.from(raw)
  changed[changed.length - 1] ^= 1
  assert.throws(() => decodeVault(changed, publicKey))
  assert.throws(() => decodeVault(raw, generateKeyPairSync('ed25519').publicKey))
})
test('L-14 · planning enforces both caps, UTC dates and instant retrieval minimums offline', async (t) => {
  const { bundle, point, publicKey, plan } = await fixture(t)
  const cost = (p) => planVault(bundle, point, publicKey, { ...policy, ...p }).cost
  assert.equal(plan.cost.withinBudget, true)
  assert.equal(plan.cost.requestsUsd, '0.000026')
  assert.equal(cost({ maxBytes: 1 }).withinBudget, false)
  assert.equal(cost({ maxUsd: '0.000001' }).withinBudget, false)
  const storageClass = 'GLACIER_IR',
    rates = { ...policy.rates, retrievalGib: '0.04' }
  const cold = cost({ storageClass, rates, maxBytes: 131071 })
  assert.equal(cold.withinBudget, false)
  assert.equal(cold.billedBytes, 131072)
  assert.equal(cold.billedDays, 90)
  assert.equal(cold.storageUsd, '0.000012')
  assert.equal(cold.downloadsUsd, '0.000035')
  assert.equal(cold.estimatedUsd, '0.000073')
  for (const input of [
    { storageClass },
    { storageClass: 'DEEP_ARCHIVE' },
    { maxUsd: 1 },
    { bucket: 'bad/name' },
    { owner: '1' },
    { retainUntil: '2020-01-01' },
    { retainUntil: '2040-02-31' },
    { extra: 'ignored' },
    { rates: { ...rates, gibMonth: '0' } },
  ])
    assert.throws(() => cost(input))
})
