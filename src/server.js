import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { Board } from './board.js'
import { fragment } from './render.js'
import { check } from './geometry.js'

const board = new Board(),
  port = Number(process.env.PORT || 4317)
if (!board.state().revision && !process.env.INK_BLANK) {
  board.execute(readFileSync(new URL('../examples/bicycle.js', import.meta.url), 'utf8'), 0)
}
const hosts = ['127.0.0.1:' + port, 'localhost:' + port]
const assets = new Map()
for (const [path, mime] of [
  ['/', 'text/html'],
  ['/app.js', 'text/javascript'],
  ['/app.css', 'text/css'],
]) {
  assets.set(path, [
    mime,
    readFileSync(new URL('../web/' + (path === '/' ? 'index.html' : path.slice(1)), import.meta.url)),
  ])
}
function snapshot(since) {
  const state = board.state(),
    info = board.spatial(state)
  if (since === state.revision) return info
  const event = since === state.revision - 1 ? board.event(state.revision) : null
  const ids = event ? [...event.created, ...event.modified] : state.order
  return {
    ...info,
    order: state.order,
    objects: ids.map((id) => {
      const n = state.nodes[id]
      return {
        id,
        type: n.type,
        children: n.children,
        bounds: n.bounds,
        style: n.style,
        geometry: n.type === 'text' ? n.geometry : undefined,
        svg: fragment(n),
      }
    }),
  }
}
createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'",
  )
  const send = (data, mime = 'application/json') => {
    res.setHeader('Content-Type', mime + '; charset=utf-8')
    res.end(mime === 'application/json' ? JSON.stringify(data) : data)
  }
  try {
    check(hosts.includes(req.headers.host), 'Invalid host')
    const url = new URL(req.url, 'http://127.0.0.1'),
      path = url.pathname
    if (req.method === 'GET') {
      if (assets.has(path)) {
        const [mime, data] = assets.get(path)
        return send(data, mime)
      }
      if (/^\/icons\/[a-z0-9-]+\.svg$/.test(path))
        return send(
          readFileSync(new URL('../node_modules/lucide-static' + path, import.meta.url)),
          'image/svg+xml',
        )
      if (path === '/scene') return send(snapshot(Number(url.searchParams.get('since') ?? -1)))
      if (path === '/board.svg') {
        res.setHeader('Content-Disposition', 'attachment; filename="ink.svg"')
        return send(board.observe(undefined, false), 'image/svg+xml')
      }
    } else if (req.method === 'POST') {
      check(
        req.headers.origin === 'http://' + req.headers.host &&
          req.headers['content-type'] === 'application/json',
        'Expected local JSON request',
      )
      let data = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        data += chunk
        check(data.length < 400000, 'Request too large')
      }
      const body = JSON.parse(data)
      if (path === '/view') {
        board.view(body)
        return send({ ok: true })
      }
      if (path === '/edit') {
        board.human(body.action, body.ops, body.revision)
        return send(snapshot(body.revision))
      }
    }
    res.statusCode = 404
    send({ error: 'Not found' })
  } catch (e) {
    res.statusCode = 400
    send({ error: e.message })
  }
}).listen(port, '127.0.0.1', () => console.log('Ink · http://127.0.0.1:' + port))
