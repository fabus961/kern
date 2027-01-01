// The snapshot keeps a source archive, offline editor and npm build usable
// without Git or a second checkout. Only a reviewed upstream commit can update it.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, lstatSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const repository = 'https://github.com/fabus961/kern-ledger'
const manifest = 'tools/ledger.lock.json'
const files = [
  'docs/decisions/ADR-008-ledger.md',
  'docs/decisions/ADR-009-vault.md',
  'docs/decisions/ledger-assurance.md',
  'docs/users/ledger.md',
  'docs/users/vault.md',
  'src/ledger-cli.mjs',
  'src/ledger-core.mjs',
  'src/ledger.mjs',
  'src/vault-cli.mjs',
  'src/vault-cost.mjs',
  'src/vault.mjs',
  'test/ledger-core.test.mjs',
  'test/ledger.test.mjs',
  'test/vault.test.mjs',
  'tools/ledger-bench.mjs',
  'tools/vault-integration.mjs',
]
const digest = (data) => createHash('sha256').update(data).digest('hex')

function commitId(value) {
  assert(typeof value === 'string' && /^[a-f0-9]{40}$/.test(value), 'Supply a complete Ledger commit ID')
  return value
}
function snapshot(dir, commit, blobs) {
  const sha256 = {}
  for (const name of files) {
    const file = join(dir, name)
    if (!blobs) assert(lstatSync(file).isFile(), name + ' must be a regular file')
    sha256[name] = digest(blobs ? blobs.get(name) : readFileSync(file))
  }
  return { repository, commit: commitId(commit), sha256 }
}
function upstream(dir, commit) {
  const git = (...args) => execFileSync('git', ['-C', resolve(dir), ...args], { maxBuffer: 2 ** 21 })
  assert.equal(git('cat-file', '-t', commitId(commit)).toString().trim(), 'commit')
  const entries = git('ls-tree', '-r', commit, '--', ...files)
    .toString()
    .trimEnd()
    .split('\n')
  const result = new Map()
  for (const name of files) {
    const entry = entries.find((line) => line.endsWith('\t' + name))
    assert(entry?.startsWith('100644 blob '), 'Missing regular source file ' + name)
    result.set(name, git('cat-file', 'blob', commit + ':' + name))
  }
  return result
}
export function checkLedger(dir = root, source) {
  const lock = JSON.parse(readFileSync(join(dir, manifest), 'utf8'))
  assert.deepEqual(
    lock,
    snapshot(dir, lock.commit),
    'Ledger drift. Edit kern-ledger and sync a reviewed commit.',
  )
  if (source)
    assert.deepEqual(
      lock,
      snapshot(dir, lock.commit, upstream(source, lock.commit)),
      'Upstream Ledger differs',
    )
  return lock
}
function sync(source, commit) {
  const lockPath = join(root, manifest)
  if (existsSync(lockPath)) checkLedger()
  // Include staged changes in the guard, even when the previous pin was edited too.
  execFileSync('git', ['diff', '--quiet', 'HEAD', '--', manifest, ...files], { cwd: root })
  const blobs = upstream(source, commit)
  const lock = snapshot(root, commit, blobs)
  for (const name of files) {
    const target = join(root, name)
    assert(lstatSync(target).isFile(), name)
    if (!readFileSync(target).equals(blobs.get(name))) writeFileSync(target, blobs.get(name))
  }
  writeFileSync(lockPath, JSON.stringify(lock, null, 2) + '\n')
  return checkLedger()
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [mode, source, commit, ...extra] = process.argv.slice(2)
  assert(
    !extra.length && ((mode === '--check' && !commit) || (mode === '--update' && source && commit)),
    'Use --check [LEDGER_REPO] or --update LEDGER_REPO COMMIT',
  )
  const pin = mode === '--update' ? sync(source, commit) : checkLedger(root, source)
  console.log('Ledger · ' + pin.commit + ' · ' + files.length + ' files')
}
