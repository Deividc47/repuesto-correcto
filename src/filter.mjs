const none = (state, reason) => ({ state, reason, items: [] })
const ask = (reason) => none('aclarar', reason)
export const miss = (reason) => none('sin_coincidencias', reason)
export function filter(rows, query) {
  let s = query.toLowerCase().replace(/[µμ]/g, 'u').trim()
  let clash = false
  function take(re) {
    let value
    s = s.replace(re, (_, part) => {
      if (value) clash = true
      value = part.replace(/\s/g, '')
      return ' # '
    })
    return value
  }
  if (/[#−±≈<>≤≥~]|\brc-\d{4}[-/_.]\w|\w[-/_.]rc-\d{4}\b/i.test(s))
    return ask('Confirma el código y las medidas exactas')
  if (/[.,]\d|\d[.,]\d|[-/]\s*\d|\d\s*[-/]/.test(s.replace(/\brc-\d{4}\b/g, ' ')))
    return ask('Revisa el formato numérico')
  const sku = take(/\b(rc-\d{4})\b/g)?.toUpperCase()
  const v = take(/\b([1-9]\d*)\s*v\b/g)
  if (v) s = s.replace(/uf\s+a\s+(?=#)/g, 'uf ')
  const tagged = take(/\b([1-9]\d*(?:\s*\+\s*[1-9]\d*)?)\s*uf\b/g)
  // Short form must end at a boundary or meet the already parsed voltage.
  // An arbitrary word or symbol after a bare value may be a different unit.
  const bare = take(/\bcapacitor\s+de\s+([1-9]\d*(?:\s*\+\s*[1-9]\d*)?)\b(?=\s*(?:$|#|[,.!?]\s*(?:#|$)))/g)
  const uf = tagged || bare
  const kind = take(/\b(simple|doble)\b/g)
  if (
    /[ωΩ%°]|\b(?:[pnumkg]?(?:f|w|ah|h|hz|va|v|ohms?)|[pnumkg]a|faradios?|voltios?|microfaradios?|vac|vdc|[mc]m|rpm|btu)\b/i.test(
      s,
    )
  )
    return ask('Escribe la capacidad en µF y el voltaje en V')
  if (clash || (tagged && bare) || /[\d+]|(?:\b(?:rc|uf|mf|nf|v|kv|hz|w|a\/c)\b)/.test(s))
    return ask('Precisa una sola referencia, capacidad en µF y voltaje en V')
  if (!sku && !uf) return ask('¿Qué capacidad en µF indica la etiqueta?')
  if (!sku && !v) return ask('¿Qué voltaje en V indica la etiqueta?')
  if (/\b(?:sin|no|excepto|menos)\b/.test(s))
    return miss('La búsqueda no admite exclusiones. Indica las características que necesitas.')
  if (sku) s = s.replace(/\b(?:c[oó]digo|sku|referencia|ref)\b/g, ' ')
  const items = rows.filter(
    (r) =>
      (!sku || sku === r.sku) &&
      (!uf || uf === r.uf) &&
      (!v || v === r.v) &&
      (!kind || (kind === 'doble') === r.uf.includes('+')),
  )
  if (!items.length) return miss(sku ? 'Referencia ausente o incompatible con los datos' : 'Sin esas medidas')
  const text = clean(s)
  if (sku && !text) return { state: 'candidatos', reason: 'Código exacto. Verifica la descripción', items }
  if (text) return { state: 'ordenar', text, items }
  if (items.length > 3) return ask('¿Qué forma, color o detalle distingue la pieza?')
  return { state: 'candidatos', reason: 'Coincidencia de medidas', items }
}
export function clean(s) {
  return s
    .toLowerCase()
    .replace(/[µμ]/g, 'u')
    .replace(/\brc-\d{4}\b|\b\d+(?:\s*\+\s*\d+)?\s*(?:uf|v)\b/g, ' ')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z ]/g, ' ')
    .split(/\s+/)
    .filter(
      (w) =>
        w &&
        !/^(capacitor|simple|doble|necesito|quiero|dame|el|la|de|del|un|una|para|con|en|que|se|al|por|y)$/.test(
          w,
        ),
    )
    .join(' ')
}
