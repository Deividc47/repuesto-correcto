const $ = (s) => document.querySelector(s)
const form = $('#search'),
  file = $('#file'),
  method = $('#method'),
  q = $('#q')
const message = $('#message'),
  list = $('ol')
const details = {
  hibrido: 'Combina sinónimos y similitud semántica después de filtrar las medidas.',
  sinonimos: 'Reconoce términos equivalentes mediante un diccionario local.',
  palabras: 'Compara las palabras de la descripción sin expandir sinónimos.',
}
function node(tag, value, cls) {
  const el = document.createElement(tag)
  if (cls) el.className = cls
  if (value) el.textContent = value
  return el
}
let current,
  generation = 0
function clear() {
  generation++
  current?.abort()
  list.replaceChildren()
  message.replaceChildren()
  message.className = ''
  message.dataset.state = ''
  $('#explain').textContent = details[method.value]
  const custom = file.files[0]
  $('#filename').textContent = custom?.name ?? 'demo.csv'
  $('#summary').textContent = custom ? 'Archivo local · hasta 100 filas' : '100 referencias ficticias'
  $('#example').hidden = !!custom
  $('#restore').hidden = !custom
  $('#presets').hidden = !!custom
}
function notice(state, title, body) {
  message.className = 'notice'
  message.dataset.state = state
  message.replaceChildren(node('strong', title), node('span', body))
}
function show(result) {
  const label = method.selectedOptions[0].textContent
  if (result.state !== 'candidatos') {
    notice(
      result.state,
      result.state === 'aclarar' ? 'Falta información' : 'Sin coincidencias',
      result.reason,
    )
    return
  }
  const count = result.items.length
  message.dataset.state = result.state
  message.className = 'title'
  message.replaceChildren(
    node('span', count === 1 ? '1 candidato' : count + ' candidatos'),
    node('small', label),
  )
  for (const [i, r] of result.items.entries()) {
    const li = node('li')
    const meta = node('div', '', 'meta')
    meta.append(node('strong', r.sku), node('span', 'Opción ' + (i + 1)))
    const measures = node('div', '', 'measures')
    measures.append(node('span', r.uf + ' µF'), node('span', r.v + ' V'), node('span', 'registro ' + r.row))
    const why = node('div', '', 'detail')
    why.append(node('b', result.reason))
    if (r.why) why.append(document.createTextNode(' · ' + r.why))
    li.append(meta, node('div', r.desc, 'desc'), measures, why)
    list.append(li)
  }
}
form.oninput = clear
file.onchange = clear
$('#restore').onclick = () => {
  file.value = ''
  clear()
}
$('#presets').onclick = (e) => {
  const query = e.target.dataset.query
  if (query) {
    q.value = query
    form.requestSubmit()
  }
}
form.onsubmit = async (event) => {
  event.preventDefault()
  clear()
  const id = generation
  current = new AbortController()
  const { signal } = current
  notice('loading', 'Buscando en el catálogo…', 'La primera consulta con E5 puede tardar unos segundos.')
  try {
    const csvFile = file.files[0]
    if (csvFile && csvFile.size > 65536) throw Error('El CSV supera 64 KiB.')
    let csv
    if (csvFile) {
      const data = await csvFile.arrayBuffer()
      try {
        csv = new TextDecoder('utf-8', { fatal: true }).decode(data)
      } catch {
        throw Error('Guarda el archivo CSV en UTF-8.')
      }
    } else csv = await (await fetch('/demo.csv', { signal })).text()
    if (id !== generation) return
    const response = await fetch('/api/search', {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csv, q: q.value, method: method.value }),
    })
    const result = await response.json()
    if (id !== generation) return
    if (!response.ok) throw Error(result.error || 'Revisa el catálogo.')
    show(result)
  } catch (e) {
    if (id === generation) notice('error', 'No se pudo buscar', e.message)
  }
}
clear()
