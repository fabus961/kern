// Run only against trusted main with full tag history and a read-only token.
// Check what an npm consumer receives, independent of PR text and labels.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { publicPackage } from './npm-package.mjs'

const stable = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/
const advisory = /^GHSA-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}$/
const packageName = /^(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+$/

function patch(before, after) {
  const a = stable.exec(before),
    b = stable.exec(after)
  return a && b && a[1] === b[1] && a[2] === b[2] && Number(b[3]) > Number(a[3])
}

async function advisories(request, name, version) {
  const query = new URLSearchParams({
    ecosystem: 'npm',
    type: 'reviewed',
    affects: name + '@' + version,
    per_page: '100',
  })
  const items = await request('advisories?' + query)
  assert.ok(Array.isArray(items) && items.length < 100, 'Incomplete advisory result')
  return items
    .filter((item) => !item.withdrawn_at)
    .map((item) => {
      assert.match(item.ghsa_id, advisory)
      return item.ghsa_id
    })
    .sort()
}

async function botUpdate(git, request, repo, sha) {
  const api = 'repos/' + repo + '/commits/'
  const prs = await request(api + sha + '/pulls')
  const pr = prs.find(
    (p) =>
      p.merged_at &&
      p.merge_commit_sha === sha &&
      p.user.login === 'dependabot[bot]' &&
      p.base.repo.full_name === repo &&
      p.base.ref === 'main' &&
      p.head.repo?.full_name === repo &&
      p.head.ref.startsWith('dependabot/npm_and_yarn/'),
  )
  if (!pr) return
  assert.match(pr.head.sha, /^[a-f0-9]{40}$/)
  const head = await request(api + pr.head.sha)
  assert.ok(
    head.sha === pr.head.sha &&
      head.author?.login === 'dependabot[bot]' &&
      head.commit.verification.verified === true,
    'Expected a signed Dependabot commit',
  )
  const files = ['package-lock.json', 'package.json']
  assert.deepEqual(head.files.map((f) => f.filename).sort(), files)
  assert.deepEqual(
    git('diff', '--name-only', sha + '^', sha)
      .split('\n')
      .sort(),
    files,
  )
  for (const file of head.files) {
    assert.equal(file.status, 'modified')
    assert.equal(
      git('rev-parse', sha + ':' + file.filename),
      file.sha,
      'Merged files differ from Dependabot',
    )
  }
  return pr.number
}

export async function securityPatch(git, request, repo, pkg) {
  assert.equal(pkg.repository.url, 'git+https://github.com/' + repo + '.git')
  const tag = 'v' + pkg.version
  const pins = Object.entries(pkg.dependencies || {})
  if (!pins.length || !git('tag', '--merged', 'HEAD', '--list', tag)) return []
  const read = (ref, path) => JSON.parse(git('show', ref + ':' + path))
  const baseline = read('refs/tags/' + tag, 'package.json')
  assert.equal(baseline.version, pkg.version)
  assert.equal(baseline.name, pkg.name)
  const fixes = []
  for (const [name, after] of pins) {
    const before = baseline.dependencies?.[name]
    if (!patch(before, after)) continue
    assert.match(name, packageName)
    const lock = read('HEAD', 'package-lock.json').packages
    assert.equal(lock[''].dependencies[name], after)
    assert.equal(lock['node_modules/' + name].version, after)
    assert.ok(!lock['node_modules/' + name].dev)
    // Only the last change of this pin counts. A later docs push is harmless.
    const history = git(
      'log',
      '--first-parent',
      '--format=%H',
      'refs/tags/' + tag + '..HEAD',
      '--',
      'package.json',
    )
    const sha = history
      .split('\n')
      .find((hash) => hash && read(hash + '^', 'package.json').dependencies?.[name] !== after)
    if (!sha) continue
    const pr = await botUpdate(git, request, repo, sha)
    if (!pr) continue
    const ids = await advisories(request, name, before)
    if (!ids.length) continue
    assert.deepEqual(await advisories(request, name, after), [], 'Target still has a reviewed advisory')
    fixes.push({ name, before, after, pr, ids })
  }
  return fixes
}

export function securityNotes(fixes, pkg) {
  const repo = pkg.repository.url.slice('git+'.length, -'.git'.length)
  assert.match(repo, /^https:\/\/github\.com\/fabus961\/kern(?:-ledger)?$/)
  return fixes.map(({ name, before, after, pr, ids }) => {
    assert.match(name, packageName)
    assert.ok(patch(before, after) && pkg.dependencies?.[name] === after)
    assert.ok(Number.isSafeInteger(pr) && pr > 0 && Array.isArray(ids) && ids.length)
    const links = ids.map((id) => {
      assert.match(id, advisory)
      return '[' + id + '](https://github.com/advisories/' + id + ')'
    })
    return (
      'Updated the runtime dependency `' +
      name +
      '` from ' +
      before +
      ' to ' +
      after +
      ' to address ' +
      links.join(', ') +
      ' ([Dependabot #' +
      pr +
      '](' +
      repo +
      '/pull/' +
      pr +
      ')).'
    )
  })
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const { GITHUB_REPOSITORY, GITHUB_REF, GH_TOKEN } = process.env
  assert.ok(GH_TOKEN && GITHUB_REF === 'refs/heads/main')
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
  const pkg = publicPackage(JSON.parse(readFileSync('package.json', 'utf8')))
  const fixes = await securityPatch(
    git,
    async (path) => {
      const response = await fetch('https://api.github.com/' + path, {
        redirect: 'error',
        signal: AbortSignal.timeout(20000),
        headers: { Authorization: 'Bearer ' + GH_TOKEN, Accept: 'application/vnd.github+json' },
      })
      assert.ok(response.ok, 'GitHub HTTP ' + response.status)
      return response.json()
    },
    GITHUB_REPOSITORY,
    pkg,
  )
  securityNotes(fixes, pkg)
  console.log('fixes=' + JSON.stringify(fixes))
}
