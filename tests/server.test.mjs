import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createApp } from '../server.mjs'
test('API local', async (t) => {
  const server = createApp(async () => {
    throw Error('offline')
  }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const base = 'http://127.0.0.1:' + server.address().port
  const csv = await (await fetch(base + '/demo.csv')).text()
  const post = (patch = {}, origin = base) =>
    fetch(base + '/api/search', {
      method: 'POST',
      headers: { origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ csv, q: '35 uF 440 V ovalado', method: 'palabras', ...patch }),
    })
  assert.equal((await post()).status, 200)
  assert.equal((await post({ csv: 'mal' })).status, 400)
  assert.equal((await post({}, 'https://example.org')).status, 403)
  assert.equal((await fetch(base + '/eval/key.json')).status, 404)
  assert.equal((await post({ csv: 'x'.repeat(200000) })).status, 413)
  assert.equal((await post({ method: 'hibrido' })).status, 503)
})
