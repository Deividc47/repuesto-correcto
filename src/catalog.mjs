import { csv } from './read-csv.mjs'
export function catalog(text) {
  const rows = csv(text.replace(/^\uFEFF/, ''))
  if (
    Object.keys(rows[0]).length !== 4 ||
    Object.keys(rows[0]).join() !== 'sku,descripcion,capacidad_uf,voltaje_v' ||
    rows.length > 100
  )
    throw Error('Revisa la cabecera y el máximo de 100 filas')
  const seen = new Set()
  return rows.map((r, i) => {
    const sku = r.sku.trim().toUpperCase(),
      desc = r.descripcion.trim()
    const uf = r.capacidad_uf.trim().replace(/\s*\+\s*/g, '+'),
      v = r.voltaje_v.trim()
    if (
      !/^RC-\d{4}$/.test(sku) ||
      seen.has(sku) ||
      !desc ||
      desc.length > 180 ||
      !/^[1-9]\d*(\+[1-9]\d*)?$/.test(uf) ||
      !/^[1-9]\d*$/.test(v)
    )
      throw Error('Revisa código único, descripción y medidas en el registro ' + (i + 2))
    seen.add(sku)
    return { sku, desc, uf, v, row: i + 2 }
  })
}
