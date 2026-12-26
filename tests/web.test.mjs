import assert from 'node:assert/strict'
import { copyFile, mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test, { after } from 'node:test'
import { pathToFileURL } from 'node:url'
import { prepare } from '../web/prepare.mjs'

const out = await mkdtemp(join(tmpdir(), 'repuesto-web-'))
after(() => rm(out, { recursive: true, force: true }))
await prepare(out)
await copyFile('web/tool.mjs', join(out, 'tool.mjs'))
const { lookup } = await import(pathToFileURL(join(out, 'tool.mjs')))

test('la web conserva la fila y las medidas del catálogo en los dos idiomas', async () => {
  assert.deepEqual(await readFile(join(out, 'demo.csv')), await readFile('data/demo.csv'))
  for (const [q, sku, row] of [
    ['capacitor de 35 440 V ovalado', 'RC-0001', 2],
    ['dual oval capacitor 35+5 µF 440 V', 'RC-0002', 3],
    ['35 uF 370 V blue cylinder', 'RC-0013', 14],
    ['35 µF 440 V con imán', 'RC-0041', 42],
    ['RC-0100', 'RC-0100', 101],
  ]) {
    const result = await lookup(q)
    assert.equal(result.method, 'sinonimos')
    assert.deepEqual(result.items.map((r) => [r.sku, r.row]), [[sku, row]], q)
  }
})

test('sin candidato si falta información, se contradice el código o se invierte la capacidad', async () => {
  for (const q of ['capacitor de 35', '35 µF 440 V', '35 µF 440/370 V oval', '35 mF 440 V oval']) {
    assert.equal((await lookup(q)).state, 'aclarar', q)
  }
  for (const q of [
    'RC-0001 370 V', 'dual 35 µF 440 V oval', '5+35 µF 440 V oval',
    'single 35+5 µF 440 V oval', '35 µF 440 V not blue', 'RC-0001 sin cuerpo ovalado',
    '35 µF 440 V exclude oval','35 µF 440 V avoid blue','35 µF 440 V anything but oval',
    "I don't want oval 35 µF 440 V",
  ]) {
    assert.deepEqual((await lookup(q)).items, [], q)
  }
})

test('cada candidato respeta todos los filtros de las 50 consultas de control', async () => {
  const key = JSON.parse(await readFile('eval/key.json'))
  for (const { id, text } of JSON.parse(await readFile('eval/questions.json'))) {
    const { items } = await lookup(text)
    if (!key[id].target) assert.deepEqual(items, [], id)
    for (const row of items) {
      for (const field of ['sku', 'uf', 'v']) {
        if (key[id][field]) assert.equal(row[field], key[id][field], id)
      }
    }
  }
})
