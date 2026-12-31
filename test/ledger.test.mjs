import test from 'node:test'
import assert from 'node:assert/strict'
import {
  mkdtemp,
  rm,
  writeFile,
  readFile,
  chmod,
  symlink,
  unlink,
  stat,
  readdir,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import {
  writeSigningKey,
  writeLedgerKey,
  readBundle,
  readSigningKey,
  writeBundle,
  verifyBundle,
  createLedger,
  generateLedgerKey,
} from '../src/ledger.mjs'
const file = fileURLToPath(new URL('../examples/upload.kern.json', import.meta.url))
const program = JSON.parse(await readFile(file, 'utf8'))
const changes = [{ id: 'chunked', was: ['gt', '$sizeMB', 50], set: ['lt', 50, '$sizeMB'] }]
async function setup(t, budget) {
  const root = await mkdtemp(join(tmpdir(), 'kern-ledger-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const dir = join(root, 'log'),
    key = generateLedgerKey()
  const book = createLedger(dir, { key, budget })
  const first = await book.init(program)
  return { root, dir, key, book, first, head: join(dir, 'HEAD') }
}
test('L-05 · restore appends to history and stale writes fail without effect', async (t) => {
  const { book, dir, key, first } = await setup(t)
  const client = createLedger(dir, { key })
  const patch = await client.patch(changes, { actor: 'agent', expected: first.tip, ref: 'task-17' })
  await assert.rejects(book.test({ expected: first.tip }), /STALE/)
  const restore = await book.restore(1)
  assert.equal(restore.restored, 1)
  assert.equal(restore.seq, 3)
  assert.deepEqual(await client.program(), program)
  assert.equal((await client.diff(2, 3))[0].path, '/let/chunked')
  assert.deepEqual(await client.inspect(2), patch)
  assert.deepEqual(await client.log({ actor: 'agent', limit: 1 }), [patch])
  await assert.rejects(client.log({ limit: 501 }), /QUERY/)
  await assert.rejects(client.program(9), /SEQUENCE/)
  await assert.rejects(client.init(program), /EEXIST/)
  await assert.rejects(createLedger(dir, { key: generateLedgerKey() }).verify(), /INTEGRITY/)
})
test('L-05 · busy, interrupted, insecure and damaged local storage', async (t) => {
  const { root, dir, head, book, first } = await setup(t)
  const raw = await readFile(head, 'utf8')
  assert.ok(!raw.includes('chunked'))
  await writeFile(join(dir, '.pending-orphan'), 'uncommitted')
  const lock = join(dir, 'LOCK')
  await writeFile(lock, '')
  await assert.rejects(book.test(), /BUSY/)
  await unlink(lock)
  assert.deepEqual(await book.verify(), first)
  if (process.platform !== 'win32') {
    assert.equal((await stat(head)).mode & 0o777, 0o600)
    await chmod(head, 0o644)
    await assert.rejects(book.test(), /PERMISSIONS/)
    await chmod(head, 0o600)
  }
  await writeFile(head, raw.slice(0, -1))
  await assert.rejects(book.test(), /INTEGRITY/)
  if (process.platform !== 'win32') {
    const path = join(root, 'other')
    await writeFile(path, raw, { mode: 0o600 })
    await unlink(head)
    await symlink(path, head)
    await assert.rejects(book.verify(), /FILE/)
  }
})
test('L-05 · CLI refuses bad patches and never overwrites keys or exports', async (t) => {
  const { root } = await setup(t)
  const cli = (args, status = 0, input) => {
    const r = spawnSync(
      process.execPath,
      [fileURLToPath(new URL('../cli.mjs', import.meta.url)), 'ledger', ...args],
      { cwd: root, encoding: 'utf8', input },
    )
    assert.equal(r.status, status, r.stderr)
    return r.stdout && JSON.parse(r.stdout)
  }
  const flags = ['--key', 'dev.ledger-key']
  cli(['keygen', flags[1]])
  cli(['keygen', flags[1]], 1)
  cli(['init', file, ...flags])
  const p = cli(
    ['patch', '-', ...flags],
    1,
    JSON.stringify([{ ...changes[0], set: ['ge', '$sizeMB', 50] }]),
  )
  assert.equal(p.kind, 'rejected')
  assert.deepEqual(cli(['program', ...flags]), program)
  assert.equal(cli(['log', '--kind', 'rejected', ...flags])[0].seq, 2)
  const reviewed = ['--expected', p.hash]
  cli(['export', 'out.kledger', ...flags, ...reviewed])
  cli(['export', 'out.kledger', ...flags], 1)
  cli(['sign-key', 'owner.ledger-sign'])
  cli(['checkpoint', 'owner.ledger-sign', 'point', ...flags, ...reviewed])
  const transfer = ['out.kledger', 'point', 'owner.ledger-sign.pub']
  assert.equal(cli(['witness', ...transfer]).signedThrough, 2)
  assert.equal(cli(['sync', ...transfer, ...flags, '--dir', 'copy']).count, 2)
  assert.equal(
    cli(['verify', '--checkpoint', 'point', '--public', 'owner.ledger-sign.pub', '--exact', ...flags])
      .signedThrough,
    2,
  )
  cli(['verify', '--exact', ...flags], 2)
  cli(['archive', 'out.kledger', '--checkpoint', 'point', ...flags], 2)
  assert.equal(
    cli([
      'archive',
      'out.kledger',
      '--checkpoint',
      'point',
      '--public',
      'owner.ledger-sign.pub',
      ...reviewed,
      ...flags,
    ]).first,
    3,
  )
  assert.equal(cli(['run', '-', '--capture', ...flags], 0, '{"sizeMB":51}').seq, 4)
  assert.equal(cli(['replay', '4', ...flags]).matched, true)
})
test('L-07 · configured limit rejects a write atomically', async (t) => {
  const { book, head } = await setup(t, 3200)
  for (let i = 0; i < 20; i++) {
    const raw = await readFile(head, 'utf8')
    try {
      await book.snapshot()
    } catch (e) {
      assert.equal(e.code, 'LEDGER_BUDGET')
      assert.equal(await readFile(head, 'utf8'), raw)
      return
    }
  }
  assert.fail('Budget not enforced')
})

async function keys(root, name = 'admin') {
  const path = join(root, name + '.ledger-sign')
  await writeSigningKey(path)
  return [await readSigningKey(path), await readSigningKey(path + '.pub')]
}
test('L-07 · rotate, authenticate sealed files, require exact backup before retirement', async (t) => {
  const { root, dir, book, first, key } = await setup(t)
  const path = join(root, 'backup.kledger')
  const [secret, pub] = await keys(root)
  await writeBundle(path, await book.export())
  for (let n = 0; n < 64; n++) await book.test()
  const info = await book.verify()
  assert.equal(info.segments, 2)
  assert.equal((await book.inspect(65)).storage, 'snapshot')
  await assert.rejects(book.archive(path), /ARCHIVE/)
  const sealed = join(
    dir,
    (await readdir(dir)).find((name) => name.endsWith('.segment')),
  )
  const raw = await readFile(sealed, 'utf8')
  await writeFile(sealed, raw.slice(0, -1))
  await assert.rejects(book.verify(), /INTEGRITY/)
  await writeFile(sealed, raw)
  const data = await book.export(),
    point = await book.checkpoint(secret)
  assert.equal(verifyBundle(data, point, pub).signedThrough, 65)
  await writeBundle(path + '.2', data)
  const next = await book.archive(path + '.2')
  await assert.rejects(stat(sealed), /ENOENT/)
  assert.equal(next.first, 66)
  assert.equal(next.previous, info.tip)
  assert.equal(next.id, first.id)
  assert.deepEqual(await book.program(), program)
  assert.equal((await book.inspect(66)).kind, 'archive')
  const recovered = createLedger(join(root, 'recovered'), { key })
  assert.equal((await recovered.sync(data, point, pub)).tip, info.tip)
  assert.deepEqual(await recovered.program(1), program)
})
test('L-08 · checkpoints bind ciphertext, range and pinned signer even without a decryption key', async (t) => {
  const { root, book, head } = await setup(t)
  const [secret, pub] = await keys(root)
  const [, other] = await keys(root, 'other')
  const raw = await readFile(head)
  await book.test()
  await book.mark('approve', 'review-19')
  const checkpoint = await book.checkpoint(secret)
  const bundle = await book.export()
  assert.equal(verifyBundle(bundle, checkpoint, pub).signedThrough, 3)
  assert.throws(() => verifyBundle(bundle, checkpoint, other), /SIGNATURE/)
  assert.throws(() => verifyBundle(bundle, { ...checkpoint, root: 'a'.repeat(64) }, pub), /CHECKPOINT/)
  bundle.parts[0].rows.reverse()
  assert.throws(() => verifyBundle(bundle, checkpoint, pub), /INTEGRITY/)
  await book.test()
  assert.equal((await book.verify(checkpoint, pub)).signedThrough, 3)
  await writeFile(head, raw)
  await assert.rejects(book.verify(checkpoint, pub), /RANGE/)
})
test('L-11 · replicas accept a signed extension and reject replay, forks and wrong keys', async (t) => {
  const { root, book, key } = await setup(t)
  const [secret, pub] = await keys(root)
  const mirror = createLedger(join(root, 'mirror'), { key })
  const sync = async (target) => target.sync(await book.export(), await book.checkpoint(secret), pub)
  await assert.rejects(sync(createLedger(join(root, 'bad'), { key: generateLedgerKey() })), /INTEGRITY/)
  await sync(mirror)
  await assert.rejects(sync(mirror), /FORK/)
  await book.patch(changes)
  await sync(mirror)
  assert.deepEqual(await book.verify(), await mirror.verify())
  const local = await mirror.snapshot()
  await book.test()
  await book.snapshot()
  await assert.rejects(sync(mirror), /FORK/)
  assert.equal((await mirror.verify()).tip, local.hash)
})

test('L-09 · bounded review exposes affected nodes and references without program literals', async (t) => {
  const { book } = await setup(t)
  const patch = await book.patch(changes, { actor: 'agent', ref: 'r-101' })
  await book.patch(changes)
  const context = await book.why('chunked')
  assert.equal(context.latestChange, patch.seq)
  assert.deepEqual(
    context.events.map((e) => e.kind),
    ['rejected', 'patch'],
  )
  assert.deepEqual((await book.why('chunked', { ref: 'r-101' })).events, [patch])
  assert.equal(JSON.stringify(context).includes('$sizeMB'), false)
  assert.equal((await book.why('chunked', { limit: 1 })).latestChange, null)
})
test('L-10 · replay only explicit local fixtures at the recorded revision', async (t) => {
  const { book } = await setup(t)
  const input = { sizeMB: 12345.55 }
  const simple = await book.run(input)
  assert.equal(simple.event.replayable, false)
  await assert.rejects(book.replay(2), /CAPTURE/)
  const { event, value } = await book.run(input, { capture: true })
  assert.equal(value.out.partCount, 1235)
  await book.patch(changes)
  assert.equal((await book.replay(event.seq)).result, event.result)
  assert.equal(JSON.stringify(await book.log()).includes('12345.55'), false)
  assert.equal(JSON.stringify(await book.inspect(event.seq)).includes('input'), false)
  assert.equal((await book.run({})).event.kind, 'rejected')
})

test('L-10 · reproduce stateful local services with no fixture in the log', async (t) => {
  const { root, key } = await setup(t)
  const book = createLedger(join(root, 'monitor'), { key })
  const p = JSON.parse(await readFile(new URL('../examples/monitor.kern.json', import.meta.url)))
  await book.init(p)
  const { in: input, state, mock, next } = p.tests[0]
  const { event, value } = await book.run(input, { mock, state, capture: true })
  assert.deepEqual(value.state, next)
  const out = await book.replay(event.seq)
  assert.equal(out.matched, true)
  assert.ok(!JSON.stringify(await book.log()).includes('samples'))
})
test('L-12 · concurrent clients cannot both advance the same tip', async (t) => {
  const { dir, key, book, first } = await setup(t)
  const writes = await Promise.allSettled(
    [book, createLedger(dir, { key })].map((client) => client.test({ expected: first.tip })),
  )
  assert.equal(writes.filter((w) => w.status === 'fulfilled').length, 1)
  assert.match(writes.find((w) => w.status === 'rejected').reason.code, /LEDGER_(BUSY|STALE)/)
  assert.equal((await book.verify()).count, 2)
})
test('L-12 · reject a damaged import before creation and refuse local archive retirement', async (t) => {
  const { root, dir, book, first, key } = await setup(t)
  const copy = join(root, 'new')
  const bundle = await book.export(),
    file = join(dir, 'copy.kledger')
  await writeBundle(file, bundle)
  await assert.rejects(book.archive(file), /ARCHIVE/)
  assert.deepEqual(await book.verify(), first)
  bundle.parts[0].rows[0] += 'A'
  await assert.rejects(createLedger(copy, { key }).importLocal(bundle))
  await assert.rejects(stat(copy), /ENOENT/)
  await assert.rejects(book.importLocal(await book.export()), /EEXIST/)
})

test('L-12 · protect key files, sidecars and the directory on reads as well as writes', async (t) => {
  const { root, dir, book } = await setup(t)
  const target = join(root, 'new.ledger-sign')
  await writeFile(target + '.pub', 'existing')
  await assert.rejects(writeSigningKey(target), /KEY_EXISTS/)
  await assert.rejects(stat(target), /ENOENT/)
  await assert.rejects(writeLedgerKey(join(dir, 'new.ledger-key')), /KEY_LOCATION/)
  const [secret, pub] = await keys(root)
  const point = await book.checkpoint(secret)
  assert.equal((await book.verify(point, pub)).signedThrough, 1)
  await assert.rejects(book.verify(point, secret), /PUBLIC_KEY/)
  if (process.platform !== 'win32') {
    await chmod(dir, 0o755)
    await assert.rejects(book.log(), /PERMISSIONS/)
    await chmod(dir, 0o700)
    const alias = join(root, 'alias')
    await symlink(dir, alias)
    await assert.rejects(createLedger(alias, { key: generateLedgerKey() }).verify(), /FILE/)
  }
  assert.equal((await readdir(root)).filter((name) => name.startsWith('.pending-')).length, 0)
})
test('L-05 · Ledger diagnostics omit filenames, input text and local paths', async (t) => {
  const { root } = await setup(t)
  const run = (args) =>
    spawnSync(
      process.execPath,
      [fileURLToPath(new URL('../cli.mjs', import.meta.url)), 'ledger', ...args],
      { cwd: root, encoding: 'utf8' },
    )
  const marker = 'synthetic_private_marker'
  const flags = ['--key', 'dev.ledger-key']
  assert.equal(run(['keygen', flags[1]]).status, 0)
  const large = join(root, marker)
  await writeFile(large, Buffer.alloc(3000001), { mode: 0o600 })
  await assert.rejects(readBundle(large, { checkpoint: true }), /SIZE/)
  for (const [args, code] of [
    [['verify', '--key', marker + '-missing'], 'ENOENT'],
    [['init', large, ...flags], 'LEDGER_SIZE'],
    [['init', '{"' + marker + '":1}', ...flags], null],
  ]) {
    const r = run(args)
    assert.equal(r.status, 1)
    assert.equal(r.stdout, '')
    assert.ok(!r.stderr.includes(marker) && !r.stderr.includes(root))
    const { error } = JSON.parse(r.stderr)
    assert.equal(error.path, '')
    if (code) assert.equal(error.code, code)
  }
})

test('L-08 · review, export, signing and retirement can require the same exact tip', async (t) => {
  const { root, book, first } = await setup(t)
  const [secret, trusted] = await keys(root)
  const old = await book.checkpoint(secret, { expected: first.tip })
  await book.test()
  const current = await book.verify(),
    expected = current.tip
  const checkpoint = await book.checkpoint(secret, { expected })
  assert.equal((await book.verify(old, trusted)).signedThrough, 1)
  await assert.rejects(book.verify(old, trusted, { exact: true }), /RANGE/)
  await assert.rejects(book.verify(undefined, undefined, { exact: true }), /CHECKPOINT/)
  await assert.rejects(book.export({ expected: first.tip }), /STALE/)
  await assert.rejects(book.checkpoint(secret, { expected: first.tip }), /STALE/)
  const path = join(root, 'backup.kledger')
  await writeBundle(path, await book.export({ expected }))
  await assert.rejects(book.archive(path, { expected: first.tip }), /STALE/)
  await assert.rejects(book.archive(path, { checkpoint: old, trusted }), /RANGE/)
  await assert.rejects(book.archive(path, { checkpoint }), /CHECKPOINT/)
  assert.deepEqual(await book.verify(), current)
  assert.equal((await book.archive(path, { expected, checkpoint, trusted })).previous, expected)
})
