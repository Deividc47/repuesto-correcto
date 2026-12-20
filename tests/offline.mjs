import assert from 'node:assert/strict'
globalThis.fetch = async () => {
  throw Error('Red deshabilitada')
}
const { embed } = await import('../src/model.mjs')
const v = await embed('query: carcasa curva')
assert.equal(v.length, 384)
console.log(v.length)
const { search } = await import('../src/search.mjs')
const rows = ['ovalado', 'asa', 'cilindro', 'azul'].map((desc, i) => ({
  desc,
  uf: '30',
  v: '410',
  row: i + 2,
  sku: 'RC-900' + i,
}))
for (const [i, term] of ['oval', 'agarradera', 'cilíndrico', 'azulado', 'cuaderno'].entries()) {
  const r = await search(rows, term + ' 30 uF 410 V', 'hibrido', embed)
  if (i === 4) assert.equal(r.items.length, 0)
  else assert.equal(r.items[0]?.sku, rows[i].sku)
}
