// Two counter-rotating families of petals.
const origin = point(0, 0)
for (let j = 0; j < 3; j++) {
  const [n, r, c] = [
    [84, 265, '#2936a7'],
    [60, 184, '#138e99'],
    [36, 106, '#f15530'],
  ][j]
  circle(r).fill('white').stroke(c, 1.5)
  for (let i = 0; i < n; i++) {
    const a = (i * 360) / n
    const p = (t) => polar(origin, r, t + a)
    bezier(p(0), p(92), p(126), p(218)).stroke(c, 1.15).style({ opacity: 0.8 })
  }
}
for (let i = 0; i < 84; i++)
  dot(i % 7 ? 1.6 : 3.5)
    .at(polar(origin, 277, (360 * i) / 84))
    .fill('#2936a7')
circle(34).stroke('#f15530', 3).fill('white')
circle(25).stroke('none').fill('#f15530')
