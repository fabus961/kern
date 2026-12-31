import { chromium, firefox } from 'playwright'
import { mkdtemp, rm, chmod } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import {
  readLedgerKey,
  readBundle,
  createLedger,
  writeSigningKey,
  readSigningKey,
} from '../../src/ledger.mjs'
import { ledgerEngine } from '../../src/ledger-core.mjs'
import * as Kern from '../../src/kern.mjs'

const dir = await mkdtemp(join(tmpdir(), 'kern-editor-ledger-'))
try {
  for (const type of [chromium, firefox]) {
    const browser = await type.launch()
    try {
      const language = type === chromium ? 'en' : 'de'
      const page = await browser.newPage({
        viewport: { width: language === 'en' ? 1280 : 390, height: 820 },
      })
      page.setDefaultTimeout(5000)
      const failures = []
      page.on('pageerror', (e) => failures.push(e.message))
      page.on('request', (r) => {
        if (/^https?:/.test(r.url())) failures.push('unexpected network')
      })
      page.on('dialog', (d) => d.accept())
      const url = new URL('../../Kern.html?example=upload&lang=' + language, import.meta.url)
      await page.goto(url.href)
      const download = async (selector) => {
        const [file] = await Promise.all([page.waitForEvent('download'), page.click(selector)])
        const path = join(dir, file.suggestedFilename())
        await file.saveAs(path)
        await chmod(path, 0o600)
        return path
      }
      await page.click('#ledger')
      const keyfile = await download('#ledgerStart')
      await page.waitForSelector('[data-seq="1"]')
      await page.click('#dismiss')
      await page.click('#sources [data-key="patch"]')
      await page.click('#patchBtn')
      await page.click('#dialogBody .primary')
      await page.click('#runBtn')
      await page.click('#ledger')
      await page.waitForSelector('[data-seq="4"]')
      await page.fill('#dialogBody input[type=search]', 'chunked')
      assert.equal(await page.locator('#ledgerFeed [data-seq]').count(), 2)
      await page.fill('#dialogBody input[type=search]', '')
      await page.click('[data-seq="1"]')
      await page.waitForSelector('#ledgerRestore')
      assert.match(await page.textContent('#ledgerDetail'), /chunked/)
      await page.click('#ledgerRestore')
      await page.waitForSelector('[data-seq="5"]')
      const archive = await download('#ledgerExport')
      const bundle = await readBundle(archive),
        key = await readLedgerKey(keyfile)
      const engine = ledgerEngine(Kern)
      const decoded = await engine.read(await engine.key(key), bundle.parts[0])
      const replica = createLedger(join(dir, 'replica-' + language), { key })
      const signing = join(dir, language + '.ledger-sign')
      await writeSigningKey(signing)
      await replica.importLocal(bundle)
      const point = await replica.checkpoint(await readSigningKey(signing))
      assert.equal((await replica.verify(point, await readSigningKey(signing + '.pub'))).last, 5)
      assert.deepEqual(
        decoded.events.map((e) => e.kind),
        ['init', 'preview', 'patch', 'run', 'restore'],
      )
      assert.equal(decoded.events[4].revision, decoded.events[0].revision)
      assert.equal(decoded.events[3].replayable, false)
      assert.ok(!JSON.stringify(bundle).includes('chunked'))
      await page.click('#ledgerStop')
      await page.click('#ledger')
      await page.setInputFiles('#ledgerArchive', archive)
      await page.setInputFiles('#ledgerKey', {
        name: 'bad.ledger-key',
        mimeType: 'text/plain',
        buffer: Buffer.from(engine.generateKey()),
      })
      await page.click('#ledgerOpen')
      await page.waitForSelector('#dialogBody [role=alert]')
      await page.setInputFiles('#ledgerKey', keyfile)
      await page.click('#ledgerOpen')
      await page.waitForSelector('[data-seq="5"]')
      assert.ok(await page.evaluate(() => !localStorage.getItem('kern.workspace.1')))
      assert.deepEqual(failures, [])
      console.log(
        type.name(),
        language,
        '· opt-in, patch, run, diff, restore, export, key rejection, reopen',
      )
    } finally {
      await browser.close()
    }
  }
} finally {
  await rm(dir, { recursive: true, force: true })
}
