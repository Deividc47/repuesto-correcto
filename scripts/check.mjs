import { readFileSync as read, writeFileSync as write, mkdirSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { platform, arch } from 'node:os'
import { catalog } from '../src/catalog.mjs'
import { search, methods, settings } from '../src/search.mjs'
import { embed, revision } from '../src/model.mjs'
import { clean } from '../src/filter.mjs'
import { gate } from '../src/gate.mjs'
async function main() {
  const file = process.argv[2] ?? 'eval/manifest.sha256'
  const manifest = read(file, 'utf8').trim().split(/\r?\n/)
  const names = ['data/demo.csv', 'eval/questions.json', 'eval/key.json']
  if (
    manifest.length !== 3 ||
    names.some(
      (name, i) => createHash('sha256').update(read(name)).digest('hex') + '  ' + name !== manifest[i],
    )
  )
    throw Error('Reserva modificada')
  const rows = catalog(read(names[0], 'utf8')),
    q = JSON.parse(read(names[1], 'utf8'))
  if (rows.length !== 100 || q.length !== 50 || new Set(q.map((x) => x.text)).size !== 50)
    throw Error('Conjunto inválido')
  const start = performance.now()
  await embed('query: calentamiento')
  const initMs = performance.now() - start
  for (const row of rows) await embed('passage: ' + clean(row.desc))
  const indexMs = performance.now() - start - initMs
  const runs = []
  for (const method of methods) {
    await search(rows, '35 uF 440 V azul', method, embed)
    for (const { id, text } of q) {
      const t = performance.now()
      const out = await search(rows, text, method, embed)
      runs.push({ id, ...out, ms: performance.now() - t })
    }
  }
  const key = JSON.parse(read(names[2], 'utf8'))
  const result = gate(rows, key, runs)
  if (result.code === 2) throw Error('Faltan resultados válidos')
  const { stats, delta, deltaDict, critical } = result
  const losses = stats.sinonimos.hitIds.filter((id) => !stats.hibrido.hitIds.includes(id))
  const gains = stats.hibrido.hitIds.filter((id) => !stats.sinonimos.hitIds.includes(id))
  const a = await embed('passage: ' + clean(rows[0].desc))
  const b = await embed('passage: ' + clean(rows[1].desc))
  const similarity = a.reduce((s, v, i) => s + v * b[i], 0)
  const version = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
  const env = [process.version, platform(), arch(), 'CPU', 'Transformers.js 4.3.2', 'q8', revision].join(
    ' · ',
  )
  const report = [
    '# Evaluación sintética de Repuesto Correcto',
    '',
    'Motor en ' + version + ' · ' + env,
    '',
    'Carga en ms ' + initMs.toFixed(1) + ' · Índice en ms ' + indexMs.toFixed(1),
    '',
    '| Método | Aciertos /40 | Bloqueos /10 | Falsos bloqueos | p50 ms | p95 ms | USD API/acierto |',
    '|---|---:|---:|---:|---:|---:|---:|',
    ...methods.map((m) => {
      const s = stats[m]
      return (
        '| ' +
        [
          m,
          s.hits,
          s.blocks,
          s.falseBlocks,
          s.p50.toFixed(2),
          s.p95.toFixed(2),
          s.apiPerHitUSD ?? 'sin aciertos',
        ].join(' | ') +
        ' |'
      )
    }),
    '',
    'Consultas calientes. Gasto de API total USD 0. Cómputo local sin estimar.',
    '',
    'Salida ' +
      result.code +
      ' · Críticos ' +
      critical.length +
      ' · Diferencia con palabras ' +
      delta +
      ' · Diferencia con sinónimos ' +
      deltaDict,
    '',
    ...critical.map((position) => 'Error crítico (método/consulta/posición) · ' + position),
    'Ganancias frente a sinónimos ' +
      (gains.join(', ') || 'ninguna') +
      ' · Pérdidas ' +
      (losses.join(', ') || 'ninguna'),
    '',
    'Coseno descriptivo RC-0001 frente a RC-0002 = ' +
      similarity.toFixed(4) +
      '. Al quitar las medidas y el tipo, ambos textos quedan iguales. El filtro separa 35 de 35+5.',
    '',
    critical.length
      ? 'Corregir las incompatibilidades antes de cualquier prueba comercial.'
      : deltaDict <= 0
        ? 'Priorizar el diccionario en una prueba posterior.'
        : result.code
          ? 'Revisar fallos con datos nuevos.'
          : 'Validar tiempos con un distribuidor.',
  ]
  mkdirSync('runs', { recursive: true })
  write(
    'runs/result.json',
    JSON.stringify(
      { version, env, settings, manifest, initMs, indexMs, similarity, runs, ...result },
      null,
      2,
    ),
  )
  const path = existsSync('docs/aceptacion.md') ? 'runs/repeticion.md' : 'docs/aceptacion.md'
  write(path, report.join('\n') + '\n')
  console.log(report.join('\n'))
  process.exitCode = result.code
}
main().catch((e) => {
  console.error('Evaluación inválida', e.message)
  process.exitCode = 2
})
