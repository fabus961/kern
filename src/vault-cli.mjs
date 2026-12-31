import { open } from 'node:fs/promises'
import { readBundle, readSigningKey, writeBundle } from './ledger.mjs'
import { planVault } from './vault.mjs'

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

export async function vaultCommand([action, ...args], usage) {
  if (args.some((name) => !name || name === '-')) usage('Use explicit vault file paths.')
  if (action === 'plan' && args.length === 5) {
    const [bundle, checkpoint, publicKey, policy, file] = args
    const plan = planVault(...(await source(bundle, checkpoint, publicKey)), await readPolicy(policy))
    await writeBundle(file, plan)
    if (!plan.cost.withinBudget) process.exitCode = 1
    return plan
  }
  usage('Incorrect vault arguments.')
}
