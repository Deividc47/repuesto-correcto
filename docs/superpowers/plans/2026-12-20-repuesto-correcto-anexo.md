# Repuesto Correcto · Anexo técnico

[Volver al plan](2026-12-20-repuesto-correcto.md) · [Diseño aprobado](../specs/2026-12-20-repuesto-correcto-design.md)

Código de referencia para la ejecución futura. Guardar cada bloque en la ruta indicada al llegar a su tarea. Las pruebas rápidas emplean datos de desarrollo y dobles. La aceptación exige E5 real.

## Tarea 1

**Importar un catálogo sin perder un solo atributo**

Primero `tests/catalog.test.mjs`

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import { catalog } from '../src/catalog.mjs'
const head = 'sku,descripcion,capacidad_uf,voltaje_v\r\n'
const row = 'rc-0001,"Capacitor, ovalado",35 + 5,440'
test('importación íntegra', () => {
  assert.deepEqual(catalog('\ufeff'+head+row), [
    {sku:'RC-0001',desc:'Capacitor, ovalado',uf:'35+5',v:'440',row:2}
  ])
  for (const s of [head, head+row+'\n'+row.toUpperCase(), head+row+',x',
    head+row.replace('35 + 5','35.5'), head.replace('sku','id')+row,
    head+Array(101).fill(row).join('\n')]) assert.throws(()=>catalog(s))
})
```

Después de confirmar el fallo con `node --test tests/catalog.test.mjs`, aplicar los bloques siguientes.

**Procedencia.** Ejecutar desde la raíz del piloto en el espacio de trabajo original. Si el repositorio cambió de ubicación, indicar su ruta en el argumento de `git -C`.

```sh
git -C ../universal-api-tester show 693d3458e3242b836b30e7e8ba5afc38106834c2:src/read-csv.mjs > src/read-csv.mjs
echo "e2b526e2352835836a3f7d1cdaf069a9aedda757b8ddf46ff09e6ce1dae38370  src/read-csv.mjs" | shasum -a 256 -c -
```

`docs/origen.md`

```md
# Procedencia

Orbit API, universal-api-tester@693d3458, aporta src/read-csv.mjs sin cambios.
Alcance Voz@f3ede9d4 inspira la preparación explícita del modelo y la revisión de dudas.
Orbit Eval@fbc97ebe aporta el patrón de evaluación por ID y estados de salida.
Pliego al Día@474d1111 inspira el servidor local y las pruebas de interfaz.
Los ejemplos son sintéticos. Revisar derechos y atribuciones antes de publicar.
```

`.gitignore`

```text
node_modules/
.models/
runs/
.env*
.DS_Store
```

`package.json`

```json
{
  "name": "repuesto-correcto",
  "private": true,
  "type": "module",
  "engines": {"node": ">=22.14.0"},
  "scripts": {
    "test": "node --test tests/*.test.mjs",
    "model": "node scripts/model.mjs",
    "start": "node server.mjs",
    "test:ui": "node tests/browser.mjs",
    "check": "node scripts/check.mjs"
  },
  "dependencies": {"@huggingface/transformers": "4.3.2"},
  "devDependencies": {"playwright": "1.58.2"}
}
```

`src/catalog.mjs`

```js
import { csv } from './read-csv.mjs'
export function catalog(text) {
  const rows = csv(text.replace(/^\uFEFF/,''))
  if (Object.keys(rows[0]).join() !== 'sku,descripcion,capacidad_uf,voltaje_v' ||
      rows.length > 100) throw Error('Revisa la cabecera y el máximo de 100 filas')
  const seen = new Set()
  return rows.map((r,i) => {
    const sku = r.sku.trim().toUpperCase(), desc = r.descripcion.trim()
    const uf = r.capacidad_uf.trim().replace(/\s*\+\s*/g,'+'), v = r.voltaje_v.trim()
    if (!/^RC-\d{4}$/.test(sku) || seen.has(sku) || !desc || desc.length > 180 ||
        !/^[1-9]\d*(\+[1-9]\d*)?$/.test(uf) || !/^[1-9]\d*$/.test(v))
      throw Error('Revisa código único, descripción y medidas en el registro '+(i+2))
    seen.add(sku)
    return {sku,desc,uf,v,row:i+2}
  })
}
```

## Tarea 2

**Congelar los 100 artículos y las 50 consultas**

Primero `tests/data.test.mjs`

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { catalog } from '../src/catalog.mjs'
test('reserva independiente', () => {
  const rows = catalog(readFileSync('data/demo.csv','utf8'))
  const q = JSON.parse(readFileSync('eval/questions.json'))
  const key = JSON.parse(readFileSync('eval/key.json'))
  assert.equal(rows.length,100)
  assert.equal(q.length,50)
  assert.equal(new Set(q.map(x=>x.text)).size,50)
  assert.equal(new Set(q.map(x=>x.id)).size,50)
  assert.equal(Object.keys(key).length,50)
  assert.equal(Object.values(key).filter(x=>x.target).length,40)
  for (const {id} of q) {
    const k = key[id]
    const eligible = rows.filter(r=>['sku','uf','v'].every(p=>!k[p] || r[p]===k[p]))
    if (k.target) {
      assert.ok(eligible.some(r=>r.sku===k.target))
      if (!k.sku) assert.ok(eligible.length>3)
    } else {
      assert.equal(eligible.length,0)
      assert.ok(k.reason)
    }
  }
})
```

