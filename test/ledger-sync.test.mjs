import test from 'node:test'
import assert from 'node:assert/strict'
import {
  appendFileSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { checkLedger } from '../tools/ledger-sync.mjs'

test('L-18 · the offline snapshot rejects modified code, missing files and a changed source', (t) => {
  const root = fileURLToPath(new URL('../', import.meta.url))
  const lock = checkLedger(root)
  const copy = mkdtempSync(join(tmpdir(), 'kern-ledger-pin-'))
  t.after(() => rmSync(copy, { recursive: true, force: true }))
  const manifest = 'tools/ledger.lock.json'
  const stage = (name) => {
    const file = join(copy, name)
    mkdirSync(dirname(file), { recursive: true })
    copyFileSync(join(root, name), file)
    return file
  }
  for (const name of Object.keys(lock.sha256)) stage(name)
  const file = stage(manifest)
  assert.deepEqual(checkLedger(copy), lock)
  for (const changes of [
    { repository: 'https://example.org/other' },
    { commit: 'HEAD' },
    { sha256: {} },
  ]) {
    writeFileSync(file, JSON.stringify({ ...lock, ...changes }))
    assert.throws(() => checkLedger(copy))
  }
  stage(manifest)
  appendFileSync(join(copy, 'src/ledger-core.mjs'), '\n')
  assert.throws(() => checkLedger(copy), /Ledger drift/)
  stage('src/ledger-core.mjs')
  rmSync(join(copy, 'docs/users/vault.md'))
  assert.throws(() => checkLedger(copy), { code: 'ENOENT' })
  const ctx = JSON.parse(readFileSync(join(root, 'docs/ai/context.json')))
  assert.deepEqual(ctx.ledger, { repository: lock.repository, commit: lock.commit })
})
