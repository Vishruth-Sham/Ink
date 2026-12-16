// After the public-domain duck–rabbit, see docs/report.md.
const black = '#322f32'
const trace = (d, w = 2) => path(d).stroke(black, w)
trace(
  'M237 245 Q224 218 213 188 Q136 195 91 192 L59 196 Q47 184 30 170 Q21 162 42 161 Q82 157 142 144 Q85 134 18 143 Q6 144 17 131 L46 99 Q52 96 73 100 Q188 113 222 101 Q237 58 295 39 Q352 11 400 38 Q486 80 463 115 Q476 145 421 190 Q392 207 405 232',
  2.2,
)
trace(
  'M17 139 Q92 124 147 144 Q207 151 307 120 M31 167 Q177 151 259 139 M227 101 Q266 120 304 115 M299 111 Q325 65 366 99 Q335 139 319 119Z',
)
trace(
  'M292 106 Q327 58 372 96 M303 117 Q331 136 355 114 M124 146 Q180 154 242 134 M454 109 Q469 108 464 117',
  1.4,
)
ellipse(19, 16).at(332, 102).fill(black).stroke('none')
ellipse(4, 3).at(325, 96).fill('white').stroke('none')
let seed = 17
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
function hatch(x, y, w, dy, opacity) {
  let s = ''
  for (let i = 0; i < w;) {
    const l = Math.min(w - i, rand() * 21 + 3),
      j = rand() * 2 - 1
    s +=
      'M' +
      (x + i) +
      ' ' +
      (y + (dy * i) / w + j) +
      'q' +
      l / 2 +
      ' ' +
      (j + (dy * l) / (2 * w)) +
      ' ' +
      l +
      ' ' +
      (dy * l) / w
    i += l + rand() * 3
  }
  if (s) trace(s, 0.6 + rand() * 0.95).style({ opacity })
}
for (let y = 30; y < 310; y += 1.75) {
  const r = Math.sqrt(Math.max(0, 1 - ((y - 120) / 91) ** 2))
  const start = y < 119 ? 344 - 117 * r : 213 + 0.22 * (y - 120)
  const end = y < 191 ? 340 + 124 * r : 399 + Math.max(0, 211 - y)
  for (let x = start; x < end; x += 17 + rand() * 8) {
    const glow = Math.min(Math.hypot(x - 288, y - 59), Math.hypot(x - 416, y - 109))
    if (Math.hypot(x - 330, y - 103) < 28 || glow < 18) continue
    const alpha = Math.min(0.95, Math.max(0.08, (glow - 12) / 50), Math.max(0.08, (288 - y) / 85))
    hatch(x, y, Math.min(19 + rand() * 10, end - x), Math.sin(y / 55) * 3 - 1 + rand() * 4 - 2, alpha)
  }
}
for (let i = 0; i < 21; i++) {
  hatch(50 - i * 1.5, 100 + i * 2, 179 + i * 1.5, 5, i / 25 + 0.12)
  hatch(34 + i * 1.4, 166 + i * 1.5, 193 - i * 1.3, -11, 0.36 + rand() * 0.5)
}
