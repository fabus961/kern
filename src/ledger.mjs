// Local, single-writer storage. Only HEAD is mutable. Sealed segments use their content digest.
import { open, lstat, mkdir, rename, unlink, link, realpath } from 'node:fs/promises'
import { constants } from 'node:fs'
import { resolve, join, dirname, sep, basename } from 'node:path'
import {
  KeyObject,
  createHash,
  randomUUID,
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  sign,
  verify,
} from 'node:crypto'
import * as Kern from './kern.mjs'
import { ledgerEngine } from './ledger-core.mjs'

const core = ledgerEngine(Kern)
const ensure = core.require
const json = JSON.stringify
const hash = (data) => createHash('sha256').update(data).digest('hex')
const maximum = 128 * 1024 * 1024
const defaultBudget = 64 * 1024 * 1024
const segmentBytes = 256 * 1024
const fileLimit = 16 * 1024 * 1024
const frameLimit = 100000
const byteLength = (o) => Buffer.byteLength(json(o))
export const generateLedgerKey = core.generateKey

function permissions(s, dir = false) {
  ensure(dir ? s.isDirectory() : s.isFile() && s.nlink === 1, 'FILE')
  if (process.platform !== 'win32')
    ensure(!(s.mode & 0o077) && s.uid === process.getuid(), 'PERMISSIONS')
}
async function checkDirectory(dir) {
  permissions(await lstat(dir), true)
}
async function readFile(file, max = fileLimit) {
  const s = await lstat(file)
  permissions(s)
  ensure(s.size <= max, 'SIZE')
  const h = await open(file, constants.O_RDONLY | (constants.O_NOFOLLOW || 0))
  try {
    const f = await h.stat()
    permissions(f)
    ensure(s.ino === f.ino && s.dev === f.dev && f.size === s.size, 'FILE')
    // Read exactly the approved size. Never follow a growing file to EOF.
    const raw = Buffer.alloc(f.size)
    let offset = 0
    while (offset < raw.length) {
      const { bytesRead } = await h.read(raw, offset, raw.length - offset, offset)
      ensure(bytesRead > 0, 'FILE')
      offset += bytesRead
    }
    const after = await h.stat()
    permissions(after)
    ensure(after.size === f.size && after.mtimeMs === f.mtimeMs && after.ctimeMs === f.ctimeMs, 'FILE')
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(raw)
  } finally {
    await h.close()
  }
}
async function syncDirectory(dir) {
  if (process.platform === 'win32') return
  const handle = await open(dir, 'r')
  try {
    await handle.sync()
  } finally {
    await handle.close()
  }
}
async function writeNew(path, text) {
  const handle = await open(path, 'wx', 0o600)
  try {
    await handle.writeFile(text)
    await handle.sync()
  } finally {
    await handle.close()
  }
}
async function publish(dir, name, text, replace = false) {
  const temp = join(dir, '.pending-' + randomUUID()),
    target = join(dir, name)
  try {
    await writeNew(temp, text)
    if (replace) await rename(temp, target)
    else {
      await link(temp, target)
      await unlink(temp)
    }
    await syncDirectory(dir)
  } finally {
    await unlink(temp).catch(() => {})
  }
}
function checkedJSON(raw) {
  let value
  try {
    value = JSON.parse(raw)
  } catch {
    ensure(false)
  }
  ensure(json(value) === raw)
  return value
}
function budgetOK(n) {
  ensure(Number.isSafeInteger(n) && n >= 1024 && n <= maximum, 'BUDGET')
}
function stats(parts, budget) {
  const first = parts[0],
    last = parts.at(-1)
  const count = parts.reduce((n, p) => n + p.rows.length, 0)
  return {
    id: first.id,
    first: first.first,
    last: last.first + last.rows.length - 1,
    count,
    tip: last.tip,
    previous: first.parent,
    segments: parts.length,
    bytes: byteLength({ version: 1, parts }),
    budget,
  }
}
function structure(parts, budget) {
  ensure(Array.isArray(parts) && parts.length && parts.length <= 4096)
  budgetOK(budget)
  let previous,
    total = 0
  for (const p of parts) {
    ensure(
      p &&
        Array.isArray(p.rows) &&
        p.rows.length &&
        p.rows.length <= core.width &&
        Number.isSafeInteger(p.first) &&
        p.first > 0 &&
        Number.isSafeInteger(p.first + p.rows.length),
    )
    core.header(p)
    if (previous)
      ensure(
        p.id === previous.id &&
          p.first === previous.first + previous.rows.length &&
          p.parent === previous.tip,
      )
    previous = p
    total += p.rows.length
    ensure(total <= frameLimit && byteLength(p) < fileLimit, 'SIZE')
  }
  const info = stats(parts, budget)
  ensure(info.bytes <= budget, 'BUDGET')
  return info
}
async function scan(k, parts, budget, seq) {
  const info = structure(parts, budget)
  let selected, tail
  const events = [],
    quota = { left: maximum }
  for (const part of parts) {
    tail = await core.read(k, part, seq, quota)
    if (tail.selected) selected = tail.selected
    core.extend(events, tail)
  }
  if (seq !== undefined) ensure(selected, 'SEQUENCE')
  return { info, events, tail, selected, left: quota.left }
}
function pack(parts) {
  return { version: 1, parts }
}
function unpack(data) {
  ensure(data && data.version === 1 && Object.keys(data).sort().join(',') === 'parts,version', 'FORMAT')
  return data.parts
}
async function readHead(dir) {
  await checkDirectory(dir)
  const head = checkedJSON(await readFile(join(dir, 'HEAD')))
  ensure(
    head?.version === 1 &&
      Object.keys(head).sort().join() === 'active,budget,sealed,version' &&
      Array.isArray(head.sealed) &&
      head.sealed.length < 4096,
  )
  budgetOK(head.budget)
  let size = 0
  const parts = []
  for (const name of head.sealed) {
    ensure(typeof name === 'string' && /^[a-f0-9]{64}$/.test(name))
    const text = await readFile(join(dir, name + '.segment'), Math.min(fileLimit, head.budget - size))
    size += Buffer.byteLength(text)
    ensure(size <= head.budget && hash(text) === name)
    parts.push(checkedJSON(text))
  }
  parts.push(head.active)
  structure(parts, head.budget)
  return { parts, budget: head.budget }
}
async function commit(dir, parts, budget, replace = true, already = 0) {
  const info = structure(parts, budget)
  const sealed = []
  for (const part of parts.slice(0, -1)) {
    const text = json(part),
      name = hash(text)
    if (sealed.length < already) {
      sealed.push(name)
      continue
    }
    try {
      await publish(dir, name + '.segment', text)
    } catch (e) {
      if (e.code !== 'EEXIST') throw e
      ensure((await readFile(join(dir, name + '.segment'))) === text)
    }
    sealed.push(name)
  }
  const head = json({ version: 1, budget, sealed, active: parts.at(-1) })
  ensure(Buffer.byteLength(head) <= fileLimit, 'SIZE')
  await publish(dir, 'HEAD', head, replace)
  return info
}
async function locked(dir, task) {
  await checkDirectory(dir)
  const file = join(dir, 'LOCK')
  let handle
  try {
    handle = await open(file, 'wx', 0o600)
  } catch (e) {
    if (e.code === 'EEXIST') ensure(false, 'BUSY')
    throw e
  }
  try {
    return await task()
  } finally {
    await handle.close()
    await unlink(file)
  }
}

