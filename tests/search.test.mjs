import test from 'node:test'
import assert from 'node:assert/strict'
import { search } from '../src/search.mjs'
const rows = ['0004', '0003', '0002', '0001', '0005'].map((n, i) => ({
  sku: 'RC-' + n,
  uf: i === 4 ? '35+5' : '35',
  v: '440',
  desc: i === 4 ? 'doble distinto' : 'ovalado',
  row: i + 2,
}))
test('la similitud no rescata una fila incompatible', async () => {
  const q = '35 uF 440 V oval'
  assert.equal((await search(rows, q, 'palabras')).items.length, 0)
  assert.equal((await search(rows, q, 'sinonimos')).items.length, 3)
  const calls = []
  const embed = async (text) => {
    calls.push(text)
    return [1, 0]
  }
  const result = await search(rows, '35 uF 440 V curvo', 'hibrido', embed)
  assert.deepEqual(
    result.items.map((r) => r.sku),
    ['RC-0001', 'RC-0002', 'RC-0003'],
  )
  assert.ok(calls.every((s) => !s.includes('distinto')))
  const count = calls.length
  await search(rows, 'capacitor de 35', 'hibrido', embed)
  assert.equal(calls.length, count)
  await assert.rejects(search(rows, q, 'hibrido', async () => [NaN]))
})
test('una referencia no permite omitir un descriptor y el texto no incluye medidas', async () => {
  const r = await search(rows, 'RC-0001 cuaderno', 'palabras')
  assert.equal(r.items.length, 0)
  const text = []
  await search(
    [{ ...rows[0], desc: 'RC-0004 Capacitor simple 35 µF 440 V ovalado' }],
    'RC-0004 ovalado',
    'hibrido',
    async (s) => {
      text.push(s)
      return [1, 0]
    },
  )
  assert.deepEqual(text, ['query: ovalado', 'passage: ovalado'])
})

test('las negaciones explícitas no se convierten en una recomendación semántica', async () => {
  for (const method of ['palabras', 'sinonimos', 'hibrido']) {
    for (const query of [
      '35 µF 440 V no ovalado',
      '35 µF 440 V sin forma ovalada',
      'no RC-0001',
      '35 uF 440 V excepto ovalado',
    ]) {
      const out = await search(rows, query, method, async () => [1, 0])
      assert.deepEqual(out.items, [], query + ' / ' + method)
    }
  }
})