Después de confirmar el fallo con `node --test tests/data.test.mjs`, aplicar los bloques siguientes.

`scripts/fixtures.mjs`. Ordenar por descripción y luego por medidas para que el ejemplo conserve sus códigos. Las frases de la reserva sirven solo al generador. No importarlas en el buscador.

```js
import { writeFileSync as write } from 'node:fs'
const groups = ['35 440','35+5 440','35 370','35+5 370','40 440',
  '40+5 440','45 370','45+5 370','50 440','50+5 440'].map(s=>s.split(' '))
const variants = [
  ['cuerpo ovalado','ovalado','forma de huevo','carcasa oval','el de silueta elíptica'],
  ['cilindro azul','azul','cilíndrico azul','el color del cielo','envase azul'],
  ['caja cuadrada','cuadrada','forma de cuadrado','cuatro lados iguales','caja cuadrada'],
  ['cubierta roja','roja','el rojo','color tomate','con tapa roja'],
  ['base magnética','magnética','con imán','se pega al metal','base de imán'],
  ['conector lateral','lateral','enchufe al lado','conexión de costado','conector lateral'],
  ['envoltura transparente','transparente','se ve por dentro','cubierta cristalina','plástico transparente'],
  ['soporte de pared','pared','montaje mural','para colgar en el muro','soporte de pared'],
  ['terminal superior','superior','borne arriba','contacto en la parte alta','terminal de arriba'],
  ['asa de transporte','asa','con agarradera','para llevar a mano','asa para mover']
]
const rows = variants.flatMap(([d],i)=>groups.map(([uf,v],j)=>({
  sku:'RC-'+String(10*i+j+1).padStart(4,'0'),
  desc:'Capacitor '+(uf.includes('+')?'doble ':'simple ')+d, uf,v
})))
write('data/demo.csv',['sku,descripcion,capacidad_uf,voltaje_v',
  ...rows.map(r=>[r.sku,r.desc,r.uf,r.v].join(','))].join('\n')+'\n',{flag:'wx'})
const questions = [], key = {}
function add(text,expected) {
  const id = 'Q'+String(questions.length+1).padStart(2,'0')
  questions.push({id,text})
  key[id]=expected
}
for (let j=0;j<10;j++) for (let k=0;k<4;k++) {
  const i=(j+3*k)%10, {sku,uf,v}=rows[i*10+j]
  if (k===0 && j%3===0) add(sku.toLowerCase(),{sku,target:sku})
  else add('Necesito '+variants[i][k+1]+' '+uf.replace('+',' + ')+' uF '+v+' V',
    {uf,v,target:sku})
}
for (let j=0;j<5;j++) {
  const {sku,uf}=rows[j]
  add(sku+' 220 V',{sku,v:'220',target:null,reason:'voltaje distinto del código'})
  add(uf+' µF '+(220+j)+' V ovalado '+(uf.includes('+')?'doble':'simple'),
    {uf,v:String(220+j),target:null,reason:'par de medidas ausente'})
}
write('eval/questions.json',JSON.stringify(questions,null,2)+'\n',{flag:'wx'})
write('eval/key.json',JSON.stringify(key,null,2)+'\n',{flag:'wx'})
```

**Sellado inicial** tras revisar la clave y las frases. Mantener el manifiesto versionado.

```sh
shasum -a 256 data/demo.csv eval/questions.json eval/key.json > eval/manifest.sha256
```

## Tarea 3

**Resolver dudas y contradicciones antes de buscar**

