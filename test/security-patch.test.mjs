import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { securityPatch, securityNotes } from '../tools/security-patch.mjs'
import { publicPackage } from '../tools/npm-package.mjs'

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8')
const source = JSON.parse(read('package.json'))
const repo = source.repository.url.slice('git+https://github.com/'.length, -4)
const id = 'GHSA-2345-6789-cfgh'
const dependency = source.name === 'kern-graph' ? '@scope/runtime' : 'kern-graph'

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'kern-security-'))
  t.after(() => rmSync(cwd, { force: true, recursive: true }))
  const run = (bin, args, extra = {}) =>
    execFileSync(bin, args, { cwd, encoding: 'utf8', ...extra }).trim()
  const git = (...args) =>
    run('git', [
      '-c',
      'user.name=Test',
      '-c',
      'user.email=test@example.invalid',
      '-c',
      'commit.gpgsign=false',
      ...args,
    ])
  const write = (file, value) => writeFileSync(join(cwd, file), value)
  function commit(message) {
    git('add', '.')
    git('commit', '--allow-empty', '-q', '-m', message)
    return git('rev-parse', 'HEAD')
  }
  function pin(version) {
    const pkg = { ...source, version: '2.3.4', dependencies: { [dependency]: version } }
    const dep = {
      version,
      integrity: 'sha512-' + 'A'.repeat(86) + '==',
      resolved:
        'https://registry.npmjs.org/' +
        dependency +
        '/-/' +
        dependency.split('/').at(-1) +
        '-' +
        version +
        '.tgz',
    }
    const lock = {
      name: pkg.name,
      version: pkg.version,
      lockfileVersion: 3,
      packages: {
        '': { name: pkg.name, version: pkg.version, dependencies: pkg.dependencies },
        ['node_modules/' + dependency]: dep,
      },
    }
    write('package.json', JSON.stringify(pkg))
    write('package-lock.json', JSON.stringify(lock))
    return pkg
  }
  git('init', '-q')
  git('config', 'core.autocrlf', 'false')
  mkdirSync(join(cwd, 'tools'))
  write('tools/docs.mjs', "import { writeFileSync } from 'node:fs'; writeFileSync('docs-built', 'yes')")
  write('CHANGELOG.md', '# Test\n\n## 2.3.4 · Earlier\n\n- Original\n')
  pin('1.0.0')
  commit('release: 2.3.4')
  git('tag', 'v2.3.4')
  const pkg = pin('1.0.1')
  const merged = commit('chore(deps): Bump package (#31)')
  const head = 'a'.repeat(40)
  const pr = {
    number: 31,
    merged_at: '2027-01-01',
    merge_commit_sha: merged,
    user: { login: 'dependabot[bot]' },
    base: { ref: 'main', repo: { full_name: repo } },
    head: { ref: 'dependabot/npm_and_yarn/example', repo: { full_name: repo }, sha: head },
  }
  const signed = {
    sha: head,
    author: pr.user,
    commit: { verification: { verified: true } },
    files: ['package.json', 'package-lock.json'].map((filename) => ({
      filename,
      status: 'modified',
      sha: git('rev-parse', merged + ':' + filename),
    })),
  }
  const options = {}
  async function request(path) {
    if (path === 'repos/' + repo + '/commits/' + merged + '/pulls') return [pr]
    if (path === 'repos/' + repo + '/commits/' + head) return signed
    assert.ok(path.startsWith('advisories?'), path)
    const query = new URLSearchParams(path.split('?')[1])
    assert.equal(query.get('type'), 'reviewed')
    assert.equal(query.get('ecosystem'), 'npm')
    if (options.outage) throw Error('unavailable')
    const target = query.get('affects')
    const affected = target === dependency + '@1.0.0' ? !options.clean : options.unsafe
    return affected ? [{ ghsa_id: options.id || id, withdrawn_at: options.withdrawn }] : []
  }
  const detect = () => securityPatch(git, request, repo, publicPackage(pkg))
  const step = (arg, fixes) =>
    run(process.execPath, [fileURLToPath(new URL('../tools/release-step.mjs', import.meta.url)), arg], {
      env: { ...process.env, PUSH_BASE: '', SECURITY_PATCH: JSON.stringify(fixes) },
    })
  return { cwd, git, commit, pr, signed, options, detect, step, pin, pkg }
}

