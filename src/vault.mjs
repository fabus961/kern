// Optional external storage. Planning and decoding require no network or private keys.
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdtemp, writeFile, readFile, lstat, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { verifyBundle } from './ledger.mjs'

const magic = Buffer.from('KERNVAULT01\n')
const limit = 128 * 1024 * 1024,
  day = 86400000
const json = JSON.stringify
const hash = (data) => createHash('sha256').update(data).digest('hex')
function requireValue(ok, code = 'FORMAT') {
  if (!ok) throw Object.assign(Error('Vault ' + code), { code: 'VAULT_' + code })
}
function fields(value, names) {
  const keys = names.split(' ')
  requireValue(
    value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      Object.keys(value).length === keys.length &&
      keys.every((name) => Object.hasOwn(value, name)),
  )
}
function decode(s) {
  const bytes = Buffer.from(s, 'base64url')
  requireValue(bytes.toString('base64url') === s)
  return bytes
}

// The length table preserves segment and row boundaries. Already compressed GCM
// frames are stored as bytes, never decrypted or recompressed.
function encode(bundle, checkpoint, trusted) {
  const info = verifyBundle(bundle, checkpoint, trusted)
  const blocks = []
  const parts = bundle.parts.map(({ version, id, first, parent, rows, tip }) => {
    const lengths = rows.map((row) => {
      const [iv, encrypted] = row.split('.')
      const a = decode(iv),
        b = decode(encrypted)
      requireValue(a.length === 12 && b.length >= 16)
      blocks.push(a, b)
      return a.length + b.length
    })
    return { version, id, first, parent, lengths, tip }
  })
  const header = Buffer.from(json({ checkpoint, parts }))
  requireValue(header.length <= 4 * 1024 * 1024, 'SIZE')
  const length = Buffer.alloc(4)
  length.writeUInt32BE(header.length)
  const body = Buffer.concat([magic, length, header, ...blocks])
  requireValue(body.length <= limit, 'SIZE')
  return { body, info }
}

export function decodeVault(raw, trusted) {
  requireValue(
    Buffer.isBuffer(raw) &&
      raw.length <= limit &&
      raw.length > magic.length + 4 &&
      raw.subarray(0, magic.length).equals(magic),
  )
  const size = raw.readUInt32BE(magic.length)
  let offset = magic.length + 4
  requireValue(size <= 4 * 1024 * 1024 && offset + size < raw.length)
  const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(
    raw.subarray(offset, offset + size),
  )
  offset += size
  const header = JSON.parse(text)
  fields(header, 'checkpoint parts')
  requireValue(json(header) === text && Array.isArray(header.parts) && header.parts.length <= 4096)
  const { checkpoint } = header
  let count = 0
  const parts = header.parts.map((part) => {
    fields(part, 'version id first parent lengths tip')
    const { version, id, first, parent, lengths, tip } = part
    requireValue(Array.isArray(lengths) && lengths.length > 0 && lengths.length <= 64)
    const rows = lengths.map((length) => {
      requireValue(
        ++count <= 100000 &&
          Number.isSafeInteger(length) &&
          length >= 28 &&
          length <= 16 * 1024 * 1024 &&
          offset + length <= raw.length,
      )
      const row = raw.subarray(offset, offset + length)
      offset += length
      return row.subarray(0, 12).toString('base64url') + '.' + row.subarray(12).toString('base64url')
    })
    return { version, id, first, parent, rows, tip }
  })
  requireValue(offset === raw.length)
  const bundle = { version: 1, parts }
  const info = verifyBundle(bundle, checkpoint, trusted)
  return { bundle, checkpoint, info }
}

