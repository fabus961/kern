// Optional synthetic drill. Fresh tmpfs, no published ports, no AWS profile.
// Only image pulls require network access. The CLI joins the server's isolated network.
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { mkdtempSync, realpathSync, readFileSync, writeFileSync, rmSync, mkdirSync } from 'node:fs'
import { execFileSync, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const server = 'rustfs/rustfs@sha256:2b7ab5b97481d4670de29826b09999ec809ad94e1825cec39642023477742620'
const client =
  'public.ecr.aws/aws-cli/aws-cli@sha256:b89c0c0a5c8a0e58ae90d8729100e7a85d7e84a91d385f605faa67e4ac5f233d'
const docker = execFileSync('which', ['docker'], { encoding: 'utf8' }).trim()
assert.match(docker, /^\/[\w./ -]+$/)
const root = fileURLToPath(new URL('../', import.meta.url))
const cwd = mkdtempSync(join(realpathSync(tmpdir()), 'kern-drill-'))
const file = (name) => join(cwd, name)
const scratch = file('scratch')
const write = (name, text, mode = 0o600) => writeFileSync(file(name), text, { mode, flag: 'wx' })
const env = {
  ...process.env,
  RUSTFS_ACCESS_KEY: randomBytes(9).toString('hex'),
  RUSTFS_SECRET_KEY: randomBytes(18).toString('hex'),
}
const bucket = 'kern-archive-test'
const run = (bin, args, env) =>
  execFileSync(bin, args, { cwd, env, encoding: 'utf8', timeout: 180000 }).trim()
const cli = (...args) =>
  JSON.parse(
    run(process.execPath, [join(root, 'cli.mjs'), 'ledger', ...args], {
      ...process.env,
      PATH: cwd,
      TMPDIR: scratch,
    }),
  )
const aws = (...args) => run(file('aws'), ['s3api', ...args])
function denied(code, ...args) {
  const result = spawnSync(file('aws'), ['s3api', ...args], { cwd, encoding: 'utf8', timeout: 60000 })
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, new RegExp(code))
}
let id
try {
  mkdirSync(scratch, { mode: 0o700 })
  write(
    'client.env',
    'AWS_ACCESS_KEY_ID=' +
      env.RUSTFS_ACCESS_KEY +
      '\nAWS_SECRET_ACCESS_KEY=' +
      env.RUSTFS_SECRET_KEY +
      '\nAWS_DEFAULT_REGION=us-east-1\nAWS_MAX_ATTEMPTS=1\n',
  )
  id = run(
    docker,
    [
      'run',
      '--rm',
      '-d',
      '--network',
      'none',
      '--tmpfs',
      '/data:rw,mode=1777,size=256m',
      '--tmpfs',
      '/logs:rw,mode=1777,size=32m',
      '--env',
      'RUSTFS_ACCESS_KEY',
      '--env',
      'RUSTFS_SECRET_KEY',
      '--env',
      'RUSTFS_CONSOLE_ENABLE=false',
      server,
      '/data',
    ],
    env,
  )
  assert.match(id, /^[a-f0-9]{64}$/)
  // RustFS uses a canonical ID where AWS expects a 12-digit account.
  write(
    'aws',
    `#!/bin/bash
set -eu
box="\${0%/*}"
params=()
for a in "$@"; do
  if [[ "$a" == 123456789012 ]]; then a=$(<"$box/owner"); fi
  params+=("$a")
done
export PATH="$PATH:/usr/bin:/bin:/usr/local/bin"
exec "${docker}" run --rm --network "container:${id}" --env-file "$box/client.env" --volume "$box/scratch:$box/scratch" ${client} --endpoint-url http://127.0.0.1:9000 "\${params[@]}"
`,
    0o700,
  )
  for (let i = 0; i < 30; i++) {
    const r = spawnSync(file('aws'), ['s3api', 'list-buckets'], {
      cwd,
      encoding: 'utf8',
      timeout: 180000,
    })
    if (r.status === 0) break
    assert.ok(i < 29, 'Local service did not start')
    await new Promise((resolve) => setTimeout(resolve, 500))
  }
  aws('create-bucket', '--bucket', bucket, '--object-lock-enabled-for-bucket')
  write('owner', JSON.parse(aws('get-bucket-acl', '--bucket', bucket)).Owner.ID)
  const key = ['--key', 'key']
  cli('keygen', 'key')
  cli('sign-key', 'sign')
  cli('init', join(root, 'examples/upload.kern.json'), ...key)
  for (let i = 0; i < 9; i++) cli('test', ...key)
  cli('export', 'data', ...key)
  cli('checkpoint', 'sign', 'point', ...key)
  write(
    'policy',
    JSON.stringify({
      bucket,
      owner: '123456789012',
      region: 'us-east-1',
      prefix: 'ledger',
      storageClass: 'STANDARD',
      retainUntil: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
      maxBytes: 1048576,
      maxUsd: '0.01',
      rates: {
        gibMonth: '0.03',
        write1000: '0.006',
        read1000: '0.0005',
        retrievalGib: '0',
        transferGib: '0.1',
      },
    }),
  )
  const plan = cli('vault', 'plan', 'data', 'point', 'sign.pub', 'policy', 'plan')
  const receipt = cli(
    'vault',
    'lock',
    'plan',
    'data',
    'point',
    'sign.pub',
    'receipt',
    '--approve',
    plan.approval,
  )
  assert.deepEqual(cli('vault', 'reconcile', 'plan', 'sign.pub', 'second'), receipt)
  const target = ['--bucket', bucket, '--key', plan.key]
  write('scratch/probe', 'synthetic')
  denied(
    'PreconditionFailed',
    'put-object',
    ...target,
    '--if-none-match',
    '*',
    '--body',
    file('scratch/probe'),
  )
  denied('AccessDenied', 'delete-object', ...target, '--version-id=' + receipt.versionId)
  assert.equal(JSON.parse(aws('delete-object', ...target)).DeleteMarker, true)
  assert.equal(cli('vault', 'verify', 'receipt', 'sign.pub').protected, true)
  assert.equal(cli('vault', 'recover', 'receipt', 'sign.pub', 'copy').protected, true)
  for (const [a, b] of [
    ['data', 'range.kledger'],
    ['point', 'range.kledger.checkpoint'],
  ])
    assert.deepEqual(readFileSync(file(a)), readFileSync(file('copy/' + b)))
  const next = cli(
    'archive',
    'data',
    '--receipt',
    'receipt',
    '--checkpoint',
    'point',
    '--public',
    'sign.pub',
    ...key,
  )
  assert.equal(next.previous, plan.object.tip)
  const replica = cli(
    'sync',
    'copy/range.kledger',
    'copy/range.kledger.checkpoint',
    'sign.pub',
    ...key,
    '--dir',
    'restored',
  )
  assert.equal(replica.tip, plan.object.tip)
  console.log(
    'Vault drill passed. Duplicate rejected, version deletion denied, pinned restore and retirement verified.',
  )
  console.log(
    JSON.stringify({
      events: plan.object.last,
      portable: plan.object.portableBytes,
      stored: plan.object.bytes,
    }),
  )
} finally {
  if (id && /^[a-f0-9]{64}$/.test(id)) spawnSync(docker, ['stop', '--time', '2', id], { timeout: 30000 })
  rmSync(cwd, { recursive: true, force: true })
}
