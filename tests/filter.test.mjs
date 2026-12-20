import test from 'node:test'
import assert from 'node:assert/strict'
import { filter } from '../src/filter.mjs'
import { catalog } from '../src/catalog.mjs'
const rows = catalog(
  'sku,descripcion,capacidad_uf,voltaje_v\nRC-0001,ovalado,35,440\nRC-0002,ovalado,35+5,440\nRC-0003,ovalado,35,370',
)
test('sin inferir equivalencias', () => {
  const run = (q) => filter(rows, q)
  assert.equal(run('rc-0001').items[0].sku, 'RC-0001')
  assert.equal(run('capacitor de 35 440 V').items[0].sku, 'RC-0001')
  for (const unit of ['μF', 'µF', 'uF', ''])
    assert.deepEqual(
      run('capacitor de 35 + 5 ' + unit + ' 440 V').items.map((r) => r.sku),
      ['RC-0002'],
    )
  for (const s of [
    'capacitor de 35',
    '35 µF 370 V o 440 V',
    '35 mF 440 V',
    '35.5 uF 440 V',
    '35 uF 370/440 V',
    '35 uF 440 V 60 Hz',
    'RC-001',
    'RC-0001 35+ 440 V',
  ]) {
    assert.equal(run(s).state, 'aclarar', s)
    assert.deepEqual(run(s).items, [])
  }
  for (const s of ['RC-0001 370 V', 'RC-9999', '5+35 uF 440 V', '40 uF 440 V', 'capacitor doble 35 uF 440 V'])
    assert.equal(run(s).state, 'sin_coincidencias', s)
  assert.equal(filter(Array(4).fill(rows[0]), '35 uf 440 V').state, 'aclarar')
})
test('una cifra aislada, un rango o una unidad ajena no se reinterpretan', () => {
  for (const q of [
    'capacitor de 35 440 V +5 µF',
    'capacitor de 440 V 35',
    'capacitor de 35 pF 440 V ovalado',
    'capacitor de 35 F 440 V ovalado',
    '−35 µF 440 V',
    '35 µF >440 V',
    'RC-0001-X',
    'RC-0001/2',
    '35 uF 440 V ±5',
    'RC-0001 35.1 µF',
    'capacitor de 35 kW 440 V',
  ]) {
    assert.equal(filter(rows, q).state, 'aclarar', q)
  }
})
test('el descriptor de color no se interpreta como una unidad', () => {
  assert.equal(filter(rows, 'capacitor de 35 440 V caja roja').text, 'caja roja')
})

test('un código con etiqueta se interpreta como referencia completa', () => {
  for (const query of ['Código RC-0001', 'Referencia RC-0001', 'SKU RC-0001']) {
    const r = filter(rows, query)
    assert.equal(r.state, 'candidatos', query)
    assert.equal(r.items[0].sku, 'RC-0001')
  }
})

test('el valor abreviado no acepta magnitudes distintas de µF', () => {
  for (const unit of [
    'VAC',
    'mm',
    'Ω',
    '㎜',
    'cm',
    'mAh',
    'VDC',
    'kVA',
    'bar',
    '%',
    'kΩ',
    'kg',
    'BTU',
    'rpm',
    '°C',
  ]) {
    const q = 'capacitor de 35 ' + unit + ' 440 V ovalado'
    assert.equal(filter(rows, q).state, 'aclarar', q)
  }
})
test('admite la preposición entre dos medidas explícitas', () => {
  assert.equal(filter(rows, 'capacitor de 35 µF a 440 V').items[0]?.sku, 'RC-0001')
})
test('distingue amperios de preposiciones en el descriptor', () => {
  assert.equal(filter(rows, 'capacitor de 35 A 440 V ovalado').state, 'aclarar')
  assert.equal(filter(rows, '35 µF 440 V pintado a mano').text, 'pintado a mano')
})
