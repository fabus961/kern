import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash, generateKeyPairSync } from 'node:crypto'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { createLedger, generateLedgerKey, writeBundle } from '../src/ledger.mjs'
import {
  encodeVault,
  decodeVault,
  planVault,
  lockVault,
  reconcileVault,
  verifyVault,
  recoverVault,
} from '../src/vault.mjs'
import { quote } from '../src/vault-cost.mjs'
import { vaultCommand } from '../src/vault-cli.mjs'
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
  return {
    root,
    key,
    book,
    publicKey,
    bundle,
    point,
    plan,
    secret: privateKey.export({ format: 'pem', type: 'pkcs8' }),
  }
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

// Execute a private stand-in through the real argument and temporary-file path.
// An isolated search path prevents accidental use of the developer's AWS CLI.
async function service(t, f) {
  const { root, plan } = f
  const old = process.env.PATH
  t.after(() => {
    process.env.PATH = old
  })
  const source = `#!${process.execPath}
 const fs=require('node:fs'), assert=require('node:assert/strict')
 const p=${JSON.stringify(plan)}
 const [,,api,op,...args]=process.argv
 const arg=name=>args[args.indexOf('--'+name)+1]
 const file=__dirname+'/remote'
 fs.appendFileSync(__dirname+'/calls',op+'\\n')
 assert.equal(api,'s3api')
 for(const k of ['bucket','region'])assert.equal(arg(k),p.policy[k])
 assert.equal(arg('expected-bucket-owner'),p.policy.owner)
 assert.equal(process.env.AWS_IGNORE_CONFIGURED_ENDPOINT_URLS,'true')
 assert.equal(process.env.AWS_MAX_ATTEMPTS,'1')
 const mode=fs.existsSync(__dirname+'/mode')?fs.readFileSync(__dirname+'/mode','utf8'):''
 const v={VersionId:'pinned+1'}
 let data
 switch(op){
 case 'get-bucket-versioning':data={Status:mode==='disabled'?'Suspended':'Enabled'};break
 case 'get-object-lock-configuration':data={ObjectLockConfiguration:{ObjectLockEnabled:'Enabled'}};break
 case 'list-object-versions':
 assert.equal(arg('prefix'),p.key)
 data={IsTruncated:mode==='truncated',Versions:fs.existsSync(file)?[{...v,Key:p.key,IsLatest:true}]:[],DeleteMarkers:mode==='deleted'?[v]:[]};break
 case 'put-object':
 assert.equal(arg('if-none-match'),'*')
 assert.equal(arg('key'),p.key)
 assert.equal(arg('object-lock-mode'),'COMPLIANCE')
 assert.equal(arg('object-lock-retain-until-date'),p.policy.retainUntil+'T00:00:00Z')
 assert.equal(arg('checksum-sha256'),Buffer.from(p.object.sha256,'hex').toString('base64'))
 assert.equal(fs.statSync(arg('body')).mode&63,0)
 fs.copyFileSync(arg('body'),file,fs.constants.COPYFILE_EXCL)
 if(mode==='timeout'){console.error('sensitive diagnostic');process.exit(1)}
 data=v;break
 case 'head-object':
 assert(args.includes('--version-id=pinned+1'))
 data={...v,ContentLength:p.object.bytes,ObjectLockMode:mode==='governed'?'GOVERNANCE':'COMPLIANCE',
 ObjectLockRetainUntilDate:mode==='expired'?'2001-01-01T00:00:00Z':p.policy.retainUntil+'T00:00:00Z'}
 break
 case 'get-object':
 assert(args.includes('--version-id=pinned+1'))
 assert.equal(arg('range'),'bytes=0-'+(p.object.bytes-1))
 const raw=fs.readFileSync(file)
 if(mode==='damaged')raw[0]^=1
 fs.writeFileSync(args.at(-1),raw)
 data=v;break
 default:process.exit(1)
 }
 console.log(JSON.stringify(data))
 `
  await writeFile(join(root, 'aws'), source, { mode: 0o700 })
  process.env.PATH = root
  return {
    mode: (value) => writeFile(join(root, 'mode'), value),
    calls: () => readFile(join(root, 'calls'), 'utf8'),
  }
}
const remote = { skip: process.platform === 'win32' }
test('L-15 · policy, approval and budget fail before any storage request', remote, async (t) => {
  const f = await fixture(t)
  const { bundle, point, publicKey, plan } = f
  const { calls, mode } = await service(t, f)
  const lock = (p, hash = p.approval) => lockVault(p, bundle, point, publicKey, hash)
  await assert.rejects(lock(plan, 'wrong'), { code: 'VAULT_APPROVAL' })
  await assert.rejects(lock({ ...plan, key: 'other' }), { code: 'VAULT_PLAN' })
  await assert.rejects(lock(planVault(bundle, point, publicKey, { ...policy, maxBytes: 1 })), {
    code: 'VAULT_BUDGET',
  })
  const { approval, ...old } = plan
  old.created = new Date(Date.now() - 86400000).toISOString().slice(0, 10)
  old.cost = quote(old.policy, old.object.bytes, old.created)
  const stale = { ...old, approval: createHash('sha256').update(JSON.stringify(old)).digest('hex') }
  assert.notEqual(stale.approval, approval)
  await assert.rejects(lock(stale), { code: 'VAULT_STALE' })
  await assert.rejects(calls(), { code: 'ENOENT' })
  await mode('disabled')
  await assert.rejects(lock(plan), { code: 'VAULT_BUCKET' })
  assert.equal(await calls(), 'get-bucket-versioning\n')
})
test(
  'L-15 · lost response reconciles once, no duplicate writes or false receipts',
  remote,
  async (t) => {
    const f = await fixture(t)
    const { bundle, point, publicKey, plan } = f
    const { calls, mode } = await service(t, f)
    const lock = () => lockVault(plan, bundle, point, publicKey, plan.approval)
    const reconcile = () => reconcileVault(plan, publicKey)
    await mode('timeout')
    await assert.rejects(
      lock(),
      (error) => error.code === 'VAULT_AWS' && !String(error).includes('sensitive'),
    )
    await mode('')
    const receipt = await reconcile()
    assert.deepEqual(receipt, { version: 1, plan, versionId: 'pinned+1' })
    assert.deepEqual(await lock(), receipt)
    for (const [name, code] of [
      ['truncated', 'CONFLICT'],
      ['deleted', 'CONFLICT'],
      ['governed', 'RETENTION'],
      ['expired', 'RETENTION'],
      ['damaged', 'CONTENT'],
    ]) {
      await mode(name)
      await assert.rejects(reconcile(), { code: 'VAULT_' + code })
    }
    assert.equal((await calls()).split('put-object').length, 2)
  },
)

