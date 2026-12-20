import test from 'node:test'
import assert from 'node:assert/strict'
import { encoder } from '../src/model.mjs'
test('reintento y caché', async () => {
  let calls = 0,
    runs = 0
  const e = encoder(async () => {
    if (++calls === 1) throw Error('sin modelo')
    return async () => {
      runs++
      return { data: [1, ...Array(383).fill(0)] }
    }
  })
  await assert.rejects(e('passage: pieza'))
  await e('passage: pieza')
  await e('passage: pieza')
  assert.deepEqual([calls, runs], [2, 1])
})