test('R-28 · a merged Dependabot runtime repair survives a docs push and publishes one patch', async (t) => {
  const { cwd, git, commit, detect, step } = fixture(t)
  commit('docs: clarify the CLI')
  const fixes = await detect()
  assert.deepEqual(fixes, [{ name: dependency, before: '1.0.0', after: '1.0.1', pr: 31, ids: [id] }])
  assert.match(step('--plan', fixes), /task=bump/)
  step('--auto', fixes)
  const readFile = (name) => readFileSync(join(cwd, name), 'utf8')
  const lock = JSON.parse(readFile('package-lock.json'))
  for (const item of [JSON.parse(readFile('package.json')), lock, lock.packages['']])
    assert.equal(item.version, '2.3.5')
  const log = readFile('CHANGELOG.md')
  for (const text of [
    '## 2.3.5 · Security update',
    dependency,
    '1.0.0',
    '1.0.1',
    '/pull/31',
    '/advisories/' + id,
    '/package/' + source.name + '/v/2.3.5',
    '## 2.3.4 · Earlier',
  ])
    assert.ok(log.includes(text), text)
  if (source.name === 'kern-graph') assert.equal(readFile('docs-built'), 'yes')
  commit('release: 2.3.5')
  assert.match(step('--plan', []), /task=publish/)
  git('tag', '-a', 'v2.3.5', '-m', 'Verified')
  assert.match(step('--plan', []), /task=skip/)
})

test('R-28 · preserve advisory notes alongside a pending user-visible fix', async (t) => {
  const { cwd, commit, detect, step } = fixture(t)
  commit('fix(cli): Clarify the error message')
  step('--auto', await detect())
  const text = readFileSync(join(cwd, 'CHANGELOG.md'), 'utf8')
  assert.match(text, /- Clarify the error message\n- Updated the runtime dependency/)
  assert.ok(text.includes(id))
})

test('R-28 · require the signed bot files, old advisory and clean target', async (t) => {
  const { detect, options, pr, signed, step } = fixture(t)
  options.clean = true
  assert.deepEqual(await detect(), [])
  assert.match(step('--plan', []), /task=skip/)
  options.clean = false
  options.withdrawn = '2027-01-01'
  assert.deepEqual(await detect(), [])
  options.withdrawn = null
  options.unsafe = true
  await assert.rejects(detect())
  options.unsafe = false
  options.id = 'forged\noutput=true'
  await assert.rejects(detect())
  options.id = null
  options.outage = true
  await assert.rejects(detect(), /unavailable/)
  options.outage = false
  pr.user = { login: 'human' }
  assert.deepEqual(await detect(), [])
  pr.user = signed.author
  signed.commit.verification.verified = false
  await assert.rejects(detect())
  signed.commit.verification.verified = true
  signed.files[0].sha = 'b'.repeat(40)
  await assert.rejects(detect())
})

test('R-28 · no tool, private lockfile or unrelated version can claim a public runtime fix', async (t) => {
  const { git, pin, commit, pkg } = fixture(t)
  pin('1.0.0')
  commit('chore(deps): restore original pin')
  const offline = () => assert.fail('Unexpected GitHub request')
  assert.deepEqual(
    await securityPatch(
      git,
      offline,
      repo,
      publicPackage({ ...pkg, dependencies: { [dependency]: '1.0.0' } }),
    ),
    [],
  )
  assert.throws(() =>
    securityNotes([{ name: 'other', before: '1.0.0', after: '1.0.1', pr: 1, ids: [id] }], pkg),
  )
  assert.throws(() =>
    securityNotes([{ name: dependency, before: '1.0.0', after: '1.0.1', pr: 1, ids: ['bad'] }], pkg),
  )
})

test('R-28 · dispatch never grants a publishing identity to dependency automation', () => {
  const workflow = read('.github/workflows/dependencies.yml')
  assert.match(workflow, /gh workflow run verify.yml/)
  assert.doesNotMatch(workflow, /id-token: write/)
  const verify = read('.github/workflows/verify.yml')
  assert.match(verify, /SECURITY_PATCH:.*needs.release-plan.outputs.fixes/)
  assert.match(verify, /npm audit --omit=dev --ignore-scripts/)
  assert.equal(verify.match(/id-token: write/g).length, 1)
  assert.ok(verify.includes('git add -- package.json package-lock.json CHANGELOG.md'))
})
