const bad = (msg) => {
  throw Error(msg)
}
export const reserved = ['prototype', 'constructor', '__proto__']
export const safe = (k) =>
  typeof k === 'string' &&
  k.trim() === k &&
  k.length > 0 &&
  k.length <= 100 &&
  !reserved.includes(k) &&
  !/[{}\u0000-\u001f]/.test(k)
export const checkNames = (names) => {
  if (!names.length || names.length > 100 || names.some((k) => !safe(k)) || new Set(names).size !== names.length)
    bad('Usa de 1 a 100 columnas con nombres únicos y válidos.')
}
export function fromCells(lines) {
  const [first, ...data] = lines
  if (!Array.isArray(first) || !data.length) bad('Incluye una cabecera y al menos una fila.')
  const headers = Array.from(first, (k) => String(k ?? '').trim())
  checkNames(headers)
  return data.map((columns, i) => {
    if (columns.length !== headers.length) bad('Revisa la cantidad de columnas en la fila ' + (i + 2) + '.')
    return Object.fromEntries(headers.map((k, j) => [k, columns[j] ?? '']))
  })
}
export function csv(s) {
  const rows = []
  let line = [],
    field = '',
    quoted = false,
    closed = false
  for (let i = 0; i <= s.length; i++) {
    const c = s[i] ?? '\n'
    if (quoted) {
      if (c === '"') {
        if (s[i + 1] === '"') {
          field += '"'
          i++
        } else {
          quoted = false
          closed = true
        }
      } else field += c
    } else if (c === ',' || c === '\r' || c === '\n') {
      if (c === ',' || line.length || field || closed) line.push(field)
      if (c !== ',' && line.length) {
        rows.push(line)
        line = []
        if (rows.length > 5001) bad('Máximo 5.000 filas de datos.')
      }
      if (line.length > 100) bad('Máximo 100 columnas.')
      if (c === '\r' && s[i + 1] === '\n') i++
      closed = false
      field = ''
    } else if (c === '"' && !field && !closed) quoted = true
    else if (closed || c === '"') bad('Revisa las comillas del CSV en el registro ' + (rows.length + 1) + '.')
    else field += c
  }
  if (quoted) bad('Faltan comillas de cierre en el CSV.')
  return fromCells(rows)
}
