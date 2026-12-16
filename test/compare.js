import { getEncoding } from 'js-tiktoken'
import paper from 'paper'
import { Board } from '../src/board.js'
import assert from 'node:assert/strict'
const enc = getEncoding('o200k_base')
const ink = `const c=point(200,200)
for(let i=0;i<12;i++){
 const p=polar(c,150,i*30)
 line(c,p)
 circle(10).at(p)
}`
const paperSource = `const c=new Point(200,200)
for(let i=0;i<12;i++){
 const p=c.add(new Point({length:150,angle:i*30}))
 new Path.Line(c,p)
 new Path.Circle(p,10)
}`
// Count just the marks in each case. All three inherit the same drawing style.
const svg = Array.from({ length: 12 }, (_, i) => {
  const x = +(200 + 150 * Math.cos((i * Math.PI) / 6)).toFixed(2)
  const y = +(200 + 150 * Math.sin((i * Math.PI) / 6)).toFixed(2)
  return (
    '<line x1="200" y1="200" x2="' +
    x +
    '" y2="' +
    y +
    '"/>\n<circle cx="' +
    x +
    '" cy="' +
    y +
    '" r="10"/>'
  )
}).join('\n')
const b = new Board(':memory:')
b.execute(ink)
paper.setup(new paper.Size(400, 400))
const { Point, Path } = paper
const c = new Point(200, 200)
for (let i = 0; i < 12; i++) {
  const p = c.add(new Point({ length: 150, angle: i * 30 }))
  new Path.Line(c, p)
  new Path.Circle(p, 10)
}
const nodes = b.inspect().objects
const circles = [...svg.matchAll(/<circle cx="([^"]+)" cy="([^"]+)"/g)]
assert.equal(nodes.length, 24)
assert.equal(paper.project.activeLayer.children.length, 24)
assert.equal(circles.length, 12)
for (let i = 0; i < 12; i++) {
  const { x, y } = nodes[2 * i].geometry.points[1]
  const p = paper.project.activeLayer.children[2 * i + 1].position
  assert.ok(Math.hypot(x - p.x, y - p.y) < 0.001)
  assert.ok(Math.hypot(x - circles[i][1], y - circles[i][2]) < 0.01)
}
for (const [format, code] of Object.entries({ ink, paper: paperSource, svg }))
  console.log(format, enc.encode(code).length, 'tokens')
const times = []
for (let i = 0; i < 31; i++) {
  const t = performance.now()
  b.execute('clear();' + ink)
  const committed = performance.now()
  b.observe()
  times.push([committed - t, performance.now() - committed])
}
for (const [i, k] of ['execute', 'observe'].entries())
  console.log(
    k,
    times
      .map((t) => t[i])
      .sort((a, b) => a - b)[15]
      .toFixed(2),
    'ms median',
  )
b.close()