Primero `tests/filter.test.mjs`

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import { filter } from '../src/filter.mjs'
import { catalog } from '../src/catalog.mjs'
const rows = catalog('sku,descripcion,capacidad_uf,voltaje_v\nRC-0001,ovalado,35,440\nRC-0002,ovalado,35+5,440\nRC-0003,ovalado,35,370')
test('sin inferir equivalencias', () => {
  const run = q=>filter(rows,q)
  assert.equal(run('rc-0001').items[0].sku,'RC-0001')
  assert.equal(run('capacitor de 35 440 V').items[0].sku,'RC-0001')
  for (const unit of ['μF','µF','uF',''])
    assert.deepEqual(run('capacitor de 35 + 5 '+unit+' 440 V').items.map(r=>r.sku),['RC-0002'])
  for (const s of ['capacitor de 35','35 µF 370 V o 440 V','35 mF 440 V',
    '35.5 uF 440 V','35 uF 370/440 V','35 uF 440 V 60 Hz','RC-001','RC-0001 35+ 440 V']) {
    assert.equal(run(s).state,'aclarar',s)
    assert.deepEqual(run(s).items,[])
  }
  for (const s of ['RC-0001 370 V','RC-9999','5+35 uF 440 V','40 uF 440 V',
    'capacitor doble 35 uF 440 V']) assert.equal(run(s).state,'sin_coincidencias',s)
  assert.equal(filter(Array(4).fill(rows[0]),'35 uf 440 V').state,'aclarar')
})
```

Después de confirmar el fallo con `node --test tests/filter.test.mjs`, aplicar los bloques siguientes.

`src/filter.mjs`. El estado interno `ordenar` solo alimenta el clasificador. Las fichas proceden de filas completas.

```js
const none = (state,reason)=>({state,reason,items:[]})
const ask = reason=>none('aclarar',reason)
export const miss = reason=>none('sin_coincidencias',reason)
export function filter(rows,query) {
  let s = query.toLowerCase().replace(/[µμ]/g,'u').trim()
  let clash = false
  function take(re) {
    let value
    s = s.replace(re,(_,part)=>{
      if (value) clash=true
      value=part.replace(/\s/g,'')
      return ' '
    })
    return value
  }
  if (/[.,]\d|\d[.,]\d|[-/]\s*\d|\d\s*[-/]/.test(s.replace(/\brc-\d{4}\b/g,' ')))
    return ask('Revisa el formato numérico')
  const sku = take(/\b(rc-\d{4})\b/g)?.toUpperCase()
  const v = take(/\b([1-9]\d*)\s*v\b/g)
  const tagged = take(/\b([1-9]\d*(?:\s*\+\s*[1-9]\d*)?)\s*uf\b/g)
  const bare = take(/\bcapacitor\s+de\s+([1-9]\d*(?:\s*\+\s*[1-9]\d*)?)\b/g)
  const uf = tagged || bare
  const kind = take(/\b(simple|doble)\b/g)
  if (clash || (tagged && bare) || /[\d+]|(?:\b(?:rc|uf|mf|nf|v|kv|hz|w|a\/c)\b)/.test(s))
    return ask('Precisa una sola referencia, capacidad en µF y voltaje en V')
  if (!sku && !uf) return ask('¿Qué capacidad en µF indica la etiqueta?')
  if (!sku && !v) return ask('¿Qué voltaje en V indica la etiqueta?')
  const items = rows.filter(r=>(!sku || sku===r.sku) && (!uf || uf===r.uf) &&
    (!v || v===r.v) && (!kind || (kind==='doble')===r.uf.includes('+')))
  if (!items.length) return miss(sku?'Referencia ausente o incompatible con los datos':'Sin esas medidas')
  const text = clean(s)
  if (sku) return {state:'candidatos',reason:'Código exacto. Verifica la descripción',items}
  if (text) return {state:'ordenar',text,items}
  if (items.length>3) return ask('¿Qué forma, color o detalle distingue la pieza?')
  return {state:'candidatos',reason:'Coincidencia de medidas',items}
}
export function clean(s) {
  return s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
    .replace(/[^a-z ]/g,' ').split(/\s+/).filter(w=>w &&
      !/^(capacitor|simple|doble|necesito|quiero|dame|el|la|de|del|un|una|para|con|en|que|se|al|por|y)$/.test(w))
    .join(' ')
}
```

## Tarea 4

**Comparar las tres formas de ordenar las mismas filas**

Primero `tests/search.test.mjs`

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import { search } from '../src/search.mjs'
const rows = ['0004','0003','0002','0001','0005'].map((n,i)=>({
  sku:'RC-'+n,uf:i===4?'35+5':'35',v:'440',desc:i===4?'doble distinto':'ovalado',row:i+2
}))
test('la similitud no rescata una fila incompatible', async()=>{
  const q = '35 uF 440 V oval'
  assert.equal((await search(rows,q,'palabras')).items.length,0)
  assert.equal((await search(rows,q,'sinonimos')).items.length,3)
  const calls = []
  const embed = async text=>{ calls.push(text); return [1,0] }
  const result = await search(rows,'35 uF 440 V curvo','hibrido',embed)
  assert.deepEqual(result.items.map(r=>r.sku),['RC-0001','RC-0002','RC-0003'])
  assert.ok(calls.every(s=>!s.includes('distinto')))
  const count = calls.length
  await search(rows,'capacitor de 35','hibrido',embed)
  assert.equal(calls.length,count)
  await assert.rejects(search(rows,q,'hibrido',async()=>[NaN]))
})
```

Después de confirmar el fallo con `node --test tests/search.test.mjs`, aplicar los bloques siguientes.

`src/search.mjs`. Punto de partida para desarrollo. Usar las parejas «oval / ovalado», «agarradera / asa», «cilíndrico / cilindro», «azulado / azul» y negativos como «cuaderno» en desarrollo. Mantener consultas completas distintas de la reserva. Añadir las comprobaciones de calibración al archivo de prueba real de la tarea 5. Si el modelo solo aporta una similitud alta para todo, elevar el corte usando esos negativos y documentar la decisión.

