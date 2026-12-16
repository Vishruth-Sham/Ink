import { spawnSync } from 'node:child_process'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Board } from '../src/board.js'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const board = (t) => {
  const b = new Board(':memory:')
  t.after(() => b.close())
  return b
}
test('placement, anchors, plain JS and static references', (t) => {
  const b = board(t)
  const r = b.execute(`
 const a=circle(40).at(100,100),b=rect(120,60).at(400,100)
 line(a.right,b.left)
 text("Hello").above(a)
 function marks(n){for(let i=0;i<n;i++)if(i%2===0)dot().at(polar(a.center,80,i*45))}
 marks(6)
 a.move(15,20)`)
  assert.equal(r.created.length, 7)
  assert.equal(r.bounds.i1.x, 75)
  assert.deepEqual(b.state().nodes.i3.geometry.points, [
    { x: 140, y: 100 },
    { x: 340, y: 100 },
  ])
  assert.equal(r.bounds.i4.y + r.bounds.i4.height, 48)
})
test('live links and labels propagate across human and agent edits, detach on drag', (t) => {
  const b = board(t)
  b.execute(
    'const a=rect(80,50).name("A"),b=circle(20).bind(a,"rightOf",30);link(a,"right",b,"left");text("A").bind(a)',
  )
  const r = b.human('draw', [['move', 'i1', 20, 30]], 1)
  assert.deepEqual(r.modified, ['i1', 'i2', 'i3', 'i4'])
  assert.deepEqual(b.state().nodes.i3.geometry.points, [
    { x: 60, y: 30 },
    { x: 90, y: 30 },
  ])
  b.human('draw', [['move', 'i4', 3, 4]], 2)
  b.execute('named("A").move(90,80)')
  const n = b.state().nodes
  assert.equal(n.i4.matrix[4], 23)
  assert.equal(n.i4.modifiedBy, 'human')
  assert.equal(n.i4.author, 'agent')
  assert.equal(n.i2.matrix[4], 200)
  b.execute('get("i1").remove()')
  assert.equal(b.state().nodes.i2.binding, undefined)
  assert.equal(b.state().nodes.i3.binding, undefined)
})
test('cycle, stale revision and program errors roll back the whole batch', (t) => {
  const b = board(t)
  b.execute('circle(3);circle(5)')
  const s = b.state()
  assert.throws(() => b.execute('circle(1)', 0), /Stale/)
  for (const src of [
    'get("i1").bind(get("i2"));get("i2").bind(get("i1"))',
    'clear();throw Error("oops")',
    'circle(-2)',
    'circle(1);get("bad").move(3,2)',
    'path("M garbage")',
    'rect(1,1).fill("url(x)")',
    'process.exit()',
    'fetch("/")',
    'require("fs")',
    'while(true){}',
  ]) {
    assert.throws(() => b.execute(src), undefined, src)
    assert.deepEqual(b.state(), s)
  }
  assert.equal(b.changes().length, 1)
  assert.equal(b.execute('circle(1)').created[0], 'i3')
})
test('nested groups, clone, transforms, stable ids and ungroup', (t) => {
  const b = board(t)
  b.execute(
    'const g=group(circle(10),rect(10,20).at(25,0));g.clone().move(100,0).rotate(90).reflect("y").scale(2)',
  )
  const n = b.state().nodes
  assert.deepEqual(n.i3.children, ['i1', 'i2'])
  assert.deepEqual(n.i6.children, ['i4', 'i5'])
  assert.equal(n.i6.bounds.height, 80)
  assert.equal(n.i3.bounds.width, 40)
  b.execute('get("i3").ungroup();get("i6").remove()')
  assert.deepEqual(b.state().order, ['i1', 'i2'])
})
test('align and distribute use bounds and gaps', (t) => {
  const b = board(t)
  b.execute(
    'const list=[circle(10),rect(40,20).at(50,8),circle(10).at(200,6)];align(list,"middle");distribute(list)',
  )
  assert.deepEqual(b.state().nodes.i2.bounds, { x: 80, y: -10, width: 40, height: 20 })
})
test('undo and redo preserve unrelated stamps, never recycle ids and branch safely', (t) => {
  const b = board(t)
  b.execute('circle(5)')
  b.execute('rect(8,8)')
  b.execute('get("i1").move(1,2)')
  b.undo()
  b.undo()
  assert.equal(b.state().nodes.i1.modified, 4)
  b.redo()
  b.redo()
  assert.equal(b.state().nodes.i1.bounds.x, -4)
  b.undo()
  b.undo()
  assert.deepEqual(b.execute('dot()').created, ['i3'])
  assert.throws(() => b.redo(), /Nothing/)
  assert.equal(b.event(1).program, 'circle(5)')
  assert.equal(b.changes(9).length, 1)
})
test('observe crop and query regions, safe SVG text and curves', (t) => {
  const b = board(t)
  b.execute(
    'ellipse(10,20).rotate(90);bezier([50,50],[60,100],[70,50]);arc([200,200],10,0,180);text("<script>&").at(300,100)',
  )
  const region = { x: 0, y: 0, width: 30, height: 30 }
  assert.deepEqual(
    b.query(region).objects.map((o) => o.id),
    ['i1'],
  )
  assert.equal(b.state().nodes.i2.bounds.height, 25)
  assert.equal(b.observe(region).readUInt32BE(16), 60)
  assert.match(b.observe(undefined, false), /&lt;script&gt;&amp;/)
})
test('two clients share objects, selection, independent cursors and persistent history', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'ink-')),
    file = join(dir, 'board.db')
  const a = new Board(file),
    b = new Board(file)
  t.after(() => {
    a.close()
    b.close()
    rmSync(dir, { recursive: true })
  })
  a.human(
    'draw',
    [
      ['create', null, 'rect', [20, 20]],
      ['at', '$', [40, 40]],
    ],
    0,
  )
  a.view({ cursor: [90, 80], viewport: { x: 0, y: 0, width: 500, height: 300 }, selection: ['i1'] })
  b.execute('get("i1").move(30,0);cursor(5,6)', 1)
  assert.deepEqual(a.spatial().cursors, { human: { x: 90, y: 80 }, agent: { x: 5, y: 6 } })
  assert.deepEqual(b.spatial().selection, ['i1'])
  assert.equal(a.state().nodes.i1.author, 'human')
  assert.equal(a.state().nodes.i1.modifiedBy, 'agent')
  assert.throws(() => a.human('draw', [['remove', 'i1']], 1), /Stale/)
  const c = new Board(file)
  t.after(() => c.close())
  assert.deepEqual(
    c.changes(0).map((e) => e.actor),
    ['human', 'agent'],
  )
  assert.equal(c.undo().revision, 3)
  assert.equal(a.state().nodes.i1.bounds.x, 30)
})
test('system correction preserves every unrelated object', (t) => {
  const b = board(t),
    src = (n) => readFileSync('examples/' + n + '.js', 'utf8')
  b.execute(src('parts') + '\n' + src('system'))
  const r = b.execute(src('fix'))
  assert.deepEqual(r.created, [])
  assert.deepEqual(r.modified, ['i39', 'i41'])
  assert.equal(b.state().nodes.i39.bounds.y, 186)
})
test('CLI compact results, named lookup, PNG crop and revision guards', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'ink-cli-'))
  t.after(() => rmSync(dir, { recursive: true }))
  const cli = (...args) =>
    spawnSync(process.execPath, ['src/cli.js', ...args], {
      encoding: 'utf8',
      env: { ...process.env, INK_DB: join(dir, 'db'), INK_REV: '0' },
    })
  const first = cli('--brief', 'eval', 'circle(9).name("hub")')
  assert.equal(JSON.parse(first.stdout).created, 1)
  assert.equal(JSON.parse(cli('list', 'hub').stdout).objects[0].id, 'i1')
  const png = join(dir, 'crop.png')
  assert.equal(JSON.parse(cli('observe', png, '0', '0', '50', '35').stdout).region.height, 35)
  assert.equal(readFileSync(png).readUInt32BE(16), 100)
  const stale = cli('eval', 'clear()')
  assert.equal(stale.status, 1)
  assert.match(JSON.parse(stale.stderr).error, /Stale/)
})
