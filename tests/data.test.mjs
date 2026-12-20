import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { catalog } from '../src/catalog.mjs'
test('reserva independiente', () => {
  const rows = catalog(readFileSync('data/demo.csv', 'utf8'))
  const q = JSON.parse(readFileSync('eval/questions.json'))
  const key = JSON.parse(readFileSync('eval/key.json'))
  assert.equal(rows.length, 100)
  assert.equal(q.length, 50)
  assert.equal(new Set(q.map((x) => x.text)).size, 50)
  assert.equal(new Set(q.map((x) => x.id)).size, 50)
  assert.equal(Object.keys(key).length, 50)
  assert.equal(Object.values(key).filter((x) => x.target).length, 40)
  for (const { id } of q) {
    const k = key[id]
    const eligible = rows.filter((r) => ['sku', 'uf', 'v'].every((p) => !k[p] || r[p] === k[p]))
    if (k.target) {
      assert.ok(eligible.some((r) => r.sku === k.target))
      if (!k.sku) assert.ok(eligible.length > 3)
    } else {
      assert.equal(eligible.length, 0)
      assert.ok(k.reason)
    }
  }
})

test('los archivos congelados coinciden con el manifiesto', async () => {
  const { createHash } = await import('node:crypto')
  const paths = ['data/demo.csv', 'eval/questions.json', 'eval/key.json']
  const lines = paths.map(
    (path) => createHash('sha256').update(readFileSync(path)).digest('hex') + '  ' + path,
  )
  assert.equal(readFileSync('eval/manifest.sha256', 'utf8').trim(), lines.join('\n'))
})
