import { open } from 'node:fs/promises'
import { readBundle, readSigningKey, writeBundle } from './ledger.mjs'
import { planVault, lockVault, reconcileVault } from './vault.mjs'

async function readPolicy(file) {
  const fd = await open(file, 'r')
  try {
    const stat = await fd.stat()
    if (!stat.isFile() || stat.size > 8192) throw Object.assign(Error(), { code: 'VAULT_POLICY' })
    const raw = Buffer.alloc(8193)
    const { bytesRead } = await fd.read(raw, 0, raw.length, 0)
    if (bytesRead !== stat.size) throw Object.assign(Error(), { code: 'VAULT_POLICY' })
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(raw.subarray(0, bytesRead)))
  } finally {
    await fd.close()
  }
}
async function source(bundle, checkpoint, publicKey) {
  return [
    await readBundle(bundle),
    await readBundle(checkpoint, { checkpoint: true }),
    await readSigningKey(publicKey),
  ]
}

async function unused(name) {
  const { lstat } = await import('node:fs/promises')
  try {
    await lstat(name)
  } catch (error) {
    if (error.code === 'ENOENT') return
    throw error
  }
  throw Object.assign(Error(), { code: 'EEXIST' })
}
const metadata = (file) => readBundle(file, { checkpoint: true })
export async function vaultCommand([action, ...args], usage) {
  if (args.some((name) => !name || name === '-')) usage('Use explicit vault file paths.')
  if (action === 'plan' && args.length === 5) {
    const [bundle, checkpoint, publicKey, policy, file] = args
    const plan = planVault(...(await source(bundle, checkpoint, publicKey)), await readPolicy(policy))
    await writeBundle(file, plan)
    if (!plan.cost.withinBudget) process.exitCode = 1
    return plan
  }
  if (action === 'lock' && args.length === 7 && args[5] === '--approve') {
    const [file, bundle, checkpoint, publicKey, out, , approval] = args
    await unused(out)
    const receipt = await lockVault(
      await metadata(file),
      ...(await source(bundle, checkpoint, publicKey)),
      approval,
    )
    await writeBundle(out, receipt)
    return receipt
  }
  if (action === 'reconcile' && args.length === 3) {
    const [file, publicKey, out] = args
    await unused(out)
    const receipt = await reconcileVault(await metadata(file), await readSigningKey(publicKey))
    await writeBundle(out, receipt)
    return receipt
  }
  usage('Incorrect vault arguments.')
}
