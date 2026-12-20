import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { catalog } from '../src/catalog.mjs'
import { search } from '../src/search.mjs'

const rows = catalog(readFileSync(new URL('../data/demo.csv', import.meta.url), 'utf8'))

async function checkTerms(examples) {
  for (const [sku, terms] of Object.entries(examples)) {
    for (const term of terms) {
      const result = await search(rows, '35 µF 440 V ' + term, 'sinonimos')
      assert.equal(result.items[0]?.sku, sku, term)
    }
  }
}

test('distingue formas y colores incluso en femenino y diminutivo', async () => {
  await checkTerms({
    'RC-0001': ['la ovalada', 'en forma de huevo', 'como un óvalo', 'elíptico'],
    'RC-0011': ['tipo tubo', 'la cilíndrica', 'azulito', 'azulada'],
    'RC-0021': ['el cuadrado', 'cajita cuadradita', 'en forma de cubo'],
    'RC-0031': ['la rojita', 'el colorado', 'tapa colorada'],
  })
})

test('identifica el montaje, la envoltura y cómo se agarra la pieza', async () => {
  await checkTerms({
    'RC-0041': ['con imán', 'el imantado', 'la magnética', 'la imantada'],
    'RC-0061': ['forro transparente', 'se le ve por dentro', 'deja ver el interior', 'cristalino'],
    'RC-0071': ['para el muro', 'con ménsula', 'para montaje mural'],
    'RC-0091': ['con una manija', 'con agarradero', 'la que trae mango', 'asita para llevar'],
  })
})

test('la posición distingue conexiones aunque el vendedor use otro nombre', async () => {
  await checkTerms({
    'RC-0051': ['los pines al lado', 'con enchufe de lao', 'conectores laterales', 'bornes al costado'],
    'RC-0081': ['las patitas de arriba', 'terminales superiores', 'bornes', 'conector en la parte de arriba'],
  })
})

test('el detalle concreto distingue la pieza aunque la llamen cuerpo o caja', async () => {
  await checkTerms({
    'RC-0011': ['cuerpo azulito'],
    'RC-0031': ['cajita colorá', 'cuerpo rojizo'],
    'RC-0041': ['la que se pega al metal', 'se pega en la nevera'],
    'RC-0061': ['caja que se ve lo de adentro'],
    'RC-0091': ['con agarre', 'la de la manilla', 'con la agarradera para cargarla'],
  })
})

test('evita inferir descriptores a partir de términos ambiguos o eléctricos', async () => {
  for (const term of ['de metal', 'se pega', 'plástico', 'adentro', 'para cargar', 'de arranque', 'cable']) {
    const result = await search(rows, '35 µF 440 V ' + term, 'sinonimos')
    assert.equal(result.state, 'sin_coincidencias', term)
  }
})

test('una descripción negada no aporta evidencia a favor del rasgo', async () => {
  for (const term of ['no se pega al metal', 'no se ve por dentro', 'no tiene imán', 'sin agarradera']) {
    const result = await search(rows, '35 µF 440 V ' + term, 'sinonimos')
    assert.equal(result.state, 'sin_coincidencias', term)
  }
})

test('solo la comparación léxica usa sinónimos y se mantienen las medidas', async () => {
  const q = '35 + 5 µF 440 V imantado'
  assert.equal((await search(rows, q, 'palabras')).state, 'sin_coincidencias')
  const inputs = []
  const result = await search(rows, q, 'hibrido', async (text) => {
    inputs.push(text)
    return [1, 0]
  })
  assert.equal(result.items[0]?.sku, 'RC-0042')
  assert.equal(inputs[0], 'query: imantado')
  assert.ok(inputs.includes('passage: base magnetica'))
})

test('se conserva la búsqueda literal de los sustantivos del catálogo', async () => {
  await checkTerms({ 'RC-0021': ['caja'], 'RC-0001': ['cuerpo'] })
})
