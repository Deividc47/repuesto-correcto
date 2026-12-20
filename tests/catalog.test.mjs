import test from 'node:test'
import assert from 'node:assert/strict'
import { catalog } from '../src/catalog.mjs'
const head = 'sku,descripcion,capacidad_uf,voltaje_v\r\n'
const row = 'rc-0001,"Capacitor, ovalado",35 + 5,440'
test('importación íntegra', () => {
  assert.deepEqual(catalog('\ufeff' + head + row), [
    { sku: 'RC-0001', desc: 'Capacitor, ovalado', uf: '35+5', v: '440', row: 2 },
  ])
  for (const s of [
    head,
    head + row + '\n' + row.toUpperCase(),
    head + row + ',x',
    head + row.replace('35 + 5', '35.5'),
    head.replace('sku', 'id') + row,
    head + Array(101).fill(row).join('\n'),
  ])
    assert.throws(() => catalog(s))
})
test('límite por número de artículos únicos y cabecera inequívoca', () => {
  const data = Array.from({ length: 101 }, (_, i) => row.replace('0001', String(i).padStart(4, '0')))
  assert.equal(catalog(head + data.slice(0, 100).join('\n')).length, 100)
  assert.throws(() => catalog(head + data.join('\n')), /100/)
  assert.throws(() => catalog('"sku,descripcion",capacidad_uf,voltaje_v\n"RC-0001,azul",35,440'), /cabecera/)
})
