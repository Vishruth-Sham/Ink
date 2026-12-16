// A road bicycle in side elevation. Units are in drawing space.
const dark = '#172443',
  blue = '#335ef6',
  hot = '#ff5c2c',
  metal = '#8899b5',
  white = '#ffffff'
const rear = [160, 273],
  front = [630, 273],
  crank = [345, 298],
  seat = [286, 116],
  head = [504, 105],
  fork = [520, 152]
const rod = (a, b, w = 6, c = blue) => line(a, b).stroke(c, w)
const disc = (p, r, c = dark) => circle(r).at(p).stroke('none').fill(c)
const ring = (p, r, w, c = dark) => circle(r).at(p).stroke(c, w)
const tube = (a, b, w) => {
  rod(a, b, w + 2, dark)
  rod(a, b, w)
}
// Short contact shadows, rim pinstripes, crossed spokes and valves.
for (const x of [160, 630]) {
  ellipse(106, 4).at(x, 418).stroke('none').fill('#e7ebf6')
  const o = point(x, 273),
    parts = []
  for (let i = 0; i < 32; i++) {
    const t = i * 11.25
    parts.push(rod(polar(o, 10, t + (i % 2 ? 37 : -37)), polar(o, 132, t), 1.1, metal))
  }
  parts.push(ring(o, 139, 12), ring(o, 136, 2.5, '#ebb97c'), ring(o, 130, 4), ring(o, 127, 1.2, metal))
  for (const t of [25, 205]) {
    parts.push(arc(o, 131, t, t + 13).stroke(white, 2.5))
    parts.push(arc(o, 131, t + 15, t + 19).stroke(hot, 2.5))
  }
  parts.push(rod(polar(o, 128, 90), polar(o, 119, 90), 3, dark), disc(o, 11), disc(o, 7, metal))
  group(parts).name(x === 160 ? 'rear wheel' : 'front wheel')
}
rod(crank, [309, 254], 8, dark)
rod([296, 254], [321, 254], 6, dark)
rod([267, 56], seat, 11, dark)
rod([269, 64], [281, 102], 5, metal)
path('M213 42 Q217 35 241 39 Q268 44 311 43 Q333 41 329 49 Q326 54 294 54 L261 62 Q232 65 213 48Z')
  .fill(dark)
  .stroke(dark)
bezier([226, 48], [244, 60], [263, 54]).stroke(hot, 3)
// Brake housing and wrapped drop bars.
path('M289 106 L468 92 Q520 90 562 61 Q592 37 556 32 Q518 27 519 86').stroke(dark, 2)
path('M491 68 L484 45 L551 39').stroke(dark, 12)
path('M545 39 C614 29 602 94 571 97 L550 99').stroke(dark, 14)
path('M552 39 C611 33 598 94 571 97 L550 99').stroke(hot, 11)
for (let i = 0; i < 5; i++) rod([555 + 5 * i, 93 - i], [558 + 5 * i, 104 - i], 1.5, '#bb3821')
path('M574 44 Q588 22 594 33 L600 46 L590 61Z').fill(dark).stroke(dark)
bezier([595, 45], [611, 71], [606, 83]).stroke(dark, 5)
rod([491, 68], head, 12, dark)
tube(rear, crank, 8)
tube(rear, seat, 7)
tube(seat, head, 14)
tube(crank, fork, 18)
tube(seat, crank, 15)
path('M520 152 Q596 277 630 273').stroke(dark, 14)
path('M520 152 Q596 277 630 273').stroke(blue, 10)
tube([499, 90], fork, 19)
rod([502, 97], [507, 112], 19, hot)
rod([292, 134], [297, 149], 15, hot)
rod([298, 154], [299, 158], 15, white)
rod([285, 109], [287, 116], 20, dark)
for (let i = 0; i < 3; i++) rod([425 + i * 11, 220 - i * 9.2], [435 + i * 11, 234 - i * 9.2], 5, white)
disc(front, 6)
disc(front, 2, white)
for (const r of [18, 13, 8]) ring(rear, r, 3, dark)
disc(rear, 5, hot)
path('M160 255 L345 260 A38 38 0 1 1 345 336 L160 291 A18 18 0 1 1 160 255Z').stroke(dark, 3)
ring(crank, 34, 7)
ring(crank, 29, 2)
for (let i = 0; i < 5; i++) rod(crank, polar(point(crank), 29, i * 72), 7, dark)
disc(crank, 12)
rod(crank, [381, 342], 10, dark)
disc(crank, 5, white)
rod([367, 342], [394, 342], 7, dark)
rod([371, 342], [390, 342], 2, hot)
cursor(695, 89)
