import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
test('la reserva es indispensable', () => {
  assert.ok(existsSync('scripts/check.mjs'))
  const r = spawnSync(process.execPath, ['scripts/check.mjs', 'eval/inexistente'], { encoding: 'utf8' })
  assert.equal(r.status, 2)
  assert.match(r.stderr, /inválida/)
  for (const path of ['README.md', 'README.en.md']) {
    const doc = readFileSync(path, 'utf8')
    for (const cmd of ['npm ci', 'npm run model', 'npm start', 'npm run check']) assert.ok(doc.includes(cmd))
  }
})