```js
import { filter, miss, clean } from './filter.mjs'
export const methods = ['palabras','sinonimos','hibrido']
export const settings = {lex:0.45,minCos:0.84}
const aliases = new Map(Object.entries({
  oval:'ovalado', agarradera:'asa', cilindrico:'cilindro', azulado:'azul',
  borne:'terminal', mural:'pared', rojo:'roja', costado:'lateral'
}))
function words(s,method) {
  return new Set(clean(s).split(' ').filter(Boolean).map(w=>
    method==='palabras'?w:(aliases.get(w)??w)))
}
function cosine(a,b) {
  if (!a.length || a.length!==b.length || ![...a,...b].every(Number.isFinite))
    throw Error('Vector inválido')
  const c=a.reduce((s,x,i)=>s+x*b[i],0)/(Math.hypot(...a)*Math.hypot(...b))
  if (!Number.isFinite(c)) throw Error('Norma inválida')
  return c
}
export async function search(rows,q,method,embed) {
  if (!methods.includes(method)) throw Error('Método inválido')
  const f=filter(rows,q)
  if (f.state!=='ordenar') return {...f,method}
  const hybrid=method==='hibrido', a=words(f.text,method)
  const vec=hybrid?await embed('query: '+f.text):null
  const ranked=[]
  for (const r of f.items) {
    const desc=clean(r.desc)
    if (!desc) continue
    const b=words(desc,method)
    const common=[...a].filter(w=>b.has(w))
    const lex=2*common.length/(a.size+b.size)
    const cos=hybrid?cosine(vec,await embed('passage: '+desc)):0
    if (!lex && (!hybrid || cos<settings.minCos)) continue
    const score=hybrid?settings.lex*lex+(1-settings.lex)*cos:lex
    ranked.push({...r,score,why:common.length?'Términos compartidos · '+common.join(', '):'Similitud semántica'})
  }
  ranked.sort((a,b)=>b.score-a.score || a.sku.localeCompare(b.sku))
  if (!ranked.length) return {...miss('Sin evidencia suficiente en la descripción'),method}
  return {method,state:'candidatos',reason:'Medidas verificadas',items:ranked.slice(0,3)}
}
```

## Tarea 5

**Preparar E5 y demostrar que funciona desconectado**

Primero `tests/model.test.mjs`

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import { encoder } from '../src/model.mjs'
test('reintento y caché', async()=>{
  let calls=0, runs=0
  const e=encoder(async()=>{
    if (++calls===1) throw Error('sin modelo')
    return async()=>{ runs++; return {data:[1,...Array(383).fill(0)]} }
  })
  await assert.rejects(e('passage: pieza'))
  await e('passage: pieza')
  await e('passage: pieza')
  assert.deepEqual([calls,runs],[2,1])
})
```

Después de confirmar el fallo con `node --test tests/model.test.mjs`, aplicar los bloques siguientes.

`src/model.mjs`. La memoria de pasajes es acotada y vive solo en el proceso. El modelo usa los prefijos y la normalización de la [ficha de E5](https://huggingface.co/intfloat/multilingual-e5-small).

```js
import { fileURLToPath } from 'node:url'
export const revision='761b726dd34fb83930e26aab4e9ac3899aa1fa78'
export async function load(setup=false) {
  const {pipeline,env}=await import('@huggingface/transformers')
  env.allowRemoteModels=setup
  env.localModelPath=fileURLToPath(new URL('../.models/',import.meta.url))
  return pipeline('feature-extraction','Xenova/multilingual-e5-small',{
    revision,device:'cpu',dtype:'q8',local_files_only:!setup,cache_dir:env.localModelPath
  })
}
export function encoder(init=()=>load()) {
  let pending
  const saved=new Map()
  return async text=>{
    if (saved.has(text)) return saved.get(text)
    pending ??= init().catch(e=>{pending=undefined; throw e})
    const run=await pending
    const out=await run(text,{pooling:'mean',normalize:true})
    const vector=Array.from(out.data)
    if (vector.length!==384 || !vector.every(Number.isFinite) ||
        Math.abs(Math.hypot(...vector)-1)>0.001) throw Error('Vector E5 inválido')
    if (text.startsWith('passage: ')) {
      if (saved.size>=100) saved.delete(saved.keys().next().value)
      saved.set(text,vector)
    }
    return vector
  }
}
export const embed=encoder()
```

`scripts/model.mjs`

```js
import { load, revision } from '../src/model.mjs'
const model=await load(true)
await model.dispose()
console.log('E5 preparado',revision)
```

`tests/offline.mjs`

```js
import assert from 'node:assert/strict'
globalThis.fetch=async()=>{ throw Error('Red deshabilitada') }
const {embed}=await import('../src/model.mjs')
const v=await embed('query: carcasa curva')
assert.equal(v.length,384)
console.log(v.length)
const {search}=await import('../src/search.mjs')
const rows=['ovalado','asa','cilindro','azul'].map((desc,i)=>({
  desc,uf:'30',v:'410',row:i+2,sku:'RC-900'+i
}))
for (const [i,term] of ['oval','agarradera','cilíndrico','azulado','cuaderno'].entries()) {
  const r=await search(rows,term+' 30 uF 410 V','hibrido',embed)
  if (i===4) assert.equal(r.items.length,0)
  else assert.equal(r.items[0]?.sku,rows[i].sku)
}
```

## Tarea 6

**Servir la búsqueda en el equipo del vendedor**

Primero `tests/server.test.mjs`

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createApp } from '../server.mjs'
test('API local',async t=>{
  const server=createApp(async()=>{throw Error('offline')}).listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>server.close())
  const base='http://127.0.0.1:'+server.address().port
  const csv=await (await fetch(base+'/demo.csv')).text()
  const post=(patch={},origin=base)=>fetch(base+'/api/search',{
    method:'POST',headers:{origin,'Content-Type':'application/json'},
    body:JSON.stringify({csv,q:'35 uF 440 V ovalado',method:'palabras',...patch})
  })
  assert.equal((await post()).status,200)
  assert.equal((await post({csv:'mal'})).status,400)
  assert.equal((await post({},'https://example.org')).status,403)
  assert.equal((await fetch(base+'/eval/key.json')).status,404)
  assert.equal((await post({csv:'x'.repeat(200000)})).status,413)
  assert.equal((await post({method:'hibrido'})).status,503)
})
```

