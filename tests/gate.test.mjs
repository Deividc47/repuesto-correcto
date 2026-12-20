import test from 'node:test'
import assert from 'node:assert/strict'
import { gate } from '../src/gate.mjs'
const rows = ['440', '440', '370'].map((v, i) => ({
  sku: 'S' + i,
  row: i + 2,
  desc: 'modelo ' + i,
  v,
  uf: '35',
}))
const ids = Array.from({ length: 50 }, (_, i) => 'T' + i)
const key = Object.fromEntries(
  ids.map((id, i) => [id, { target: i < 40 ? 'S0' : null, v: i < 40 ? '440' : '220' }]),
)
const runs = ['palabras', 'sinonimos', 'hibrido'].flatMap((method) =>
  ids.map((id, i) => {
    const hit = i < (method === 'palabras' ? 32 : 36)
    return { id, method, items: hit ? [rows[0]] : [], state: hit ? 'candidatos' : 'sin_coincidencias', ms: 1 }
  }),
)
test('bloquea con la primera posición acertada', () => {
  function check(change = () => {}) {
    const sample = structuredClone(runs)
    change(sample)
    return gate(rows, key, sample)
  }
  assert.equal(check().code, 0)
  const bad = check((s) => s[100].items.push(rows[1], rows[2]))
  assert.equal(bad.code, 1)
  assert.ok(bad.critical.includes('hibrido/T0/3'))
  assert.equal(check((s) => s.pop()).code, 2)
  assert.equal(gate(rows, { ...key, T1: { target: 'FALTA' } }, runs).code, 2)
  assert.equal(check((s) => (s[0].id = 'T1')).code, 2)
  assert.equal(check((s) => (s[49].state = 'aclarar')).code, 1)
  assert.equal(check((s) => (s[100].items = [rows[1]])).code, 1)
  assert.equal(check((s) => Object.assign(s[32], { items: [rows[0]], state: 'candidatos' })).code, 1)
})
