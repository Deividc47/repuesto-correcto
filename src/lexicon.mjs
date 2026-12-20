// Formas ya limpias por clean(). Las claves son los términos visibles en el catálogo.
const variants = {
  ovalado: 'oval ovalada ovaladito ovaladita ovalo huevo ovoide eliptico eliptica',
  cilindro: 'cilindrico cilindrica tubito tubo tubular',
  azul: 'azulado azulada azulito azulita',
  cuadrada: 'cuadrado cuadradito cuadradita cubo cubica cubico',
  caja: 'cajita',
  roja: 'rojo rojito rojita rojizo rojiza colorado colorada colora colorao',
  magnetica: 'magnetico iman imanes imantado imantada magnetizado magnetizada',
  transparente: 'cristalino cristalina trasparente',
  soporte: 'mensula escuadra',
  asa: 'agarradera agarradero agarre asita manija manilla manigueta mango empunadura',
  terminal: 'borne bornes terminales',
  conector: 'conectores enchufe enchufes',
  superior: 'superiores arriba arribita encima',
  pared: 'mural muro',
  lateral: 'laterales costado costao lado lao ladito',
}

const aliases = new Map()
for (const [term, forms] of Object.entries(variants)) {
  for (const form of forms.split(' ')) aliases.set(form, term)
}

export function normalizeTerms(text) {
  const terms = text
    .replace(/\b(?:ve|ven|ver) (?:lo )?(?:dentro|adentro|interior)\b/g, 'transparente')
    .replace(/\b(?:pega|adhiere) (?:a )?(?:metal|hierro|nevera)\b/g, 'magnetica')
    .replace(/\b(?:sin|no(?: tiene| trae| es)?) [a-z]+\b/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((word) => aliases.get(word) ?? word)

  // «Cuerpo azul» y «caja roja» describen el color, no la forma.
  const detail = terms.some((term) => term !== 'caja' && Object.hasOwn(variants, term))
  return terms.filter((term) => {
    if (detail && term === 'cuerpo') return terms.includes('ovalado')
    if (detail && term === 'caja') return terms.includes('cuadrada')
    // En «conector de arriba» o «borne lateral» prima la posición indicada.
    if (term === 'conector' && terms.includes('superior')) return false
    if (term === 'terminal' && terms.includes('lateral')) return false
    return true
  })
}
