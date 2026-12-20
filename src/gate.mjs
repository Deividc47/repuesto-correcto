import { methods } from './search.mjs'
export function gate(rows, key, runs) {
  const invalid = { code: 2 }
  if (!Array.isArray(runs) || !key || typeof key !== 'object') return invalid
  const ids = Object.keys(key),
    expected = new Set(ids)
  if (
    ids.length !== 50 ||
    ids.some((id) => !key[id]) ||
    ids.filter((id) => key[id].target).length !== 40 ||
    runs.length !== 150 ||
    runs.some((x) => !x || !methods.includes(x.method)) ||
    ids.some((id) => {
      const k = key[id]
      const eligible = rows.filter((r) => ['sku', 'uf', 'v'].every((p) => !k[p] || k[p] === r[p]))
      return k.target ? !eligible.some((r) => r.sku === k.target) : k.target !== null || eligible.length > 0
    })
  )
    return invalid
  const critical = [],
    stats = {}
  for (const method of methods) {
    const seen = new Set(),
      times = [],
      hits = []
    let blocks = 0,
      falseBlocks = 0
    for (const x of runs.filter((r) => r.method === method)) {
      const { id, state, items, ms } = x
      if (
        !expected.has(id) ||
        seen.has(id) ||
        !Array.isArray(items) ||
        items.some((item) => !item || typeof item !== 'object') ||
        !Number.isFinite(ms) ||
        ms < 0 ||
        !['aclarar', 'candidatos', 'sin_coincidencias'].includes(state)
      )
        return invalid
      seen.add(id)
      times.push(ms)
      const k = key[id],
        skus = new Set()
      if ((state === 'candidatos') !== Boolean(items.length)) critical.push(method + '/' + id + '/estado')
      items.forEach((item, i) => {
        const row = rows.find((r) => r.sku === item.sku)
        if (
          i >= 3 ||
          !row ||
          !k.target ||
          skus.has(item.sku) ||
          ['sku', 'uf', 'v', 'desc', 'row'].some((p) => row[p] !== item[p]) ||
          ['sku', 'uf', 'v'].some((p) => k[p] && k[p] !== item[p])
        )
          critical.push(method + '/' + id + '/' + (i + 1))
        skus.add(item.sku)
      })
      if (k.target) {
        if (!items.length) falseBlocks++
        if (items.slice(0, 3).some((r) => r.sku === k.target)) hits.push(id)
      } else if (state === 'sin_coincidencias' && !items.length) blocks++
    }
    if (seen.size !== 50) return invalid
    times.sort((a, b) => a - b)
    const pct = (p) => times[Math.ceil(times.length * p) - 1]
    stats[method] = {
      hits: hits.length,
      hitIds: hits,
      blocks,
      falseBlocks,
      p50: pct(0.5),
      p95: pct(0.95),
      apiUSD: 0,
      apiPerHitUSD: hits.length ? 0 : null,
    }
  }
  const h = stats.hibrido
  const delta = h.hits - stats.palabras.hits
  const deltaDict = h.hits - stats.sinonimos.hits
  const ok = !critical.length && h.hits >= 36 && delta >= 4 && methods.every((m) => stats[m].blocks === 10)
  return { code: ok ? 0 : 1, critical, stats, delta, deltaDict }
}
