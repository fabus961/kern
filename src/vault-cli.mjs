import { constants } from 'node:fs'
import { parse } from './kern.mjs'
import { join } from 'node:path'
import { open, mkdir, lstat } from 'node:fs/promises'
import { readBundle, readSigningKey, writeBundle } from './ledger.mjs'
import { planVault, lockVault, reconcileVault, verifyVault, recoverVault } from './vault.mjs'

async function readPolicy(file) {
  const fd = await open(
    file,
    constants.O_RDONLY | (constants.O_NOFOLLOW || 0) | (constants.O_NONBLOCK || 0),
  )
  try {
    const stat = await fd.stat()
    if (!stat.isFile() || stat.size > 8192) throw Object.assign(Error(), { code: 'VAULT_POLICY' })
    const raw = Buffer.alloc(8193)
    const { bytesRead } = await fd.read(raw, 0, raw.length, 0)
    if (bytesRead !== stat.size) throw Object.assign(Error(), { code: 'VAULT_POLICY' })
    try {
      return parse(new TextDecoder('utf-8', { fatal: true }).decode(raw.subarray(0, bytesRead)))
    } catch {
      throw Object.assign(Error(), { code: 'VAULT_POLICY' })
    }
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
  if (action === 'verify' && args.length === 2)
    return verifyVault(await metadata(args[0]), await readSigningKey(args[1]))
  if (action === 'recover' && args.length === 3) {
    const [file, publicKey, out] = args
    await unused(out)
    const { bundle, checkpoint, ...status } = await recoverVault(
      await metadata(file),
      await readSigningKey(publicKey),
    )
    await mkdir(out, { mode: 0o700 })
    const target = join(out, 'range.kledger')
    await writeBundle(target, bundle)
    await writeBundle(target + '.checkpoint', checkpoint)
    return status
  }
  usage('Incorrect vault arguments.')
}
