import rows from './catalog.mjs'
import { search } from './src/search.mjs'

const terms = {
  single: 'simple', dual: 'doble', double: 'doble', code: 'codigo', reference: 'referencia',
  blue: 'azul', cylinder: 'cilindro', cylindrical: 'cilindro', red: 'roja', cover: 'cubierta',
  square: 'cuadrada', box: 'caja', magnetic: 'magnetica', magnet: 'iman', clear: 'transparente',
  casing: 'envoltura', body: 'cuerpo', bracket: 'soporte', mount: 'soporte', wall: 'pared',
  top: 'superior', upper: 'superior', side: 'lateral', connector: 'conector', handle: 'asa',
  not: 'no', without: 'sin', avoid: 'excepto', exclude: 'excepto', except: 'excepto', excluding: 'excepto', non: 'no',
}
export function lookup(query) {
  const q = query.toLowerCase().replace(/\banything\s+but\b/g, 'excepto').replace(/\b[a-z]+n['’]t\b/g, 'no')
    .replace(/\b[a-z]+\b/g, (w) => Object.hasOwn(terms, w) ? terms[w] : w)
  return search(rows, q, 'sinonimos')
}

const reasons = {
  'Confirma el código y las medidas exactas': 'Confirm the exact part number and ratings.',
  'Revisa el formato numérico': 'Use whole numbers and one rating per field.',
  'Escribe la capacidad en µF y el voltaje en V': 'Use µF for capacitance and V for voltage.',
  'Precisa una sola referencia, capacidad en µF y voltaje en V': 'Use one part number, one capacitance in µF and one voltage in V.',
  '¿Qué capacidad en µF indica la etiqueta?': 'What capacitance in µF is on the label?',
  '¿Qué voltaje en V indica la etiqueta?': 'What voltage in V is on the label?',
  'La búsqueda no admite exclusiones. Indica las características que necesitas.': 'Describe the features you need without exclusions.',
  'Referencia ausente o incompatible con los datos': 'The part number is missing from the catalog or conflicts with the ratings.',
  'Sin esas medidas': 'No part matches those ratings. Check both values and the order of dual ratings.',
  '¿Qué forma, color o detalle distingue la pieza?': 'What shape, color or feature distinguishes the part?',
  'Sin evidencia suficiente en la descripción': 'No description matched. Try the shape, color or connector position.',
}
const features = {
  'cuerpo ovalado': 'oval body', 'cilindro azul': 'blue cylinder', 'caja cuadrada': 'square housing',
  'cubierta roja': 'red cover', 'base magnética': 'magnetic base', 'conector lateral': 'side connector',
  'envoltura transparente': 'clear casing', 'soporte de pared': 'wall bracket',
  'terminal superior': 'top terminal', 'asa de transporte': 'carrying handle',
}

export async function mount(root, { t, lang, esc, save }) {
  const examples = [
    [t('Simple', 'Single'), t('35 µF 440 V ovalado', '35 µF 440 V oval')],
    [t('Doble', 'Dual'), t('35+5 µF 440 V ovalado', '35+5 µF 440 V oval')],
    [t('Con imán', 'Magnetic'), t('40 µF 440 V con imán', '40 µF 440 V magnetic')],
    [t('Sin voltaje', 'Missing voltage'), t('capacitor de 35', '35 µF capacitor')],
    [t('Datos en conflicto', 'Conflicting ratings'), 'RC-0001 370 V'],
  ]
  root.innerHTML = `<div class="grid">
    <form class="panel stack">
      <div class="row"><h2>${t('Buscar en el catálogo', 'Catalog search')}</h2>
        <a href="./demo.csv" download>${t('Descargar CSV', 'Download CSV')} ↓</a></div>
      <label>${t('Código o descripción de la pieza', 'Part number or description')}
        <input name="q" type="search" maxlength="250" value="${esc(examples[0][1])}" aria-describedby="tip">
      </label>
      <p id="tip">${t('Escribe el código RC o indica capacidad, voltaje y un rasgo visible. Conserva el orden de las dos cifras si es doble.', 'Enter an RC code or give capacitance, voltage and a visible feature. Keep dual values in the order printed on the label.')}</p>
      <button class="primary" data-test="run">${t('Buscar repuesto', 'Find part')}</button>
      <div class="chips">${examples.map(([label], i) => `<button type="button" data-example="${i}">${label}</button>`).join('')}</div>
      <small>${rows.length} ${t('referencias ficticias · Búsqueda local por medidas y sinónimos.', 'fictional parts · Local search by rating and synonym.')}</small>
    </form>
    <section class="panel stack" data-test="result" aria-live="polite"></section>
  </div>`
  const form = root.querySelector('form')
  const result = root.querySelector('[data-test=result]')
  const input = form.elements.q
  form.oninput = () => {
    result.textContent = t('Vuelve a buscar para comprobar los nuevos datos.', 'Search again to check the new specifications.')
  }
  for (const button of form.querySelectorAll('[data-example]')) {
    button.onclick = () => {
      input.value = examples[button.dataset.example][1]
      form.requestSubmit()
    }
  }
  form.onsubmit = async (event) => {
    event.preventDefault()
    const { state, reason, items } = await lookup(input.value)
    if (!items.length) {
      result.innerHTML = `<h2>${state === 'aclarar' ? t('Falta información', 'More details needed') : t('Sin coincidencias', 'No matches')}</h2>
        <div class="warning">${esc(t(reason, reasons[reason]))}</div>`
      return
    }
    result.innerHTML = `<div class="row"><h2>${t('Referencias para revisar', 'Parts to review')}</h2>
      <span class="badge">${t('Catálogo de prueba', 'Sample catalog')}</span></div>
      ${items.map((r) => {
        const feature = features[r.desc.replace(/^Capacitor (simple|doble) /, '')]
        const type = r.uf.includes('+') ? 'Dual' : 'Single'
        return `<article class="stack">
          <div class="row"><h3 class="metric">${r.sku}</h3>
            <small>demo.csv · ${t('registro', 'row')} ${r.row}</small></div>
          <div class="row success"><strong>${r.uf} µF</strong><strong>${r.v} V</strong>
            <strong>${r.uf.includes('+') ? t('Doble', 'Dual') : t('Simple', 'Single')}</strong></div>
          <div>${lang === 'en' && feature ? `<strong>${type} capacitor · ${feature}</strong>` : ''}
            <p lang="es">${esc(r.desc)}</p></div>
          <div class="actions"><button class="secondary" data-test="save" aria-label="${t('Añadir al caso', 'Add to case')} · ${r.sku}">${t('Añadir al caso', 'Add to case')}</button></div>
        </article>`
      }).join('')}
      <small>${t('Comprueba la placa del equipo y la ficha técnica antes de recomendar la pieza.', 'Check the equipment label and datasheet before recommending a part.')}</small>`
    result.querySelectorAll('[data-test=save]').forEach((button, i) => {
      const r = items[i]
      button.onclick = () => save(`${r.sku} · ${r.desc} · ${r.uf} µF · ${r.v} V · demo.csv ${t('registro', 'row')} ${r.row}`)
    })
  }
  form.requestSubmit()
}
