import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { Scene } from './scene.js'
import { execute } from './sandbox.js'
import { check, anchor, point, box, pos } from './geometry.js'
import { frame, render } from './render.js'

function diff(prev, next) {
  const created = [],
    modified = [],
    removed = [],
    bounds = {}
  const reorder = prev.order.filter((id) => next.nodes[id]),
    after = next.order.filter((id) => prev.nodes[id])
  const moved = new Set(after.filter((id, i) => id !== reorder[i]))
  for (const id of next.order) {
    const n = next.nodes[id],
      old = prev.nodes[id]
    // A historic snapshot can contain older audit stamps on otherwise unchanged objects.
    if (old) {
      n.modified = old.modified
      n.modifiedBy = old.modifiedBy
    }
    if (old && isDeepStrictEqual(old, n) && !moved.has(id)) continue
    if (old) modified.push(id)
    else created.push(id)
    bounds[id] = n.bounds
  }
  for (const id of prev.order) if (!next.nodes[id]) removed.push(id)
  return { created, modified, removed, bounds }
}

export class Board {
  constructor(file = process.env.INK_DB || '.ink/board.sqlite') {
    mkdirSync(dirname(file), { recursive: true })
    this.db = new DatabaseSync(file)
    this.db.exec(`PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT);
 CREATE TABLE IF NOT EXISTS history (revision INTEGER PRIMARY KEY, event TEXT, program TEXT, before TEXT, after TEXT);`)
  }
  close() {
    this.db.close()
  }
  read(key, fallback = null) {
    const row = this.db.prepare('SELECT value FROM kv WHERE key=?').get(key)
    return row ? JSON.parse(row.value) : fallback
  }
  write(k, v) {
    this.db.prepare('INSERT OR REPLACE INTO kv VALUES(?,?)').run(k, JSON.stringify(v))
  }
  state() {
    return this.read('scene', { revision: 0, next: 1, order: [], nodes: {} })
  }
  event(revision) {
    const row = this.db.prepare('SELECT event,program FROM history WHERE revision=?').get(revision)
    check(row, 'No such revision')
    return { ...JSON.parse(row.event), program: row.program }
  }
  changes(since = 0, limit = -1) {
    return this.db
      .prepare('SELECT event FROM history WHERE revision>? ORDER BY revision LIMIT ?')
      .all(since, limit)
      .map((r) => JSON.parse(r.event))
  }
  view({ cursor, viewport, selection, fitted }) {
    const { x, y, width, height } = viewport
    check(
      Array.isArray(selection) &&
        selection.length <= 5000 &&
        selection.every((id) => typeof id === 'string' && /^i\d+$/.test(id)),
    )
    this.write('human', {
      fitted: !!fitted,
      cursor: cursor ? point(cursor) : null,
      viewport: box(x, y, pos(width), pos(height)),
      selection,
    })
  }
  spatial(s = this.state()) {
    const human = this.read('human', {}),
      last = this.read('agent')
    const activity = this.read('activity')
    return {
      running: activity?.running && Date.now() - activity.at < 3000,
      failed: activity?.failed && Date.now() - activity.at < 3500,
      revision: s.revision,
      fitted: human.fitted,
      viewport: human.viewport ?? null,
      selection: human.selection?.filter((id) => s.nodes[id]) ?? [],
      cursors: { human: human.cursor ?? null, agent: last?.cursor ?? null },
      agentAt: last?.at ?? null,
      frame: frame(Object.values(s.nodes)),
      count: s.order.length,
      undo: !!this.read('undo', []).length,
      redo: !!this.read('redo', []).length,
    }
  }
  inspect(ids = [], s = this.state()) {
    const scene = new Scene(s)
    return { revision: s.revision, objects: (ids.length ? ids : s.order).map((id) => scene.get(id)) }
  }
  query({ x, y, width, height }) {
    box(x, y, pos(width), pos(height))
    const result = this.inspect()
    result.objects = result.objects.filter(
      ({ bounds: b }) =>
        b.x <= x + width && b.y <= y + height && b.x + b.width >= x && b.y + b.height >= y,
    )
    return result
  }
  capture(region, png = true) {
    const { revision, objects } = this.inspect()
    region ??= frame(objects)
    return { revision, region, bytes: render(objects, region, png) }
  }
  observe(region, png = true) {
    return this.capture(region, png).bytes
  }
  execute(source, revision) {
    this.write('activity', { running: true, at: Date.now() })
    try {
      const event = this.commit('execute', 'agent', source, revision)
      this.write('activity', {})
      return event
    } catch (e) {
      this.write('activity', { failed: true, at: Date.now() })
      throw e
    }
  }
  undo(revision) {
    return this.commit('undo', 'agent', null, revision)
  }
  redo(revision) {
    return this.commit('redo', 'agent', null, revision)
  }
  human(action, body, revision) {
    check(
      ['draw', 'undo', 'redo'].includes(action) && Number.isInteger(revision),
      'Missing action or revision',
    )
    return this.commit(action, 'human', body, revision)
  }
  commit(action, actor, input, expected) {
    this.db.exec('BEGIN IMMEDIATE')
    try {
      const old = this.state(),
        revision = old.revision + 1
      check(expected === undefined || expected === old.revision, 'Stale revision. Inspect and retry.')
      const undo = this.read('undo', []),
        redo = this.read('redo', [])
      let next = structuredClone(old),
        cursor,
        target
      if (action === 'undo' || action === 'redo') {
        const back = action === 'undo'
        target = (back ? undo : redo).pop()
        check(target, 'Nothing to ' + action)
        const row = this.db.prepare('SELECT before,after FROM history WHERE revision=?').get(target)
        next = JSON.parse(back ? row.before : row.after)
        next.next = old.next
        ;(back ? redo : undo).push(target)
      } else {
        const scene = new Scene(next, actor)
        if (actor === 'agent') execute(scene, input)
        else {
          check(Array.isArray(input) && input.length <= 10000)
          let last
          for (const [op, id, ...args] of input) {
            check(typeof op === 'string')
            const ref = id === '$' ? last : id
            last = scene.call(op, ref, ...args)
          }
        }
        scene.settle()
        cursor = scene.cursor
        undo.push(revision)
        redo.length = 0
      }
      // Normalize optional fields exactly as persisted.
      const serialized = JSON.stringify(next)
      check(serialized.length <= 8000000, 'Board exceeds 8 MB')
      next = JSON.parse(serialized)
      const delta = diff(old, next)
      const touched = [...delta.created, ...delta.modified]
      if (actor === 'agent') {
        if (!cursor && touched.length) cursor = anchor(next.nodes[touched.at(-1)].bounds)
        this.write('agent', { cursor: cursor ?? null, at: Date.now() })
      }
      if (!touched.length && !delta.removed.length) {
        this.db.exec('COMMIT')
        return { revision: old.revision, ...delta }
      }
      next.revision = revision
      for (const id of touched) {
        next.nodes[id].modified = revision
        next.nodes[id].modifiedBy = actor
      }
      const event = { revision, actor, action, target, at: new Date().toISOString(), ...delta }
      this.db
        .prepare('INSERT INTO history VALUES(?,?,?,?,?)')
        .run(
          revision,
          JSON.stringify(event),
          action === 'execute' ? input : null,
          JSON.stringify(old),
          JSON.stringify(next),
        )
      this.write('scene', next)
      this.write('undo', undo)
      this.write('redo', redo)
      this.db.exec('COMMIT')
      return event
    } catch (e) {
      this.db.exec('ROLLBACK')
      throw e
    }
  }
}
