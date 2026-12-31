import test from 'node:test'
import assert from 'node:assert/strict'
import * as Kern from '../src/kern.mjs'
import { ledgerEngine } from '../src/ledger-core.mjs'
import { readFileSync } from 'node:fs'

const engine = ledgerEngine(Kern)
const key = await engine.key(engine.generateKey())
const program = Kern.parse(
  readFileSync(new URL('../examples/upload.kern.json', import.meta.url), 'utf8'),
)
const init = () => engine.append(key, engine.fresh(), { kind: 'init', program })
const changes = [{ id: 'chunked', was: ['gt', '$sizeMB', 50], set: ['ge', '$sizeMB', 50] }]

test('L-02 · private frames bind order, ledger, predecessor and content', async () => {
  let state = await init()
  for (let i = 0; i < 2; i++) state = await engine.append(key, state, { kind: 'test' })
  assert.ok(!JSON.stringify(state.part).includes('chunked'))
  const copy = await engine.read(key, structuredClone(state.part))
  assert.deepEqual(copy.events, state.events)
  for (const damage of [
    (p) => p.rows.reverse(),
    (p) => p.rows.pop(),
    (p) => p.rows.splice(1, 1),
    (p) => (p.rows[1] = p.rows[0]),
    (p) => (p.id = 'a'.repeat(22)),
    (p) => (p.tip = 'f'.repeat(64)),
    (p) => (p.rows[0] += '='),
    (p) => (p.rows[0] = p.rows[0].slice(0, -5)),
    (p) => p.first++,
    (p) => (p.version = 2),
  ]) {
    const part = structuredClone(state.part)
    damage(part)
    await assert.rejects(engine.read(key, part))
  }
  await assert.rejects(engine.read(await engine.key(engine.generateKey()), state.part))
})
test('L-03 · record attempted and accepted changes without advancing a rejected revision', async () => {
  const base = await init()
  const reject = await engine.append(key, base, { kind: 'patch', actor: 'agent', changes })
  assert.equal(reject.event.kind, 'rejected')
  assert.equal(reject.revision, base.revision)
  assert.deepEqual(reject.event.tests, { passed: 5, failed: 1 })
  assert.deepEqual(reject.event.impact.outputs, ['mode', 'partCount'])
  const valid = [{ ...changes[0], set: ['lt', 50, '$sizeMB'] }]
  const preview = await engine.append(key, reject, { kind: 'preview', changes: valid })
  assert.equal(preview.revision, base.revision)
  const applied = await engine.append(key, preview, { kind: 'patch', changes: valid })
  assert.equal(applied.event.storage, 'delta')
  assert.notEqual(applied.revision, base.revision)
  const stale = await engine.append(key, applied, { kind: 'patch', changes: valid })
  assert.equal(stale.event.error, 'STALE')
  assert.equal(stale.revision, applied.revision)
  const view = await engine.read(key, stale.part, 2)
  assert.deepEqual(JSON.parse(view.selected.source), program)
  assert.deepEqual(JSON.parse(view.source).let.chunked, valid[0].set)
  assert.deepEqual(engine.select(view.events, { actor: 'agent', node: 'chunked' }), [reject.event])
})
test('L-04 · unchanged events use references and explicit snapshots stand alone', async () => {
  const base = await init()
  const run = await engine.append(key, base, { kind: 'run', input: { sizeMB: 51 } })
  assert.equal(run.event.storage, 'reference')
  assert.equal(run.value.out.partCount, 6)
  assert.equal((await engine.read(key, run.part, 2)).selected.capture, undefined)
  const shot = await engine.append(key, engine.fresh(run), { kind: 'snapshot' })
  assert.equal(shot.part.parent, run.part.tip)
  assert.equal((await engine.read(key, shot.part)).source, run.source)
})

test('L-12 · reports follow the runtime schema before storage and across segments', async () => {
  const base = await init()
  const restricted = ledgerEngine({
    ...Kern,
    previewPatch(...args) {
      const report = Kern.previewPatch(...args)
      return { ...report, tests: { ...report.tests, notes: 'synthetic' } }
    },
  })
  await assert.rejects(restricted.append(key, base, { kind: 'preview', changes }), /INTEGRITY/)
  const testView = await engine.append(key, engine.fresh(base), { kind: 'test' })
  const complete = []
  engine.extend(complete, base)
  engine.extend(complete, testView)
  assert.equal(complete.length, 2)
  const inconsistent = { events: [{ ...testView.event, revision: '0'.repeat(64) }] }
  assert.throws(() => engine.extend([base.event], inconsistent), /INTEGRITY/)
  const restore = await engine.append(key, testView, { kind: 'restore', program, target: 1 })
  engine.extend(complete, { events: [restore.event] })
  assert.equal(complete[2].revision, complete[0].revision)
})
test('L-09 · query pages obey both the requested count and compact byte budget', async () => {
  const start = await init()
  const event = { ...start.event, nodes: Array(1200).fill('/let/' + 'x'.repeat(60)) }
  const history = Array.from({ length: 50 }, (_, i) => ({ ...event, seq: i + 1 }))
  const page = engine.select(history)
  assert.ok(page.length > 0 && page.length < 50)
  assert.ok(Buffer.byteLength(JSON.stringify(page)) <= 2 * 1024 * 1024)
  assert.equal(engine.select(history, { after: page.at(-1).seq })[0].seq, page.length + 1)
  for (const filter of [{ ref: '' }, { node: '' }, { node: 42 }, { ref: 'synthetic label' }])
    assert.throws(() => engine.select(history, filter), /QUERY/)
  await assert.rejects(engine.read(key, start.part, undefined, { left: 1 }))
  assert.equal((await engine.read(key, start.part, undefined, { left: start.size })).last, 1)
})