Después de confirmar el fallo con `node --test tests/server.test.mjs`, aplicar los bloques siguientes.

`server.mjs`

```js
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { catalog } from './src/catalog.mjs'
import { search, methods } from './src/search.mjs'
import { embed } from './src/model.mjs'
const assets=new Map([['/',['public/index.html','text/html']],
  ['/app.mjs',['public/app.mjs','text/javascript']],['/style.css',['public/style.css','text/css']],
  ['/demo.csv',['data/demo.csv','text/csv']]])
export function createApp(encode=embed) {
  return createServer(async(req,res)=>{
    const host='127.0.0.1:'+req.socket.localPort
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Content-Security-Policy',"default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'")
    const send=(code,obj)=>res.writeHead(code,{'Content-Type':'application/json'}).end(JSON.stringify(obj))
    if (req.headers.host!==host) return send(403,{})
    if (req.method==='GET' && assets.has(req.url)) {
      const [path,type]=assets.get(req.url)
      try {
        const bytes=await readFile(new URL(path,import.meta.url))
        return res.writeHead(200,{'Content-Type':type+'; charset=utf-8'}).end(bytes)
      } catch { return send(404,{}) }
    }
    if (req.method!=='POST' || req.url!=='/api/search') return send(404,{})
    if (req.headers.origin!=='http://'+host) return send(403,{})
    if (req.headers['content-type']!=='application/json') return send(415,{})
    let payload
    try {
      let size=0
      const chunks=[]
      for await (const c of req) {
        size+=c.length
        if (size>131072) return send(413,{error:'Máximo 128 KiB por petición'})
        chunks.push(c)
      }
      payload=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)))
    } catch { return send(400,{error:'JSON o UTF-8 inválido'}) }
    const {csv,q,method}=payload??{}
    if (typeof csv!=='string' || typeof q!=='string' || !q.trim() || q.length>200 ||
        !methods.includes(method)) return send(400,{error:'Revisa archivo, consulta y método'})
    let rows
    try { rows=catalog(csv) } catch(e) { return send(400,{error:e.message}) }
    try { return send(200,await search(rows,q,method,encode)) }
    catch { return send(503,{error:'Búsqueda no disponible. Para E5 ejecuta npm run model o elige palabras o sinónimos.'}) }
  })
}
if (import.meta.url===pathToFileURL(process.argv[1]).href)
  createApp().listen(4320,'127.0.0.1',()=>console.log('http://127.0.0.1:4320'))
```

## Tarea 7

**Probar lo que ve el vendedor en escritorio y móvil**

Primero `tests/browser.mjs`

```js
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { chromium } from 'playwright'
import { createApp } from '../server.mjs'
const server=createApp().listen(0,'127.0.0.1')
await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port
let browser
try {
  browser=await chromium.launch()
  for (const width of [1360,390]) {
    const page=await browser.newPage({viewport:{width,height:850}})
    const external=[]
    await page.route('**/*',r=>{
      if (new URL(r.request().url()).origin===base) return r.continue()
      external.push(r.request().url())
      return r.abort()
    })
    await page.goto(base)
    page.setDefaultTimeout(4000)
    const cards=page.locator('li')
    await page.selectOption('#method','palabras')
    async function go(query,expected) {
      await page.fill('#q',query)
      await page.click('button')
      await page.locator('#message').filter({hasText:expected}).or(page.locator('li').filter({hasText:expected})).first().waitFor()
    }
    await go('capacitor de 35 440 V ovalado','RC-0001')
    assert.match(await cards.first().innerText(),/35 µF.*440 V.*registro 2/)
    await go('capacitor de 35 + 5 440 V ovalado','RC-0002')
    assert.equal(await cards.count(),1)
    await go('capacitor de 35','voltaje')
    assert.equal(await cards.count(),0)
    await go('RC-0001 370 V','incompatible')
    assert.equal(await cards.count(),0)
    await page.route('**/api/search',async route=>{
      const response=await route.fetch()
      await new Promise(r=>setTimeout(r,150))
      await route.fulfill({response}).catch(()=>{})
    },{times:1})
    await page.fill('#q','RC-0001')
    const started=page.waitForRequest('**/api/search')
    await page.click('button')
    await started
    await page.fill('#q','capacitor de 35')
    await page.waitForTimeout(300)
    assert.equal(await cards.count(),0)
    await page.setInputFiles('#file',{name:'mal.csv',mimeType:'text/csv',buffer:Buffer.from('sku')})
    await go('RC-0001','cabecera')
    assert.equal(await cards.count(),0)
    assert.equal(await page.evaluate(()=>document.body.scrollWidth<=innerWidth),true)
    assert.deepEqual(external,[])
    await page.close()
  }
} finally { await browser?.close(); server.close() }
```