const positive = (n) => Number.isSafeInteger(n) && n > 0
const matches = (pattern, value) => typeof value === 'string' && pattern.test(value)
function utc(value) {
  requireValue(matches(/^\d{4}-\d\d-\d\d$/, value), 'DATE')
  const n = Date.parse(value + 'T00:00:00.000Z')
  requireValue(Number.isFinite(n) && new Date(n).toISOString().slice(0, 10) === value, 'DATE')
  return n
}
const ceil = (value, denom) => (value + denom - 1n) / denom
const gib = 1073741824n
function micro(value) {
  requireValue(matches(/^(0|[1-9]\d{0,6})(\.\d{1,6})?$/, value), 'PRICE')
  const [whole, fraction = ''] = value.split('.')
  return BigInt(whole) * 1000000n + BigInt(fraction.padEnd(6, '0'))
}
const usd = (value) => String(value / 1000000n) + '.' + String(value % 1000000n).padStart(6, '0')
function quote(p, bytes, created) {
  fields(p, 'bucket region owner prefix retainUntil storageClass maxBytes maxUsd rates')
  requireValue(
    matches(/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/, p.bucket) &&
      matches(/^[a-z]{2}-[a-z]{2,20}-\d{1,2}$/, p.region) &&
      matches(/^\d{12}$/, p.owner) &&
      matches(/^[A-Za-z0-9][A-Za-z0-9_-]{0,62}$/, p.prefix),
    'TARGET',
  )
  requireValue(['STANDARD', 'GLACIER_IR'].includes(p.storageClass), 'CLASS')
  requireValue(positive(bytes) && bytes <= limit && positive(p.maxBytes) && p.maxBytes <= limit, 'SIZE')
  const days = (utc(p.retainUntil) - utc(created)) / day
  requireValue(days >= 1 && days <= 36525, 'DATE')
  const instant = p.storageClass === 'GLACIER_IR'
  const billedBytes = instant ? Math.max(bytes, 131072) : bytes
  const billedDays = instant ? Math.max(days, 90) : days
  fields(p.rates, 'gibMonth write1000 read1000 retrievalGib transferGib')
  const r = Object.fromEntries(Object.entries(p.rates).map(([name, value]) => [name, micro(value)]))
  const cap = micro(p.maxUsd)
  requireValue(
    cap > 0n &&
      r.gibMonth > 0n &&
      r.write1000 > 0n &&
      r.read1000 > 0n &&
      (!instant || r.retrievalGib > 0n),
    'PRICE',
  )
  // Price 30-day units, including one extra day, both downloads, and round each component up.
  const storage = ceil(BigInt(billedBytes) * BigInt(billedDays + 1) * r.gibMonth, gib * 30n)
  const requests = ceil(4n * r.write1000 + 4n * r.read1000, 1000n)
  const downloads = ceil(2n * BigInt(billedBytes) * (r.retrievalGib + r.transferGib), gib)
  const total = storage + requests + downloads
  return {
    days,
    billedBytes,
    billedDays,
    storageUsd: usd(storage),
    requestsUsd: usd(requests),
    downloadsUsd: usd(downloads),
    estimatedUsd: usd(total),
    withinBudget: total <= cap && billedBytes <= p.maxBytes,
  }
}
function describe(policy, created, object) {
  fields(object, 'id first last tip portableBytes bytes sha256')
  requireValue(
    matches(/^[\w-]{22}$/, object.id) &&
      positive(object.first) &&
      positive(object.last) &&
      object.last >= object.first &&
      positive(object.portableBytes) &&
      object.portableBytes <= limit &&
      [object.sha256, object.tip].every((x) => matches(/^[0-9a-f]{64}$/, x)),
  )
  const cost = quote(policy, object.bytes, created)
  const key =
    policy.prefix + '/v1/' + object.id + '/' + String(object.first).padStart(16, '0') + '.kvault'
  const plan = { version: 1, created, policy, key, object, cost }
  return { ...plan, approval: hash(json(plan)) }
}
function prepare(bundle, checkpoint, trusted, policy, created) {
  const { info, body } = encode(bundle, checkpoint, trusted)
  const object = {
    id: info.id,
    first: info.first,
    last: info.last,
    tip: info.tip,
    portableBytes: info.bytes,
    bytes: body.length,
    sha256: hash(body),
  }
  return { plan: describe(structuredClone(policy), created, object), body }
}
export function planVault(bundle, checkpoint, trusted, policy) {
  return prepare(bundle, checkpoint, trusted, policy, new Date().toISOString().slice(0, 10)).plan
}

export function encodeVault(bundle, checkpoint, trusted) {
  return encode(bundle, checkpoint, trusted).body
}