async function exists(path) {
  try {
    await lstat(path)
    return true
  } catch (error) {
    if (error.code === 'ENOENT') return false
    throw error
  }
}
async function independentKey(path) {
  // Resolve the containing directory once and keep generated secrets out of the history.
  const owner = await realpath(dirname(resolve(path)))
  let cursor = owner
  while (dirname(cursor) !== cursor) {
    ensure(basename(cursor) !== '.kern-ledger' && !(await exists(join(cursor, 'HEAD'))), 'KEY_LOCATION')
    cursor = dirname(cursor)
  }
  return join(owner, basename(path))
}
async function newFile(path, text) {
  const destination = resolve(path)
  await publish(dirname(destination), basename(destination), text)
}
export async function readLedgerKey(path) {
  const secret = (await readFile(path, 256)).trim()
  await core.key(secret)
  return secret
}
export async function writeLedgerKey(path) {
  await newFile(await independentKey(path), generateLedgerKey() + '\n')
}
export async function readBundle(path, { checkpoint = false } = {}) {
  return checkedJSON(await readFile(path, checkpoint ? 4096 : maximum))
}
export async function writeBundle(path, data) {
  const raw = json(data)
  ensure(Buffer.byteLength(raw) <= maximum, 'SIZE')
  await newFile(path, raw)
}