test(
  'L-16 · verified retirement and recovery stay pinned despite a current marker',
  remote,
  async (t) => {
    const f = await fixture(t)
    const { root, book, bundle, point, publicKey, plan } = f
    const { mode, calls } = await service(t, f)
    const receipt = await lockVault(plan, bundle, point, publicKey, plan.approval)
    const backup = join(root, 'backup')
    await writeBundle(backup, bundle)
    const options = { receipt, checkpoint: point, trusted: publicKey }
    await assert.rejects(verifyVault({ ...receipt, versionId: 'null' }, publicKey), {
      code: 'VAULT_VERSION',
    })
    await assert.rejects(verifyVault(receipt, generateKeyPairSync('ed25519').publicKey), {
      code: 'LEDGER_SIGNATURE',
    })
    await mode('expired')
    await assert.rejects(book.archive(backup, options), { code: 'VAULT_RETENTION' })
    assert.equal((await recoverVault(receipt, publicKey)).protected, false)
    assert.equal((await book.verify()).tip, point.tip)
    await mode('deleted')
    const proof = await verifyVault(receipt, publicKey)
    assert.equal(proof.protected, true)
    const copy = await recoverVault(receipt, publicKey)
    assert.deepEqual(copy.bundle, bundle)
    assert.deepEqual(copy.checkpoint, point)
    assert.equal((await book.archive(backup, options)).first, point.last + 1)
    assert.equal((await calls()).split('list-object-versions').length, 2)
  },
)

test('L-15 · policy input rejects duplicated approval fields and oversized files', async (t) => {
  const { root, bundle, point, publicKey } = await fixture(t)
  const paths = ['bundle', 'point', 'public', 'policy', 'out'].map((name) => join(root, name))
  await writeBundle(paths[0], bundle)
  await writeBundle(paths[1], point)
  await writeFile(paths[2], publicKey.export({ format: 'pem', type: 'spki' }), { mode: 0o600 })
  for (const raw of ['{"maxUsd":"0.000001",' + JSON.stringify(policy).slice(1), ' '.repeat(8193)]) {
    await writeFile(paths[3], raw)
    await assert.rejects(vaultCommand(['plan', ...paths], assert.fail), { code: 'VAULT_POLICY' })
    await assert.rejects(readFile(paths[4]), { code: 'ENOENT' })
  }
})
test('L-16 · a receipt for a different range cannot retire newer details', remote, async (t) => {
  const f = await fixture(t)
  const { root, book, bundle, point, publicKey, plan } = f
  await service(t, f)
  const receipt = await lockVault(plan, bundle, point, publicKey, plan.approval)
  await book.test()
  const tip = (await book.verify()).tip
  const backup = join(root, 'newer')
  await writeBundle(backup, await book.export())
  const newer = await book.checkpoint(f.secret)
  await assert.rejects(book.archive(backup, { receipt, checkpoint: newer, trusted: publicKey }), {
    code: 'LEDGER_RECEIPT',
  })
  assert.equal((await book.verify()).tip, tip)
})