// AWS CLI v2 owns authentication, TLS and request signing. Never print its
// environment, raw errors or responses. No shell, endpoint or flags from a plan.
const execute = promisify(execFile)
async function request(plan, operation, args = [], body) {
  const { bucket, region, owner } = plan.policy
  const flags = [
    's3api',
    operation,
    '--bucket',
    bucket,
    '--region',
    region,
    '--expected-bucket-owner',
    owner,
    '--output',
    'json',
    '--no-cli-pager',
    '--no-paginate',
    ...args,
  ]
  const download = operation === 'get-object'
  const dir = body || download ? await mkdtemp(join(tmpdir(), 'kern-vault-')) : undefined
  try {
    const file = dir && join(dir, 'payload')
    if (body) {
      await writeFile(file, body, { mode: 0o600, flag: 'wx' })
      flags.push('--body', file)
    }
    if (download) flags.push(file)
    let data
    try {
      const { stdout } = await execute('aws', flags, {
        timeout: 120000,
        maxBuffer: 65536,
        windowsHide: true,
        env: {
          ...process.env,
          AWS_IGNORE_CONFIGURED_ENDPOINT_URLS: 'true',
          AWS_MAX_ATTEMPTS: '1',
          AWS_CLI_AUTO_PROMPT: 'off',
          AWS_PAGER: '',
        },
      })
      data = JSON.parse(stdout)
    } catch (error) {
      requireValue(false, error.code === 'ENOENT' ? 'CLI' : 'AWS')
    }
    requireValue(data && typeof data === 'object', 'AWS')
    if (!download) return data
    const stat = await lstat(file)
    requireValue(stat.isFile() && stat.size === plan.object.bytes, 'CONTENT')
    return { data, raw: await readFile(file) }
  } finally {
    if (dir) await rm(dir, { recursive: true, force: true })
  }
}
function reviewed(plan) {
  const p = structuredClone(plan)
  requireValue(p && json(p) === json(describe(p.policy, p.created, p.object)), 'PLAN')
  return p
}
function pin(id) {
  requireValue(matches(/^[\w.~+/=-]{1,1024}$/, id) && id !== 'null', 'VERSION')
  return id
}
async function current(plan) {
  const { key } = plan
  const list = await request(plan, 'list-object-versions', ['--prefix', key, '--max-keys', '2'])
  const versions = list.Versions ?? []
  requireValue(
    list.IsTruncated === false &&
      (list.DeleteMarkers ?? []).length === 0 &&
      Array.isArray(versions) &&
      versions.length <= 1,
    'CONFLICT',
  )
  if (versions.length === 0) return
  requireValue(versions[0].Key === key && versions[0].IsLatest === true, 'CONFLICT')
  return pin(versions[0].VersionId)
}
async function readPinned(plan, id, trusted, allowExpired = false) {
  const args = ['--key', plan.key, '--version-id=' + pin(id)]
  const meta = await request(plan, 'head-object', args)
  const until = utc(plan.policy.retainUntil)
  requireValue(meta.VersionId === id && meta.ContentLength === plan.object.bytes, 'CONTENT')
  const metadataOk =
    meta.ObjectLockMode === 'COMPLIANCE' &&
    Date.parse(meta.ObjectLockRetainUntilDate) === until &&
    (meta.StorageClass ?? 'STANDARD') === plan.policy.storageClass &&
    meta.ObjectLockLegalHoldStatus !== 'ON'
  if (!allowExpired) requireValue(metadataOk && until > Date.now(), 'RETENTION')
  const { data, raw } = await request(plan, 'get-object', [
    ...args,
    '--range',
    'bytes=0-' + (plan.object.bytes - 1),
  ])
  requireValue(data.VersionId === id && hash(raw) === plan.object.sha256, 'CONTENT')
  const decoded = decodeVault(raw, trusted)
  const { id: ledger, tip, first, last, portableBytes } = plan.object
  requireValue(
    ledger === decoded.info.id &&
      first === decoded.info.first &&
      last === decoded.info.last &&
      tip === decoded.info.tip &&
      portableBytes === decoded.info.bytes,
    'CONTENT',
  )
  const protectedNow = metadataOk && until > Date.now()
  requireValue(allowExpired || protectedNow, 'RETENTION')
  return { ...decoded, protected: protectedNow }
}
async function attest(plan, id, trusted) {
  await readPinned(plan, id, trusted)
  return { version: 1, plan, versionId: id }
}
export async function reconcileVault(plan, trusted) {
  const p = reviewed(plan)
  return attest(p, pin(await current(p)), trusted)
}
export async function lockVault(plan, bundle, checkpoint, trusted, approval) {
  const p = reviewed(plan)
  requireValue(matches(/^[a-f0-9]{64}$/, approval) && approval === p.approval, 'APPROVAL')
  requireValue(p.cost.withinBudget, 'BUDGET')
  const prepared = prepare(bundle, checkpoint, trusted, p.policy, p.created)
  requireValue(json(prepared.plan) === json(p), 'PLAN')
  const fresh = () => requireValue(p.created === new Date().toISOString().slice(0, 10), 'STALE')
  fresh()
  const versioning = await request(p, 'get-bucket-versioning')
  requireValue(versioning.Status === 'Enabled', 'BUCKET')
  const config = await request(p, 'get-object-lock-configuration')
  requireValue(config.ObjectLockConfiguration?.ObjectLockEnabled === 'Enabled', 'BUCKET')
  let id = await current(p)
  if (!id) {
    fresh()
    const result = await request(
      p,
      'put-object',
      [
        '--key',
        p.key,
        '--if-none-match',
        '*',
        '--storage-class',
        p.policy.storageClass,
        '--object-lock-mode',
        'COMPLIANCE',
        '--object-lock-retain-until-date',
        p.policy.retainUntil + 'T00:00:00Z',
        '--checksum-algorithm',
        'SHA256',
        '--checksum-sha256',
        Buffer.from(p.object.sha256, 'hex').toString('base64'),
      ],
      prepared.body,
    )
    id = pin(result.VersionId)
  }
  return attest(p, id, trusted)
}

async function pinned(receipt, trusted, allowExpired) {
  const copy = structuredClone(receipt)
  fields(copy, 'version plan versionId')
  requireValue(copy.version === 1, 'VERSION')
  const plan = reviewed(copy.plan)
  const result = await readPinned(plan, copy.versionId, trusted, allowExpired)
  return { ...result, versionId: copy.versionId, retainUntil: plan.policy.retainUntil }
}
export async function verifyVault(receipt, trusted) {
  const { info, protected: active, versionId, retainUntil } = await pinned(receipt, trusted, false)
  return { info, protected: active, versionId, retainUntil }
}
export async function recoverVault(receipt, trusted) {
  return pinned(receipt, trusted, true)
}