export async function writeSigningKey(path) {
  path = await independentKey(path)
  ensure(!(await exists(path)) && !(await exists(path + '.pub')), 'KEY_EXISTS')
  const pair = generateKeyPairSync('ed25519')
  await newFile(path, pair.privateKey.export({ format: 'pem', type: 'pkcs8' }))
  await newFile(path + '.pub', pair.publicKey.export({ format: 'pem', type: 'spki' }))
}
export async function readSigningKey(path) {
  return readFile(path, 4096)
}
// A Merkle commitment to ordered frame digests. Promote an unpaired rightmost subtree.
function merkle(ids) {
  let level = ids.map((id) => hash(Buffer.from('00' + id, 'hex')))
  while (level.length > 1) {
    const parents = []
    for (let i = 0; i < level.length; i += 2) {
      parents.push(
        i + 1 === level.length ? level[i] : hash(Buffer.from('01' + level[i] + level[i + 1], 'hex')),
      )
    }
    level = parents
  }
  return level[0]
}
function statement(info, ids) {
  return {
    version: 1,
    id: info.id,
    first: info.first,
    previous: info.previous,
    last: info.first + ids.length - 1,
    tip: ids.at(-1),
    root: merkle(ids),
  }
}
const signed = (body) => Buffer.from('KernLedger-Checkpoint-v1\n' + json(body))
function checkPoint(info, ids, checkpoint, trusted, exact) {
  ensure(
    checkpoint &&
      Number.isSafeInteger(checkpoint.last) &&
      checkpoint.last >= info.first &&
      checkpoint.last <= info.last &&
      (!exact || checkpoint.last === info.last),
    'RANGE',
  )
  const expected = statement(info, ids.slice(0, checkpoint.last - info.first + 1))
  const signature = checkpoint.signature
  ensure(
    typeof signature === 'string' &&
      signature.length === 86 &&
      json(checkpoint) === json({ ...expected, signature }),
    'CHECKPOINT',
  )
  // Verification accepts an explicit public key only.
  const material = Buffer.isBuffer(trusted) ? trusted.toString('utf8') : trusted
  const isPublicObject = trusted instanceof KeyObject && trusted.type === 'public'
  ensure(
    isPublicObject ||
      (typeof material === 'string' &&
        /^-----BEGIN PUBLIC KEY-----[\r\n]+[a-zA-Z0-9+/=\r\n]+-----END PUBLIC KEY-----\s*$/.test(
          material,
        )),
    'PUBLIC_KEY',
  )
  const pub = isPublicObject ? trusted : createPublicKey(trusted)
  const bytes = Buffer.from(signature, 'base64url')
  ensure(
    pub.asymmetricKeyType === 'ed25519' &&
      bytes.toString('base64url') === signature &&
      verify(null, signed(expected), pub, bytes),
    'SIGNATURE',
  )
  return { ...info, signedThrough: expected.last }
}
// A witness only sees the envelope, encrypted rows and a separately trusted public key.
export function verifyBundle(bundle, checkpoint, trusted) {
  const parts = unpack(bundle),
    info = structure(parts, maximum)
  const ids = []
  for (const p of parts) {
    let parent = p.parent
    for (const [i, row] of p.rows.entries()) {
      ensure(typeof row === 'string' && /^[\w-]{16}\.[\w-]+$/.test(row))
      parent = hash(core.context(p, p.first + i, parent) + '\n' + row)
      ids.push(parent)
    }
    ensure(parent === p.tip)
  }
  const { budget, ...verified } = checkPoint(info, ids, checkpoint, trusted, true)
  return verified
}

