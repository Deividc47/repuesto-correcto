import { once } from 'node:events'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { createApp } from '../server.mjs'
const server = createApp().listen(0, '127.0.0.1')
await once(server, 'listening')
const base = 'http://127.0.0.1:' + server.address().port
let browser
try {
  await mkdir('runs', { recursive: true })
  browser = await chromium.launch()
  for (const width of [1360, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.route('**/*', (r) => {
      if (new URL(r.request().url()).origin === base) return r.continue()
      errors.push(r.request().url())
      return r.abort()
    })
    await page.goto(base)
    const cards = page.locator('li')
    const perform = async (selector) => {
      const pending = page.waitForResponse('**/api/search')
      await page.click(selector)
      const response = await pending
      assert.ok(response.ok(), await response.text())
      await page.waitForFunction(() => document.querySelector('#message').dataset.state !== 'loading')
    }
    for (const [i, state, expected, exclude] of [
      [2, 'aclarar'],
      [0, 'candidatos', 'RC-0001', 'RC-0002'],
      [1, 'candidatos', 'RC-0002', 'RC-0001'],
      [3, 'sin_coincidencias'],
    ]) {
      await perform('#presets button:nth-of-type(' + (i + 1) + ')')
      assert.equal(await page.locator('#message').getAttribute('data-state'), state)
      if (expected) {
        assert.ok((await cards.first().innerText()).includes(expected))
        assert.ok(!(await cards.allTextContents()).join().includes(exclude))
        assert.ok((await cards.count()) <= 3)
      } else assert.equal(await cards.count(), 0)
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      if (i === 0) await page.screenshot({ path: 'runs/demo-' + width + '.png', fullPage: true })
    }
    for (const m of ['palabras', 'sinonimos', 'hibrido']) {
      await page.selectOption('#method', m)
      await page.fill('#q', '35 µF 440 V oval')
      await perform('#submit')
      if (m === 'palabras') assert.equal(await cards.count(), 0)
      else assert.match(await cards.first().innerText(), /RC-0001/)
      console.log(width, m, await cards.count(), 'candidatos')
    }
    await page.setInputFiles('#file', {
      name: 'local.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('sku,descripcion,capacidad_uf,voltaje_v\nRC-9999,<b>Azul</b>,50,220'),
    })
    assert.equal(await cards.count(), 0)
    await page.fill('#q', 'rc-9999')
    await perform('#submit')
    assert.equal(await page.locator('.desc').textContent(), '<b>Azul</b>')
    assert.equal(await page.locator('.desc b').count(), 0)
    await page.click('#restore')
    assert.equal(await cards.count(), 0)
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await browser?.close()
  server.close()
}
