import test from 'node:test'
import assert from 'node:assert/strict'
import { filter } from '../src/filter.mjs'
import { catalog } from '../src/catalog.mjs'
const rows = catalog('sku,descripcion,capacidad_uf,voltaje_v\nRC-0001,ovalado,35,440\nRC-0002,ovalado,35+5,440\nRC-0003,ovalado,35,370')
test('sin inferir equivalencias', () => {
  const run = q=>filter(rows,q)
  assert.equal(run('rc-0001').items[0].sku,'RC-0001')
  assert.equal(run('capacitor de 35 440 V').items[0].sku,'RC-0001')
  for (const unit of ['μF','µF','uF',''])
    assert.deepEqual(run('capacitor de 35 + 5 '+unit+' 440 V').items.map(r=>r.sku),['RC-0002'])
  for (const s of ['capacitor de 35','35 µF 370 V o 440 V','35 mF 440 V',
    '35.5 uF 440 V','35 uF 370/440 V','35 uF 440 V 60 Hz','RC-001','RC-0001 35+ 440 V']) {
    assert.equal(run(s).state,'aclarar',s)
    assert.deepEqual(run(s).items,[])
  }
  for (const s of ['RC-0001 370 V','RC-9999','5+35 uF 440 V','40 uF 440 V',
    'capacitor doble 35 uF 440 V']) assert.equal(run(s).state,'sin_coincidencias',s)
  assert.equal(filter(Array(4).fill(rows[0]),'35 uf 440 V').state,'aclarar')
})