// Every operation reloads the committed head. The private cache only skips decoding identical data.
export function createLedger(path, { key, budget = defaultBudget } = {}) {
  const dir = resolve(path)
  budgetOK(budget)
  let cached
  async function load(k, seq) {
    const { parts, budget } = await readHead(dir)
    const fingerprint = hash(json([parts, budget]))
    const state =
      seq === undefined && cached?.fingerprint === fingerprint
        ? cached.view
        : await scan(k, parts, budget, seq)
    if (seq === undefined) cached = { fingerprint, view: state }
    return { ...state, parts, budget }
  }
  const read = async (seq) => load(await core.key(key), seq)
  async function start(parts) {
    structure(parts, budget)
    await mkdir(dir, { mode: 0o700 })
    const info = await locked(dir, () => commit(dir, parts, budget, false))
    await syncDirectory(dirname(dir))
    return info
  }
  function reviewed(info, expected) {
    if (expected !== undefined) ensure(expected === info.tip, 'STALE')
  }
  async function append(request, { expected } = {}) {
    const k = await core.key(key)
    return locked(dir, async () => {
      const state = await load(k, request.kind === 'restore' ? request.target : undefined)
      reviewed(state.info, expected)
      if (request.kind === 'restore') {
        ensure(state.selected, 'SEQUENCE')
        request = { ...request, program: JSON.parse(state.selected.source) }
      }
      const { parts, tail } = state
      const rotate = tail.part.rows.length >= core.width || byteLength(tail.part) >= segmentBytes
      const next = await core.append(k, rotate ? core.fresh(tail) : tail, request)
      ensure(state.left >= next.size, 'SIZE')
      if (rotate) parts.push(next.part)
      else parts[parts.length - 1] = next.part
      const info = await commit(dir, parts, state.budget, true, state.info.segments - 1)
      const events = [...state.events, next.event]
      cached = {
        fingerprint: hash(json([parts, state.budget])),
        view: {
          info,
          events,
          left: state.left - next.size,
          tail: {
            part: next.part,
            last: next.last,
            revision: next.revision,
            source: next.source,
            events: next.events,
          },
        },
      }
      return structuredClone({ event: next.event, value: next.value })
    })
  }
  return {
    async init(program, meta = {}) {
      const k = await core.key(key)
      const state = await core.append(k, core.fresh(), { ...meta, kind: 'init', program })
      return start([state.part])
    },
    async verify(checkpoint, trusted, { exact = false } = {}) {
      const { info, events } = await read()
      if (checkpoint === undefined && trusted === undefined) {
        ensure(!exact, 'CHECKPOINT')
        return structuredClone(info)
      }
      return checkPoint(
        info,
        events.map((e) => e.hash),
        checkpoint,
        trusted,
        exact,
      )
    },
    async checkpoint(secret, { expected } = {}) {
      const { info, events } = await read()
      reviewed(info, expected)
      const body = statement(
        info,
        events.map((e) => e.hash),
      )
      const privateKey = createPrivateKey(secret)
      ensure(privateKey.asymmetricKeyType === 'ed25519', 'SIGNATURE')
      return { ...body, signature: sign(null, signed(body), privateKey).toString('base64url') }
    },
    // For the owner's own editor export only. Never replaces or merges an existing history.
    async importLocal(bundle) {
      const parts = unpack(structuredClone(bundle))
      await scan(await core.key(key), parts, budget)
      return start(parts)
    },
    async sync(bundle, checkpoint, trusted) {
      const parts = unpack(structuredClone(bundle))
      verifyBundle(pack(parts), checkpoint, trusted)
      const k = await core.key(key)
      const candidate = await scan(k, parts, maximum)
      try {
        await checkDirectory(dir)
      } catch (e) {
        if (e.code === 'ENOENT') return start(parts)
        throw e
      }
      return locked(dir, async () => {
        const local = await load(k)
        const { id, first, last, tip } = local.info
        ensure(
          candidate.info.id === id &&
            candidate.info.first === first &&
            candidate.info.last > last &&
            candidate.events[last - first]?.hash === tip,
          'FORK',
        )
        return commit(dir, parts, local.budget, true, local.info.segments - 1)
      })
    },
    async archive(path, { expected, checkpoint, trusted, receipt } = {}) {
      // Check the external copy without holding the local writer lock. Bind
      // the result to the exact current range again inside the lock below.
      let proof
      if (receipt !== undefined) {
        ensure(checkpoint && trusted, 'CHECKPOINT')
        const { verifyVault } = await import('./vault.mjs')
        proof = await verifyVault(receipt, trusted)
      }
      const k = await core.key(key)
      ensure(!(await realpath(path)).startsWith((await realpath(dir)) + sep), 'ARCHIVE')
      return locked(dir, async () => {
        const state = await load(k)
        reviewed(state.info, expected)
        if (checkpoint !== undefined || trusted !== undefined) {
          ensure(checkpoint !== undefined && trusted !== undefined, 'CHECKPOINT')
          checkPoint(
            state.info,
            state.events.map((e) => e.hash),
            checkpoint,
            trusted,
            true,
          )
        }
        // Compare approved bytes, including every frame and its order, before retiring anything.
        const backup = await readFile(path, state.info.bytes)
        ensure(backup === json(pack(state.parts)), 'ARCHIVE')
        if (proof) {
          const { id, first, last, tip } = proof.info
          ensure(
            state.info.id === id &&
              state.info.first === first &&
              state.info.last === last &&
              state.info.tip === tip &&
              Date.parse(proof.retainUntil + 'T00:00:00Z') > Date.now(),
            'RECEIPT',
          )
        }
        const next = await core.append(k, core.fresh(state.tail), { kind: 'archive', actor: 'system' })
        const info = await commit(dir, [next.part], state.budget)
        cached = undefined
        for (const part of state.parts.slice(0, -1)) {
          const text = json(part),
            file = join(dir, hash(text) + '.segment')
          ensure((await readFile(file)) === text)
          await unlink(file)
        }
        await syncDirectory(dir)
        return info
      })
    },
    async log(filter) {
      return structuredClone(core.select((await read()).events, filter))
    },
    async why(node, options = {}) {
      ensure(typeof node === 'string' && node.length > 0 && node.length <= 512, 'QUERY')
      const { events, info } = await read()
      const recent = core.select([...events].reverse(), { limit: 10, ...options, node })
      const change = recent.find((e) => ['edit', 'patch', 'restore'].includes(e.kind))
      return { node, tip: info.tip, latestChange: change?.seq ?? null, events: structuredClone(recent) }
    },
    async run(input, { actor, ref, expected, state, mock, capture = false } = {}) {
      return append({ kind: 'run', input, actor, ref, state, mock, capture }, { expected })
    },
    async replay(seq) {
      ensure(Number.isSafeInteger(seq), 'SEQUENCE')
      const { selected } = await read(seq)
      const { event, source, capture } = selected
      ensure(event.kind === 'run' && event.replayable && capture, 'CAPTURE')
      const { input, state, mock } = capture
      const value = Kern.run(Kern.parse(source), input, { state, mock })
      ensure(hash(json(value)) === event.result, 'REPLAY')
      return { seq, revision: event.revision, result: event.result, steps: value.steps, matched: true }
    },
    async inspect(seq) {
      ensure(Number.isSafeInteger(seq), 'SEQUENCE')
      return (await read(seq)).selected.event
    },
    async program(seq) {
      const state = await read(seq)
      return JSON.parse(state.selected?.source ?? state.tail.source)
    },
    async diff(from, to) {
      ensure([from, to].every(Number.isSafeInteger), 'SEQUENCE')
      const k = await core.key(key),
        state = await load(k, from)
      const right = await scan(k, state.parts, state.budget, to)
      return core.diff(JSON.parse(state.selected.source), JSON.parse(right.selected.source))
    },
    async record(program, options = {}) {
      return (await append({ ...options, kind: 'edit', program }, options)).event
    },
    async test(options = {}) {
      return (await append({ ...options, kind: 'test' }, options)).event
    },
    async preview(changes, options = {}) {
      return (await append({ ...options, kind: 'preview', changes }, options)).event
    },
    async patch(changes, options = {}) {
      return (await append({ ...options, kind: 'patch', changes }, options)).event
    },
    async snapshot(options = {}) {
      return (await append({ ...options, kind: 'snapshot' }, options)).event
    },
    async restore(target, options = {}) {
      ensure(Number.isSafeInteger(target) && target >= 1, 'SEQUENCE')
      return (await append({ ...options, kind: 'restore', target }, options)).event
    },
    async mark(kind, ref, options = {}) {
      ensure(['approve', 'deploy'].includes(kind) && !!ref, 'ACTION')
      return (await append({ ...options, kind, ref }, options)).event
    },
    async export({ expected } = {}) {
      const { info, parts } = await read()
      reviewed(info, expected)
      return pack(parts)
    },
  }
}