Después de confirmar el fallo con `npm run test:ui`, aplicar los bloques siguientes.

`public/index.html`

```html
<!doctype html>
<html lang="es"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Repuesto Correcto</title><link rel="stylesheet" href="/style.css">
<main><h1>Repuesto Correcto</h1>
<p>Busca en 100 capacitores ficticios o elige tu CSV. Verifica la pieza antes de decidir.</p>
<form>
<label>Catálogo local opcional<input type="file" id="file" accept=".csv"></label>
<a href="/demo.csv" download>Descargar ejemplo</a>
<label>Método<select id="method"><option value="hibrido">Híbrido · E5 local</option>
<option value="sinonimos">Sinónimos</option><option value="palabras">Palabras</option></select></label>
<label>Descripción o código<input required id="q" maxlength="200" value="capacitor de 35 440 V ovalado"></label>
<button>Buscar</button></form>
<p role="status" id="message"></p><ol></ol></main>
<script type="module" src="/app.mjs"></script></html>
```

`public/style.css`

```css
body {margin:0;background:#f4f7f6;color:#153533;font:1rem/1.55 system-ui}
main {max-width:46rem;margin:auto;padding:1.25rem;overflow-wrap:anywhere}
label,input,select {display:block;width:100%;box-sizing:border-box}
label {margin:1rem 0}
input,select,button,li {font:inherit;padding:.75rem;border:1px solid #829596;border-radius:.5rem}
button {background:#07564b;color:white;cursor:pointer}
li {margin:.7rem 0;background:white}
```

`public/app.mjs`

```js
const $=s=>document.querySelector(s)
const message=$('#message'), list=$('ol')
let generation=0, current
function clear() {
  generation++
  current?.abort()
  list.replaceChildren()
  message.textContent=''
}
$('form').oninput=clear
$('#file').onchange=clear
$('form').onsubmit=async event=>{
  event.preventDefault()
  clear()
  const id=generation
  current=new AbortController()
  const {signal}=current
  message.textContent='Buscando…'
  try {
    const file=$('#file').files[0]
    if (file && file.size>65536) throw Error('El CSV supera 64 KiB')
    const csv=file?new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()):
      await (await fetch('/demo.csv',{signal})).text()
    if (id!==generation) return
    const response=await fetch('/api/search',{method:'POST',signal,
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({csv,q:$('#q').value,method:$('#method').value})})
    const result=await response.json()
    if (id!==generation) return
    if (!response.ok) throw Error(result.error||'Revisa el catálogo')
    const label={aclarar:'Falta información',sin_coincidencias:'Sin coincidencias',candidatos:'Candidatos'}
    message.textContent=[label[result.state],result.method,result.reason].join(' · ')
    for (const r of result.items) {
      const li=document.createElement('li')
      li.textContent=[r.sku,r.desc,r.uf+' µF',r.v+' V','registro '+r.row,r.why||result.reason].join(' · ')
      list.append(li)
    }
  } catch(e) { if (id===generation) message.textContent=e.message }
}
```

## Tarea 8

**Bloquear errores en cualquier posición de la lista**

