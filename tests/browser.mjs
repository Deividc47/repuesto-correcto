import assert from 'node:assert/strict'
import { once } from 'node:events'
import { chromium } from 'playwright'
import { createApp } from '../server.mjs'
const server = createApp().listen(0, '127.0.0.1')
await once(server, 'listening')
const base = 'http://127.0.0.1:' + server.address().port
let browser
try {
  browser = await chromium.launch()
  for (const width of [1360, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 850 } })
    const external = []
    await page.route('**/*', (r) => {
      if (new URL(r.request().url()).origin === base) return r.continue()
      external.push(r.request().url())
      return r.abort()
    })
    await page.goto(base)
    page.setDefaultTimeout(4000)
    const cards = page.locator('li')
    await page.selectOption('#method', 'palabras')
    async function go(query, expected) {
      await page.fill('#q', query)
      await page.click('#submit')
      await page
        .locator('#message')
        .filter({ hasText: expected })
        .or(page.locator('li').filter({ hasText: expected }))
        .first()
        .waitFor()
    }
    await go('capacitor de 35 440 V ovalado', 'RC-0001')
    assert.match(await cards.first().innerText(), /35 µF.*440 V.*registro 2/s)
    await go('capacitor de 35 + 5 440 V ovalado', 'RC-0002')
    assert.equal(await cards.count(), 1)
    await go('capacitor de 35', 'voltaje')
    assert.equal(await cards.count(), 0)
    await go('RC-0001 370 V', 'incompatible')
    assert.equal(await cards.count(), 0)
    await page.route(
      '**/api/search',
      async (route) => {
        const response = await route.fetch()
        await new Promise((r) => setTimeout(r, 150))
        await route.fulfill({ response }).catch(() => {})
      },
      { times: 1 },
    )
    await page.fill('#q', 'RC-0001')
    const started = page.waitForRequest('**/api/search')
    await page.click('#submit')
    await started
    await page.fill('#q', 'capacitor de 35')
    await page.waitForTimeout(300)
    assert.equal(await cards.count(), 0)
    await page.setInputFiles('#file', { name: 'mal.csv', mimeType: 'text/csv', buffer: Buffer.from('sku') })
    await go('RC-0001', 'cabecera')
    assert.equal(await cards.count(), 0)
    assert.equal(await page.evaluate(() => document.body.scrollWidth <= innerWidth), true)
    assert.deepEqual(external, [])
    await page.close()
  }
} finally {
  await browser?.close()
  server.close()
}
