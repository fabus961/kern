// Optional external storage. Planning and decoding require no network or private keys.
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
      matches(/^[a-z]{2}-[a-z]+-\d+$/, p.region) &&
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
