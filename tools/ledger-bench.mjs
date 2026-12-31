// Synthetic exercise only. Timing is descriptive, storage and correctness are assertions.
import { strict as assert } from 'node:assert'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { performance } from 'node:perf_hooks'
import { createLedger, generateLedgerKey } from '../src/ledger.mjs'

const root = await mkdtemp(join(tmpdir(), 'kern-ledger-bench-'))
try {
  const path = join(root, 'history'),
    key = generateLedgerKey(),
    history = createLedger(path, { key })
  const program = JSON.parse(
    await readFile(new URL('../examples/upload.kern.json', import.meta.url), 'utf8'),
  )
  const accepted = [{ id: 'chunked', was: program.let.chunked, set: ['lt', 50, '$sizeMB'] }]
  const rejected = [{ ...accepted[0], set: ['ge', '$sizeMB', 50] }]
  const start = performance.now(),
    first = await history.init(program)
  const proposal = await history.patch(rejected, { actor: 'agent', ref: 'boundary-50' })
  const edit = await history.patch(accepted, { actor: 'human', ref: 'rewrite' })
  const durations = []
  for (let i = 3; i < 256; i++) {
    const time = performance.now()
    await history.test({ actor: 'system' })
    durations.push(performance.now() - time)
  }
  const done = performance.now()
  const cold = createLedger(path, { key })
  const info = await cold.verify()
  const verified = performance.now()
  const context = await cold.why('chunked', { limit: 2 })
  const queried = performance.now()
  assert.equal(info.count, 256)
  assert.equal(info.segments, 4)
  assert.equal(context.latestChange, edit.seq)
  assert.deepEqual(
    context.events.map((e) => e.kind),
    ['patch', 'rejected'],
  )
  assert.deepEqual(proposal.tests, { passed: 5, failed: 1 })
  assert.deepEqual(edit.tests, { passed: 6, failed: 0 })
  assert.equal(proposal.revision, (await cold.inspect(1)).revision)
  assert.equal((await cold.restore(1)).revision, proposal.revision)
  assert.deepEqual(await cold.program(), program)
  const sourceBytes = Buffer.byteLength(JSON.stringify(program))
  const repeatedBytes =
    2 * sourceBytes + 254 * Buffer.byteLength(JSON.stringify(await history.program(3)))
  assert.ok(info.bytes < repeatedBytes)
  assert.ok(info.bytes < 256 * 1024)
  durations.sort((a, b) => a - b)
  const ms = (x) => Math.round(x * 10) / 10
  console.log(
    JSON.stringify({
      node: process.version,
      platform: process.platform,
      arch: process.arch,
      events: info.count,
      segments: info.segments,
      firstBytes: first.bytes,
      portableBytes: info.bytes,
      repeatedProgramBytes: repeatedBytes,
      reviewBytes: Buffer.byteLength(JSON.stringify(context)),
      totalWriteMs: ms(done - start),
      appendP95Ms: ms(durations[Math.ceil(0.95 * durations.length) - 1]),
      coldVerifyMs: ms(verified - done),
      warmQueryMs: ms(queried - verified),
    }),
  )
} finally {
  await rm(root, { recursive: true, force: true })
}