Primero `tests/gate.test.mjs`

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import { gate } from '../src/gate.mjs'
const rows=['440','440','370'].map((v,i)=>({sku:'S'+i,row:i+2,desc:'modelo '+i,v,uf:'35'}))
const ids=Array.from({length:50},(_,i)=>'T'+i)
const key=Object.fromEntries(ids.map((id,i)=>[id,{target:i<40?'S0':null,v:i<40?'440':'220'}]))
const runs=['palabras','sinonimos','hibrido'].flatMap(method=>ids.map((id,i)=>{
  const hit=i<(method==='palabras'?32:36)
  return {id,method,items:hit?[rows[0]]:[],state:hit?'candidatos':'sin_coincidencias',ms:1}
}))
test('bloquea con la primera posición acertada',()=>{
  function check(change=()=>{}) {
    const sample=structuredClone(runs)
    change(sample)
    return gate(rows,key,sample)
  }
  assert.equal(check().code,0)
  const bad=check(s=>s[100].items.push(rows[1],rows[2]))
  assert.equal(bad.code,1)
  assert.ok(bad.critical.includes('hibrido/T0/3'))
  assert.equal(check(s=>s.pop()).code,2)
  assert.equal(gate(rows,{...key,T1:{target:'FALTA'}},runs).code,2)
  assert.equal(check(s=>s[0].id='T1').code,2)
  assert.equal(check(s=>s[49].state='aclarar').code,1)
  assert.equal(check(s=>s[100].items=[rows[1]]).code,1)
  assert.equal(check(s=>Object.assign(s[32],{items:[rows[0]],state:'candidatos'})).code,1)
})
```

Después de confirmar el fallo con `node --test tests/gate.test.mjs`, aplicar los bloques siguientes.

`src/gate.mjs`. La clave contiene criterios escritos por separado. Evitar importar el filtro bajo prueba para decidir si una respuesta es válida.

```js
import { methods } from './search.mjs'
export function gate(rows,key,runs) {
  const invalid={code:2}
  if (!Array.isArray(runs) || !key || typeof key!=='object') return invalid
  const ids=Object.keys(key), expected=new Set(ids)
  if (ids.length!==50 || ids.some(id=>!key[id]) || ids.filter(id=>key[id].target).length!==40 ||
      runs.length!==150 || ids.some(id=>{
        const k=key[id]
        const eligible=rows.filter(r=>['sku','uf','v'].every(p=>!k[p] || k[p]===r[p]))
        return k.target?!eligible.some(r=>r.sku===k.target):k.target!==null || eligible.length>0
      })) return invalid
  const critical=[], stats={}
  for (const method of methods) {
    const seen=new Set(), times=[], hits=[]
    let blocks=0, falseBlocks=0
    for (const x of runs.filter(r=>r.method===method)) {
      const {id,state,items,ms}=x
      if (!expected.has(id) || seen.has(id) || !Array.isArray(items) ||
          !Number.isFinite(ms) || ms<0 ||
          !['aclarar','candidatos','sin_coincidencias'].includes(state)) return invalid
      seen.add(id)
      times.push(ms)
      const k=key[id], skus=new Set()
      if ((state==='candidatos')!==Boolean(items.length)) critical.push(method+'/'+id+'/estado')
      items.forEach((item,i)=>{
        const row=rows.find(r=>r.sku===item.sku)
        if (i>=3 || !row || !k.target || skus.has(item.sku) ||
            ['sku','uf','v','desc','row'].some(p=>row[p]!==item[p]) ||
            ['sku','uf','v'].some(p=>k[p] && k[p]!==item[p]))
          critical.push(method+'/'+id+'/'+(i+1))
        skus.add(item.sku)
      })
      if (k.target) {
        if (!items.length) falseBlocks++
        if (items.slice(0,3).some(r=>r.sku===k.target)) hits.push(id)
      } else if (state==='sin_coincidencias' && !items.length) blocks++
    }
    if (seen.size!==50) return invalid
    times.sort((a,b)=>a-b)
    const pct=p=>times[Math.ceil(times.length*p)-1]
    stats[method]={hits:hits.length,hitIds:hits,blocks,falseBlocks,p50:pct(.5),p95:pct(.95),
      apiUSD:0,apiPerHitUSD:hits.length?0:null}
  }
  const h=stats.hibrido
  const delta=h.hits-stats.palabras.hits
  const deltaDict=h.hits-stats.sinonimos.hits
  const ok=!critical.length && h.hits>=36 && delta>=4 &&
    methods.every(m=>stats[m].blocks===10)
  return {code:ok?0:1,critical,stats,delta,deltaDict}
}
```

## Tarea 9

**Medir el piloto real y documentar la decisión**

Primero `tests/acceptance.test.mjs`

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
test('la reserva es indispensable',()=>{
  assert.ok(existsSync('scripts/check.mjs'))
  const r=spawnSync(process.execPath,['scripts/check.mjs','eval/inexistente'],{encoding:'utf8'})
  assert.equal(r.status,2)
  assert.match(r.stderr,/inválida/)
  for (const path of ['README.md','README.en.md']) {
    const doc=readFileSync(path,'utf8')
    for (const cmd of ['npm ci','npm run model','npm start','npm run check']) assert.ok(doc.includes(cmd))
  }
})
```

Después de confirmar el fallo con `node --test tests/acceptance.test.mjs`, aplicar los bloques siguientes.

`scripts/check.mjs`. El buscador recibe exclusivamente catálogo y texto. La clave se abre al puntuar. La comprobación de integridad cubre los tres archivos antes de cargar el modelo. El cálculo de cercanía se realiza fuera del buscador y nunca produce candidatos visibles.

