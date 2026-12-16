const columns = [3, 6, 5, 2].map((count, i) =>
  Array.from({ length: count }, (_, j) => point(100 + 175 * i, 260 + (j - (count - 1) / 2) * 64)),
)
const colors = ['#06877b', '#3658ce', '#3658ce', '#e35a26']
for (let i = 1; i < columns.length; i++) {
  for (const a of columns[i - 1]) for (const b of columns[i]) line(a, b).stroke('#a0b2cf', 1.4)
}
for (const [i, column] of columns.entries()) {
  text(['Input', 'Hidden 1', 'Hidden 2', 'Output'][i], 17, 600).at(column[0].x, 34).fill(colors[i])
  for (const p of column) {
    circle(19).at(p).fill('white').stroke(colors[i], 2.5)
    dot(7).at(p).fill(colors[i])
  }
}
arrow(
  [
    [10, 260],
    [74, 260],
  ],
  colors[0],
)
for (const p of columns[3])
  arrow(
    [
      [p.x + 26, p.y],
      [p.x + 80, p.y],
    ],
    colors[3],
  )
