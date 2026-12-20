import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { catalog } from './src/catalog.mjs'
import { search, methods } from './src/search.mjs'
import { embed } from './src/model.mjs'
const assets = new Map([
  ['/', ['public/index.html', 'text/html']],
  ['/app.mjs', ['public/app.mjs', 'text/javascript']],
  ['/style.css', ['public/style.css', 'text/css']],
  ['/demo.csv', ['data/demo.csv', 'text/csv']],
])
export function createApp(encode = embed) {
  return createServer(async (req, res) => {
    const host = '127.0.0.1:' + req.socket.localPort
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'",
    )
    const send = (code, obj) =>
      res.writeHead(code, { 'Content-Type': 'application/json' }).end(JSON.stringify(obj))
    if (req.headers.host !== host) return send(403, {})
    if (req.method === 'GET' && assets.has(req.url)) {
      const [path, type] = assets.get(req.url)
      try {
        const bytes = await readFile(new URL(path, import.meta.url))
        return res.writeHead(200, { 'Content-Type': type + '; charset=utf-8' }).end(bytes)
      } catch {
        return send(404, {})
      }
    }
    if (req.method !== 'POST' || req.url !== '/api/search') return send(404, {})
    if (req.headers.origin !== 'http://' + host) return send(403, {})
    if (req.headers['content-type'] !== 'application/json') return send(415, {})
    let payload
    try {
      let size = 0
      const chunks = []
      for await (const c of req) {
        size += c.length
        if (size > 131072) return send(413, { error: 'Máximo 128 KiB por petición' })
        chunks.push(c)
      }
      payload = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)))
    } catch {
      return send(400, { error: 'JSON o UTF-8 inválido' })
    }
    const { csv, q, method } = payload ?? {}
    if (
      typeof csv !== 'string' ||
      typeof q !== 'string' ||
      !q.trim() ||
      q.length > 200 ||
      !methods.includes(method)
    )
      return send(400, { error: 'Revisa archivo, consulta y método' })
    let rows
    try {
      rows = catalog(csv)
    } catch (e) {
      return send(400, { error: e.message })
    }
    try {
      return send(200, await search(rows, q, method, encode))
    } catch {
      return send(503, {
        error: 'Búsqueda no disponible. Para E5 ejecuta npm run model o elige palabras o sinónimos.',
      })
    }
  })
}
if (import.meta.url === pathToFileURL(process.argv[1]).href)
  createApp().listen(4320, '127.0.0.1', () => console.log('http://127.0.0.1:4320'))
