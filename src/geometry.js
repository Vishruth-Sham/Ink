import { createCanvas } from '@napi-rs/canvas'
import svgpath from 'svgpath'
import { svgPathBbox } from 'svg-path-bbox'

const ctx = createCanvas(1, 1).getContext('2d')
export function check(ok, msg = 'Invalid argument') {
  if (!ok) throw Error(msg)
}
export function num(n, max = 1e7) {
  check(Number.isFinite(n) && Math.abs(n) <= max, 'Expected a finite number within range')
  return n
}
export function pos(n, max) {
  check(num(n, max) > 0, 'Expected positive length')
  return n
}
export function str(s, max = 8192) {
  check(
    typeof s === 'string' && s.length <= max && !/[\x00-\x08\x0b-\x1f]/.test(s),
    'Invalid or oversized string',
  )
  return s
}
export function point(p) {
  return { x: num(p?.x ?? p?.[0]), y: num(p?.y ?? p?.[1]) }
}
export function polar(p, r, a) {
  const t = (num(a) * Math.PI) / 180
  return { x: p.x + r * Math.cos(t), y: p.y + r * Math.sin(t) }
}
export function box(x, y, width, height) {
  return { x: num(x), y: num(y), width: num(width), height: num(height) }
}
export function union(bs) {
  const x = Math.min(...bs.map((b) => b.x)),
    y = Math.min(...bs.map((b) => b.y))
  return box(
    x,
    y,
    Math.max(...bs.map((b) => b.x + b.width)) - x,
    Math.max(...bs.map((b) => b.y + b.height)) - y,
  )
}
export function anchor({ x, y, width: w, height: h }, side = 'center') {
  check(['center', 'top', 'bottom', 'left', 'right'].includes(side), 'Unknown anchor')
  return {
    x: x + (side === 'left' ? 0 : side === 'right' ? w : w / 2),
    y: y + (side === 'top' ? 0 : side === 'bottom' ? h : h / 2),
  }
}
export const identity = [1, 0, 0, 1, 0, 0]
export const translation = (x, y) => [1, 0, 0, 1, num(x), num(y)]
export function multiply([a, b, c, d, e, f], [g, h, i, j, k, l]) {
  return [
    a * g + c * h,
    b * g + d * h,
    a * i + c * j,
    b * i + d * j,
    a * k + c * l + e,
    b * k + d * l + f,
  ].map((v) => num(v))
}
export function around(p, m) {
  return multiply(translation(p.x, p.y), multiply(m, translation(-p.x, -p.y)))
}
export function transform([a, b, c, d, e, f], { x, y }) {
  return point([a * x + c * y + e, b * x + d * y + f])
}
function corners(m, w, h) {
  const pts = [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].map(([x, y]) => transform(m, { x: (x * w) / 2, y: (y * h) / 2 }))
  return union(pts.map((p) => box(p.x, p.y, 0, 0)))
}
export function bounds(n) {
  const { matrix: m, geometry: g } = n
  switch (n.type) {
    case 'circle':
    case 'ellipse':
    case 'point': {
      const [a, b, c, d, x, y] = m,
        u = g.r ?? g.rx,
        v = g.r ?? g.ry
      const w = Math.hypot(a * u, c * v),
        h = Math.hypot(b * u, d * v)
      return box(x - w, y - h, 2 * w, 2 * h)
    }
    case 'rect':
      return corners(m, g.width, g.height)
    case 'text': {
      ctx.font = g.weight + ' ' + g.size + 'px Arial'
      return corners(m, ctx.measureText(g.text).width, g.size * 1.15)
    }
    default: {
      const [x, y, X, Y] = svgPathBbox(svgpath(g.d).matrix(m).toString())
      return box(x, y, X - x, Y - y)
    }
  }
}

export function geometry(type, args) {
  const [a, b, c, d] = args
  switch (type) {
    case 'point':
      return { r: pos(a ?? 2) }
    case 'circle':
      return { r: pos(a) }
    case 'ellipse':
      return { rx: pos(a), ry: pos(b) }
    case 'rect':
      return { width: pos(a), height: pos(b), radius: num(c ?? 0) }
    case 'text':
      return { text: str(a, 2048), size: pos(b ?? 18, 2048), weight: pos(c ?? 400, 1000) }
    case 'line':
    case 'polyline':
    case 'polygon':
    case 'bezier': {
      const pts = (type === 'line' || type === 'bezier' ? args : a).map(point)
      check(pts.length >= 2 && pts.length <= 5000, 'Expected 2 to 5000 points')
      if (type === 'line') check(pts.length === 2)
      if (type === 'bezier') check([3, 4].includes(pts.length), 'Expected three or four control points')
      const op = type !== 'bezier' ? 'L' : pts.length === 3 ? 'Q' : 'C'
      return {
        points: pts,
        d:
          pts.map(({ x, y }, i) => (i === 0 ? 'M' : i === 1 ? op : ' ') + x + ',' + y).join('') +
          (type === 'polygon' ? 'Z' : ''),
      }
    }
    case 'arc': {
      const p = point(a),
        r = pos(b),
        span = num(d) - num(c)
      check(
        span !== 0 && Math.abs(span) <= 360,
        'Arc sweep must be in (0,360] degrees in either direction',
      )
      const start = polar(p, r, c),
        mid = polar(p, r, c + span / 2),
        end = polar(p, r, d),
        cmd = 'A' + r + ' ' + r + ' 0 0 ' + (span > 0 ? 1 : 0) + ' '
      return {
        center: p,
        r,
        start: c,
        end: d,
        d: 'M' + start.x + ' ' + start.y + cmd + mid.x + ' ' + mid.y + cmd + end.x + ' ' + end.y,
      }
    }
    case 'path': {
      const path = svgpath(str(a, 32000))
      check(
        !path.err && path.segments.length >= 2 && path.segments.length <= 5000,
        path.err || 'Invalid path',
      )
      return { d: a }
    }
    default:
      throw Error('Unknown shape ' + type)
  }
}
export function style(obj) {
  const out = {}
  for (const [k, v] of Object.entries(obj)) {
    if (k === 'fill' || k === 'stroke') {
      check(
        /^(?:#[0-9a-f]{3,4}|#[0-9a-f]{6}|#[0-9a-f]{8}|[a-z]+)$/i.test(str(v, 32)),
        'Use hex or named colors',
      )
    } else if (k === 'opacity' || k === 'width') {
      check(num(v, k === 'opacity' ? 1 : 2048) >= 0)
    } else if (k === 'dash') {
      check(Array.isArray(v) && v.length <= 32)
      v.forEach((x) => pos(x))
    } else throw Error('Unknown style ' + k)
    out[k] = v
  }
  return out
}
