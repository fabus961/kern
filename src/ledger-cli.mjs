import { constants, closeSync, openSync, readSync, fstatSync } from 'node:fs'
import { parse } from './kern.mjs'
import {
  createLedger,
  readLedgerKey,
  readBundle,
  readSigningKey,
  writeSigningKey,
  verifyBundle,
  writeLedgerKey,
  writeBundle,
} from './ledger.mjs'

const spec = {
  keygen: [1],
  init: [1, 'budget'],
  enable: [1, 'budget'],
  verify: [0, 'checkpoint', 'public', 'exact'],
  'sign-key': [1],
  checkpoint: [2, 'expected'],
  witness: [3],
  sync: [3],
  'import-local': [1, 'budget'],
  archive: [1, 'expected', 'checkpoint', 'public', 'receipt'],
  log: [0, 'node', 'actor', 'kind', 'ref', 'after', 'limit'],
  why: [1, 'limit', 'after', 'ref'],
  run: [1, 'state', 'mock', 'capture'],
  replay: [1],
  inspect: [1],
  diff: [2],
  program: [0, 1],
  record: [1],
  test: [0],
  preview: [1],
  patch: [1],
  snapshot: [0],
  restore: [1],
  approve: [1],
  deploy: [1],
  export: [1, 'expected'],
}
const writes = ['run', 'record', 'test', 'preview', 'patch', 'snapshot', 'restore', 'approve', 'deploy']
// Bound bytes before allocating a program, fixture or proposal string. Kern.parse
// also enforces its UTF-16 limit and duplicate-key rule for inline JSON.
function readJSON(source) {
  if (/^\s*[\[{]/u.test(source)) return parse(source)
  const max = 3_000_000
  const fd = source === '-' ? 0 : openSync(source, constants.O_RDONLY | (constants.O_NONBLOCK || 0))
  try {
    const stat = fstatSync(fd)
    if (fd !== 0 && (!stat.isFile() || stat.size > max))
      throw Object.assign(Error(), { code: 'LEDGER_SIZE' })
    const raw = Buffer.alloc(max + 1)
    let size = 0
    while (size <= max) {
      const read = readSync(fd, raw, size, Math.min(65536, max + 1 - size), null)
      if (!read) break
      size += read
    }
    if (size > max) throw Object.assign(Error(), { code: 'LEDGER_SIZE' })
    return parse(
      new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(raw.subarray(0, size)),
    )
  } finally {
    if (fd !== 0) closeSync(fd)
  }
}

export async function ledgerCommand([action, ...args], { usage }) {
  if (action === 'vault') {
    const { vaultCommand } = await import('./vault-cli.mjs')
    return vaultCommand(args, usage)
  }
  if (!Object.hasOwn(spec, action)) usage('Unknown ledger command.')
  const allowed = [...spec[action]]
  if (!['keygen', 'sign-key', 'witness'].includes(action)) allowed.push('dir', 'key')
  if (writes.includes(action)) allowed.push('actor', 'ref', 'expected')
  const pos = [],
    opts = {}
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (!arg.startsWith('--')) {
      pos.push(arg)
      continue
    }
    const name = arg.slice(2)
    if (!allowed.includes(name) || Object.hasOwn(opts, name)) usage('Unknown or repeated ledger option.')
    if (name === 'capture' || name === 'exact') {
      opts[name] = true
      continue
    }
    const value = args[++i]
    if (!value || value.startsWith('--') || value === '-') usage('Missing ledger option value.')
    opts[name] = value
  }
  if (!allowed.includes(pos.length) || pos.filter((x) => x === '-').length > 1)
    usage('Incorrect ledger arguments.')
  if (!!opts.checkpoint !== !!opts.public || ((opts.exact || opts.receipt) && !opts.checkpoint))
    usage('Supply both --checkpoint and --public.')
  const [a, b, c] = pos
  const integer = (value) => {
    if (!/^(0|[1-9]\d*)$/.test(value) || !Number.isSafeInteger(Number(value)))
      usage('Expected an unsigned integer.')
    return Number(value)
  }
  if (action === 'keygen' || action === 'sign-key') {
    if (a === '-') usage('Choose a new private key file.')
    await (action === 'keygen' ? writeLedgerKey : writeSigningKey)(a)
    return { created: true }
  }
  if (action === 'witness')
    return verifyBundle(
      await readBundle(a),
      await readBundle(b, { checkpoint: true }),
      await readSigningKey(c),
    )
  if (!opts.key) usage('Supply --key FILE. Never pass a key as text.')
  const key = await readLedgerKey(opts.key)
  const dir = opts.dir ?? '.kern-ledger'
  const book = createLedger(dir, { key, budget: opts.budget ? integer(opts.budget) : undefined })
  const options = { actor: opts.actor, ref: opts.ref, expected: opts.expected }
  let event
  switch (action) {
    case 'init':
    case 'enable':
      return book.init(readJSON(a))
    case 'verify':
      return opts.checkpoint
        ? book.verify(
            await readBundle(opts.checkpoint, { checkpoint: true }),
            await readSigningKey(opts.public),
            { exact: opts.exact },
          )
        : book.verify()
    case 'archive':
      return book.archive(a, {
        receipt: opts.receipt ? await readBundle(opts.receipt, { checkpoint: true }) : undefined,
        expected: opts.expected,
        checkpoint: opts.checkpoint
          ? await readBundle(opts.checkpoint, { checkpoint: true })
          : undefined,
        trusted: opts.public ? await readSigningKey(opts.public) : undefined,
      })
    case 'checkpoint': {
      if (b === '-') usage('Choose a new checkpoint file.')
      const point = await book.checkpoint(await readSigningKey(a), { expected: opts.expected })
      await writeBundle(b, point)
      return point
    }
    case 'import-local':
      return book.importLocal(await readBundle(a))
    case 'sync':
      return book.sync(
        await readBundle(a),
        await readBundle(b, { checkpoint: true }),
        await readSigningKey(c),
      )
    case 'log':
      return book.log({
        actor: opts.actor,
        node: opts.node,
        kind: opts.kind,
        ref: opts.ref,
        after: opts.after ? integer(opts.after) : 0,
        limit: opts.limit ? integer(opts.limit) : 50,
      })
    case 'why':
      return book.why(a, {
        ref: opts.ref,
        after: opts.after ? integer(opts.after) : 0,
        limit: opts.limit ? integer(opts.limit) : 10,
      })
    case 'run':
      event = (
        await book.run(readJSON(a), {
          ...options,
          capture: opts.capture,
          state: opts.state ? readJSON(opts.state) : undefined,
          mock: opts.mock ? readJSON(opts.mock) : undefined,
        })
      ).event
      break
    case 'replay':
      return book.replay(integer(a))
    case 'inspect':
      return book.inspect(integer(a))
    case 'diff':
      return book.diff(integer(a), integer(b))
    case 'program':
      return book.program(a === undefined ? undefined : integer(a))
    case 'export':
      if (a === '-') usage('Choose a new archive file.')
      await writeBundle(a, await book.export({ expected: opts.expected }))
      return { exported: true }
    case 'record':
      event = await book.record(readJSON(a), options)
      break
    case 'preview':
    case 'patch':
      event = await book[action](readJSON(a), options)
      break
    case 'test':
    case 'snapshot':
      event = await book[action](options)
      break
    case 'restore':
      event = await book.restore(integer(a), options)
      break
    case 'approve':
    case 'deploy':
      event = await book.mark(action, a, options)
      break
  }
  if (event.kind === 'rejected' || event.tests.failed) process.exitCode = 1
  return event
}
