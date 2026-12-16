// Installed inside a fresh QuickJS context for each program.
function call(op, id, ...args) {
  const result = JSON.parse(__draw(JSON.stringify([op, id, ...args])))
  if (result.error) throw Error(result.error)
  return result.value
}
function point(x, y) {
  return typeof x === 'number' ? { x, y } : Array.isArray(x) ? { x: x[0], y: x[1] } : { x: x.x, y: x.y }
}
function polar(o, r, deg) {
  const p = point(o),
    t = (deg * Math.PI) / 180
  return point(p.x + r * Math.cos(t), p.y + r * Math.sin(t))
}
function cursor(...args) {
  call('cursor', null, point(...args))
}
function clear() {
  call('clear')
}
function get(id) {
  return new Shape(id)
}
function named(name) {
  return get(call('named', null, name))
}
function all() {
  return call('all').map(get)
}
function group(...arr) {
  return get(
    call(
      'group',
      null,
      arr.flat().map((n) => n.id),
    ),
  )
}
function link(a, side, b, to) {
  return get(call('link', null, a.id, side, b.id, to))
}
class Shape {
  constructor(id) {
    this.id = id
  }
  inspect() {
    return call('inspect', this.id)
  }
  get bounds() {
    return this.inspect().bounds
  }
  get width() {
    return this.bounds.width
  }
  get height() {
    return this.bounds.height
  }
  get center() {
    const b = this.bounds
    return point(b.x + b.width / 2, b.y + b.height / 2)
  }
  get top() {
    const p = this.center
    return point(p.x, p.y - this.height / 2)
  }
  get bottom() {
    const p = this.center
    return point(p.x, p.y + this.height / 2)
  }
  get left() {
    const p = this.center
    return point(p.x - this.width / 2, p.y)
  }
  get right() {
    const p = this.center
    return point(p.x + this.width / 2, p.y)
  }
  clone() {
    return get(call('clone', this.id))
  }
  do(op, ...args) {
    call(op, this.id, ...args)
    return this
  }
  at(...args) {
    return this.do('at', point(...args))
  }
  bind(target, relation = 'centerIn', gap = 12) {
    return this.do('bind', target.id, relation, gap)
  }
  stroke(color, width) {
    return this.style({ stroke: color, width })
  }
  fill(color) {
    return this.style({ fill: color })
  }
  ungroup() {
    return this.do('unbindGroup')
  }
}
for (const method of [
  'move',
  'rotate',
  'reflect',
  'scale',
  'remove',
  'detach',
  'style',
  'name',
  'reshape',
  'front',
  'back',
])
  Shape.prototype[method] = function (...args) {
    return this.do(method, ...args)
  }
for (const dir of ['rightOf', 'leftOf', 'above', 'below', 'centerIn'])
  Shape.prototype[dir] = function (target, gap = 12) {
    return this.do('place', target.id, dir, gap)
  }
for (const name of [
  'circle',
  'rect',
  'ellipse',
  'line',
  'polyline',
  'polygon',
  'path',
  'arc',
  'bezier',
  'text',
  'dot',
])
  globalThis[name] = (...args) => get(call('create', null, name === 'dot' ? 'point' : name, args))

function align(items, side = 'center') {
  const axis = ['top', 'bottom', 'middle'].includes(side) ? 'y' : 'x'
  if (!['top', 'bottom', 'left', 'right', 'middle', 'center'].includes(side))
    throw Error('Unknown alignment')
  const key = side === 'middle' ? 'center' : side,
    origin = items[0][key][axis]
  for (const obj of items.slice(1)) {
    const delta = origin - obj[key][axis]
    obj.move(axis === 'x' ? delta : 0, axis === 'y' ? delta : 0)
  }
  return items
}
function distribute(items, dir = 'horizontal', gap) {
  if (!['horizontal', 'vertical'].includes(dir)) throw Error('Expected horizontal or vertical')
  if (items.length < 2) return items
  const h = dir === 'horizontal',
    axis = h ? 'x' : 'y',
    size = h ? 'width' : 'height'
  const list = items.map((obj) => ({ obj, b: obj.bounds })).sort((a, b) => a.b[axis] - b.b[axis])
  let x = list[0].b[axis]
  const end = list.at(-1).b
  gap ??=
    (end[axis] + end[size] - x - list.reduce((s, item) => s + item.b[size], 0)) / (items.length - 1)
  for (const { obj, b } of list) {
    const delta = x - b[axis]
    if (delta) obj.move(h ? delta : 0, h ? 0 : delta)
    x += b[size] + gap
  }
  return items
}
