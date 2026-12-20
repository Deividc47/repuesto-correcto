import { writeFileSync as write } from 'node:fs'
const groups = [
  '35 440',
  '35+5 440',
  '35 370',
  '35+5 370',
  '40 440',
  '40+5 440',
  '45 370',
  '45+5 370',
  '50 440',
  '50+5 440',
].map((s) => s.split(' '))
const variants = [
  ['cuerpo ovalado', 'ovalado', 'forma de huevo', 'carcasa oval', 'el de silueta elíptica'],
  ['cilindro azul', 'azul', 'cilíndrico azul', 'el color del cielo', 'envase azul'],
  ['caja cuadrada', 'cuadrada', 'forma de cuadrado', 'cuatro lados iguales', 'caja cuadrada'],
  ['cubierta roja', 'roja', 'el rojo', 'color tomate', 'con tapa roja'],
  ['base magnética', 'magnética', 'con imán', 'se pega al metal', 'base de imán'],
  ['conector lateral', 'lateral', 'enchufe al lado', 'conexión de costado', 'conector lateral'],
  [
    'envoltura transparente',
    'transparente',
    'se ve por dentro',
    'cubierta cristalina',
    'plástico transparente',
  ],
  ['soporte de pared', 'pared', 'montaje mural', 'para colgar en el muro', 'soporte de pared'],
  ['terminal superior', 'superior', 'borne arriba', 'contacto en la parte alta', 'terminal de arriba'],
  ['asa de transporte', 'asa', 'con agarradera', 'para llevar a mano', 'asa para mover'],
]
const rows = variants.flatMap(([d], i) =>
  groups.map(([uf, v], j) => ({
    sku: 'RC-' + String(10 * i + j + 1).padStart(4, '0'),
    desc: 'Capacitor ' + (uf.includes('+') ? 'doble ' : 'simple ') + d,
    uf,
    v,
  })),
)
write(
  'data/demo.csv',
  ['sku,descripcion,capacidad_uf,voltaje_v', ...rows.map((r) => [r.sku, r.desc, r.uf, r.v].join(','))].join(
    '\n',
  ) + '\n',
  { flag: 'wx' },
)
const questions = [],
  key = {}
function add(text, expected) {
  const id = 'Q' + String(questions.length + 1).padStart(2, '0')
  questions.push({ id, text })
  key[id] = expected
}
for (let j = 0; j < 10; j++)
  for (let k = 0; k < 4; k++) {
    const i = (j + 3 * k) % 10,
      { sku, uf, v } = rows[i * 10 + j]
    if (k === 0 && j % 3 === 0) add(sku.toLowerCase(), { sku, target: sku })
    else
      add('Necesito ' + variants[i][k + 1] + ' ' + uf.replace('+', ' + ') + ' uF ' + v + ' V', {
        uf,
        v,
        target: sku,
      })
  }
for (let j = 0; j < 5; j++) {
  const { sku, uf } = rows[j]
  add(sku + ' 220 V', { sku, v: '220', target: null, reason: 'voltaje distinto del código' })
  add(uf + ' µF ' + (220 + j) + ' V ovalado ' + (uf.includes('+') ? 'doble' : 'simple'), {
    uf,
    v: String(220 + j),
    target: null,
    reason: 'par de medidas ausente',
  })
}
write('eval/questions.json', JSON.stringify(questions, null, 2) + '\n', { flag: 'wx' })
write('eval/key.json', JSON.stringify(key, null, 2) + '\n', { flag: 'wx' })
