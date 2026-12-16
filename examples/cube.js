// Two-point perspective, using projections of eight vertices.
const v = (x, y, z) => {
  const u = 0.8 * x - 0.6 * z,
    d = 4 + 0.6 * x + 0.8 * z
  return point(300 + (614 * u) / d, -50 + (614 * (y + 1.8)) / d)
}
const [a, b, c, d, e, f, g, h] = [
  [-1, -1, -1],
  [1, -1, -1],
  [1, -1, 1],
  [-1, -1, 1],
  [-1, 1, -1],
  [1, 1, -1],
  [1, 1, 1],
  [-1, 1, 1],
].map((p) => v(...p))
for (const [pts, col] of [
  [[a, b, c, d], '#ebf5ff'],
  [[a, d, h, e], '#abcafa'],
  [[a, b, f, e], '#5889e5'],
])
  polygon(pts).fill(col).stroke('#152e65', 2.8)
for (const p of [c, f, h])
  line(g, p)
    .stroke('#25458a', 1.6)
    .style({ dash: [6, 6] })
for (const p of [a, b, c, d, e, f, h]) dot(4).at(p).fill('#152e65')
