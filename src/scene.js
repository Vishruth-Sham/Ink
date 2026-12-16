import {
  anchor,
  around,
  bounds,
  check,
  geometry,
  identity,
  multiply,
  num,
  point,
  str,
  style,
  translation,
  union,
} from './geometry.js'

function placement(b, other, side, gap = 12) {
  const pair = {
    rightOf: ['left', 'right', 1, 0],
    leftOf: ['right', 'left', -1, 0],
    above: ['bottom', 'top', 0, -1],
    below: ['top', 'bottom', 0, 1],
    centerIn: ['center', 'center', 0, 0],
  }
  check(Object.hasOwn(pair, side), 'Invalid placement')
  const [s, t, x, y] = pair[side],
    a = anchor(b, s),
    z = anchor(other, t)
  return translation(z.x - a.x + x * num(gap), z.y - a.y + y * gap)
}

export class Scene {
  constructor(state, actor) {
    this.state = state
    this.nodes = state.nodes
    this.actor = actor
    this.cursor = null
    this.derived = new Set(Object.values(this.nodes).filter((n) => n.children || n.binding))
    this.budget = 100000
  }
  spend(cost = 1) {
    check((this.budget -= cost) >= 0, 'Drawing operation budget exceeded')
  }
  get(id) {
    check(typeof id === 'string' && Object.hasOwn(this.nodes, id), 'Unknown object ' + id)
    return this.nodes[id]
  }
  add(type, props) {
    check(this.state.order.length < 5000, 'Scene limit of 5000 objects')
    const id = 'i' + this.state.next++
    const ink = '#202634',
      solid = ['text', 'point'].includes(type)
    const n = {
      id,
      type,
      author: this.actor,
      created: this.state.revision + 1,
      matrix: identity,
      style: { fill: solid ? ink : 'none', stroke: solid ? 'none' : ink, width: 2 },
      ...props,
    }
    this.nodes[id] = n
    this.state.order.push(id)
    if (n.children || n.binding) this.derived.add(n)
    if (!n.children) n.bounds = bounds(n)
    this.dirty = true
    return n
  }
  apply(n, m) {
    this.spend()
    if (n.children) {
      for (const id of n.children) this.apply(this.get(id), m)
    } else {
      n.matrix = multiply(m, n.matrix)
      n.bounds = bounds(n)
    }
    this.dirty = true
  }
  // Group bounds and live relationships share one dependency graph.
  settle() {
    if (!this.dirty) return
    const visiting = new Set(),
      done = new Set()
    const visit = (n) => {
      if (done.has(n) || !this.derived.has(n)) return n.bounds
      this.spend()
      check(!visiting.has(n), 'Relationship cycle')
      visiting.add(n)
      if (n.children) n.bounds = union(n.children.map((id) => visit(this.get(id))))
      else if (n.binding) {
        const r = n.binding
        if (r.kind === 'link') {
          n.geometry = geometry(
            'line',
            r.ends.map(([id, side]) => anchor(visit(this.get(id)), side)),
          )
          n.matrix = identity
          n.bounds = bounds(n)
        } else this.apply(n, placement(n.bounds, visit(this.get(r.target)), r.kind, r.gap))
      }
      visiting.delete(n)
      done.add(n)
      return n.bounds
    }
    for (const n of this.derived) visit(n)
    this.dirty = false
  }
  detach(n) {
    delete n.binding
    if (!n.children) this.derived.delete(n)
  }
  remove(n) {
    this.spend(this.derived.size)
    if (n.children) for (const id of [...n.children]) this.remove(this.get(id))
    if (!this.nodes[n.id]) return
    this.derived.delete(n)
    delete this.nodes[n.id]
    this.state.order.splice(this.state.order.indexOf(n.id), 1)
    for (const o of [...this.derived]) {
      const r = o.binding
      if (r?.target === n.id || r?.ends?.some(([id]) => id === n.id)) this.detach(o)
      if (o.children?.includes(n.id)) {
        o.children = o.children.filter((id) => id !== n.id)
        if (!o.children.length) this.remove(o)
      }
    }
    this.dirty = true
  }
  clone(root) {
    const ids = new Map()
    const copy = (n) => {
      this.spend()
      const children = n.children?.map((id) => copy(this.get(id)))
      const { geometry, style, matrix, binding } = structuredClone(n)
      const out = this.add(n.type, {
        geometry,
        style,
        matrix,
        ...(children && { children }),
        ...(binding && { binding }),
      })
      ids.set(n.id, out.id)
      return out.id
    }
    const result = copy(root)
    for (const id of ids.values()) {
      const n = this.get(id),
        r = n.binding
      if (r?.ends && r.ends.every(([k]) => ids.has(k))) r.ends = r.ends.map(([k, s]) => [ids.get(k), s])
      else if (r && ids.has(r.target)) r.target = ids.get(r.target)
      else if (r) this.detach(n)
    }
    return result
  }
  // Both the guest and the direct manipulation UI use this allowlist.
  call(op, id, ...args) {
    this.spend()
    const [a, b, c, d] = args
    if (op === 'create') return this.add(a, { geometry: geometry(a, b) }).id
    if (op === 'cursor') {
      this.cursor = point(a)
      return
    }
    if (op === 'clear') {
      this.state.nodes = this.nodes = {}
      this.derived.clear()
      this.state.order = []
      return
    }
    if (op === 'group') {
      check(Array.isArray(a) && a.length && new Set(a).size === a.length, 'Expected distinct objects')
      const grouped = new Set([...this.derived].flatMap((n) => n.children ?? []))
      for (const k of a) {
        this.get(k)
        check(!grouped.has(k), 'Object already grouped')
      }
      return this.add('group', { children: a }).id
    }
    if (op === 'link') {
      const n = this.add('line', {
        geometry: geometry('line', [
          [0, 0],
          [0, 0],
        ]),
      })
      n.binding = {
        kind: 'link',
        ends: [
          [a, b],
          [c, d],
        ],
      }
      this.derived.add(n)
      return n.id
    }
    if (op === 'named') {
      const matches = this.state.order.filter((k) => this.nodes[k].name === a)
      check(matches.length === 1, 'Expected one object named ' + a + ', found ' + matches.length)
      return matches[0]
    }
    if (op === 'all') return [...this.state.order]
    const n = this.get(id)
    if (op === 'style') {
      const patch = style(a)
      const paint = (o) => {
        this.spend()
        Object.assign(o.style, patch)
        o.children?.forEach((k) => paint(this.get(k)))
      }
      paint(n)
      return id
    }
    if (op === 'name') {
      n.name = str(a, 128)
      return id
    }
    this.settle()
    switch (op) {
      case 'inspect':
        return n
      case 'clone':
        return this.clone(n)
      case 'remove':
        this.remove(n)
        return
      case 'detach':
        this.detach(n)
        break
      case 'unbindGroup': {
        check(n.children, 'Expected group')
        delete n.children
        this.remove(n)
        return
      }
      case 'reshape': {
        const g = geometry(n.type, args)
        this.detach(n)
        n.geometry = g
        n.bounds = bounds(n)
        this.dirty = true
        break
      }
      case 'front':
      case 'back': {
        const nested = new Set()
        const collect = (o) => {
          nested.add(o.id)
          o.children?.forEach((i) => collect(this.get(i)))
        }
        collect(n)
        const yes = this.state.order.filter((i) => nested.has(i)),
          no = this.state.order.filter((i) => !nested.has(i))
        this.state.order = op === 'front' ? [...no, ...yes] : [...yes, ...no]
        break
      }
      case 'bind':
      case 'place': {
        check(!n.children || op === 'place', 'Only leaf objects can follow a target')
        const m = placement(n.bounds, this.get(a).bounds, b, c)
        this.detach(n)
        if (op === 'bind') {
          n.binding = { target: a, kind: b, gap: c ?? 12 }
          this.derived.add(n)
        }
        this.apply(n, m)
        break
      }
      case 'move':
      case 'at':
      case 'rotate':
      case 'scale':
      case 'reflect': {
        const p = anchor(n.bounds)
        let m
        if (op === 'at') {
          const q = point(a)
          m = translation(q.x - p.x, q.y - p.y)
        } else if (op === 'move') m = translation(a, b)
        else if (op === 'rotate') {
          const rad = (num(a) * Math.PI) / 180,
            C = Math.cos(rad),
            S = Math.sin(rad)
          m = around(b ? point(b) : p, [C, S, -S, C, 0, 0])
        } else if (op === 'reflect') {
          check(a === 'x' || a === 'y', 'Expected x or y axis')
          m = around(b ? point(b) : p, a === 'x' ? [1, 0, 0, -1, 0, 0] : [-1, 0, 0, 1, 0, 0])
        } else {
          check(num(a) !== 0 && num(b ?? a) !== 0, 'Scale cannot be zero')
          m = around(c ? point(c) : p, [a, 0, 0, b ?? a, 0, 0])
        }
        this.detach(n)
        this.apply(n, m)
        break
      }
      default:
        throw Error('Unknown operation ' + op)
    }
    return id
  }
}