```js
import { readFileSync as read, writeFileSync as write, mkdirSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { platform, arch } from 'node:os'
import { catalog } from '../src/catalog.mjs'
import { search,methods,settings } from '../src/search.mjs'
import { embed,revision } from '../src/model.mjs'
import { clean } from '../src/filter.mjs'
import { gate } from '../src/gate.mjs'
async function main() {
  const file=process.argv[2]??'eval/manifest.sha256'
  const manifest=read(file,'utf8').trim().split(/\r?\n/)
  const names=['data/demo.csv','eval/questions.json','eval/key.json']
  if (manifest.length!==3 || names.some((name,i)=>
    createHash('sha256').update(read(name)).digest('hex')+'  '+name!==manifest[i]))
    throw Error('Reserva modificada')
  const rows=catalog(read(names[0],'utf8')), q=JSON.parse(read(names[1],'utf8'))
  if (rows.length!==100 || q.length!==50 || new Set(q.map(x=>x.text)).size!==50)
    throw Error('Conjunto inválido')
  const start=performance.now()
  await embed('query: calentamiento')
  const initMs=performance.now()-start
  for (const row of rows) await embed('passage: '+clean(row.desc))
  const indexMs=performance.now()-start-initMs
  const runs=[]
  for (const method of methods) {
    await search(rows,'35 uF 440 V azul',method,embed)
    for (const {id,text} of q) {
      const t=performance.now()
      const out=await search(rows,text,method,embed)
      runs.push({id,...out,ms:performance.now()-t})
    }
  }
  const key=JSON.parse(read(names[2],'utf8'))
  const result=gate(rows,key,runs)
  if (result.code===2) throw Error('Faltan resultados válidos')
  const {stats,delta,deltaDict,critical}=result
  const losses=stats.sinonimos.hitIds.filter(id=>!stats.hibrido.hitIds.includes(id))
  const gains=stats.hibrido.hitIds.filter(id=>!stats.sinonimos.hitIds.includes(id))
  const a=await embed('passage: '+clean(rows[0].desc))
  const b=await embed('passage: '+clean(rows[1].desc))
  const similarity=a.reduce((s,v,i)=>s+v*b[i],0)
  const version=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()
  const env=[process.version,platform(),arch(),'CPU','Transformers.js 4.3.2','q8',revision].join(' · ')
  const report=['# Evaluación sintética de Repuesto Correcto','',
    'Motor en '+version+' · '+env,'',
    'Carga en ms '+initMs.toFixed(1)+' · Índice en ms '+indexMs.toFixed(1),'',
    '| Método | Aciertos /40 | Bloqueos /10 | Falsos bloqueos | p50 ms | p95 ms | USD API/acierto |',
    '|---|---:|---:|---:|---:|---:|---:|',
    ...methods.map(m=>{
      const s=stats[m]
      return '| '+[m,s.hits,s.blocks,s.falseBlocks,s.p50.toFixed(2),s.p95.toFixed(2),
        s.apiPerHitUSD??'sin aciertos'].join(' | ')+' |'
    }),'','Consultas calientes. Gasto de API total USD 0. Cómputo local sin estimar.','',
    'Salida '+result.code+' · Críticos '+critical.length+' · Diferencia con palabras '+delta+
    ' · Diferencia con sinónimos '+deltaDict,'',
    'Ganancias frente a sinónimos '+(gains.join(', ')||'ninguna')+
    ' · Pérdidas '+(losses.join(', ')||'ninguna'),'',
    'Coseno descriptivo RC-0001 frente a RC-0002 = '+similarity.toFixed(4)+
    '. Al quitar las medidas y el tipo, ambos textos quedan iguales. El filtro separa 35 de 35+5.','',
    critical.length?'Corregir las incompatibilidades antes de cualquier prueba comercial.':
      deltaDict<=0?'Priorizar el diccionario en una prueba posterior.':
      result.code?'Revisar fallos con datos nuevos.':'Validar tiempos con un distribuidor.']
  mkdirSync('runs',{recursive:true})
  write('runs/result.json',JSON.stringify({version,env,settings,manifest,initMs,indexMs,
    similarity,runs,...result},null,2))
  const path=existsSync('docs/aceptacion.md')?'runs/repeticion.md':'docs/aceptacion.md'
  write(path,report.join('\n')+'\n')
  console.log(report.join('\n'))
  process.exitCode=result.code
}
main().catch(e=>{console.error('Evaluación inválida',e.message); process.exitCode=2})
```

`README.md`

```md
# Repuesto Correcto

Busca hasta tres capacitores en un CSV sintético. Compara palabras, sinónimos y E5 local.
Prueba «capacitor de 35» y luego «capacitor de 35 + 5 440 V ovalado».
El resultado identifica una fila. Verifica la pieza con una persona.

Con Node 22.14+ ejecuta npm ci y npm run model con conexión una vez.
Ejecuta npm start y abre http://127.0.0.1:4320. Los modos léxicos funcionan sin E5.
Para probar usa npx playwright install chromium, npm test y npm run test:ui.
npm run check requiere el modelo preparado. Salida 0 si cumple, 1 si falla y 2 si faltan datos.
Consulta docs/aceptacion.md para los resultados y docs/origen.md para las atribuciones.
```

`README.en.md`

```md
# Repuesto Correcto

Search a synthetic capacitor catalog by keyword, synonym or local E5 embeddings.
Try “capacitor de 35” and then “capacitor de 35 + 5 440 V ovalado”.
Verify the selected row with a person before making a decision.

With Node 22.14+ run npm ci and npm run model online once.
Run npm start and open http://127.0.0.1:4320. Lexical search works without E5.
For tests run npx playwright install chromium, npm test and npm run test:ui.
npm run check needs the model. Exit codes are 0 for pass, 1 for failure and 2 for invalid input.
See docs/aceptacion.md for results and docs/origen.md for credits.
```

`.github/workflows/check.yml`. Cobertura rápida para cuando se publique. La evaluación completa sigue siendo un paso local explícito.

```yaml
name: Pruebas rápidas
on: [push, pull_request]
permissions:
  contents: read
jobs:
  checks:
    runs-on: ubuntu-24.04
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6
        with:
          node-version: 22
      - run: npm ci
      - run: npm test
      - run: npx playwright install --with-deps chromium
      - run: npm run test:ui
```
