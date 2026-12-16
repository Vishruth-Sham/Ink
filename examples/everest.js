// First light • Everest, Himalayan spring
// Ink artboard, 1600 × 900. One group so the whole painting can be lifted.
const layers = []
let seed = 92754
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const pick = (a) => a[Math.floor(rnd() * a.length)]
const pair = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const ink = (o, c, alpha = 1) => {
  o.style({ fill: c, stroke: 'none', opacity: alpha })
  layers.push(o)
  return o
}
const paint = (d, c, a) => ink(path(d), c, a)
const shape = (p, c, a) =>
  ink(polygon(p.map(([x, y]) => [Math.min(1600, Math.max(x, 0)), Math.min(900, Math.max(0, y))])), c, a)
const spot = (x, y, r, c, a) => ink(circle(r).at(x, y), c, a)
function stroke(d, c, w = 1, a = 1) {
  const s = path(d).stroke(c, w).style({ opacity: a })
  layers.push(s)
  return s
}
function blend(a, b, t) {
  const rgb = (c) =>
    c
      .slice(1)
      .match(/../g)
      .map((v) => parseInt(v, 16))
  return (
    '#' +
    pair(rgb(a), rgb(b), t)
      .map((v) => Math.round(v).toString(16).padStart(2, '0'))
      .join('')
  )
}
function wash(y1, y2, c, d) {
  for (let y = y1; y < y2; y += 3) ink(rect(1600, 4).at(800, y + 2), blend(c, d, (y - y1) / (y2 - y1)))
}
wash(0, 150, '#142964', '#4663b5')
wash(150, 273, '#4663b5', '#9289d2')
wash(273, 369, '#9289d2', '#ff9aa1')
wash(369, 465, '#ff9aa1', '#ffdfae')
ink(rect(1600, 435).at(800, 682.5), '#ffdfae')
for (let i = 0; i < 88; i++) {
  const x = 8 + 1584 * rnd(),
    y = 6 + 224 * rnd()
  spot(x, y, 0.4 + rnd() * 1.1, '#edfdff', rnd() * 0.7 + 0.2)
}
for (const [x, y, r] of [
  [542, 95, 5],
  [188, 138, 4],
  [1276, 60, 4],
  [1501, 193, 3],
  [1093, 81, 2],
]) {
  shape(
    [
      [x, y - r * 1.65],
      [x + 0.8, y - 0.6],
      [x + r, y],
      [x + 0.8, y + 0.6],
      [x, y + r * 1.65],
      [x - 0.8, y + 0.6],
      [x - r, y],
      [x - 0.8, y - 0.6],
    ],
    '#fffce5',
  )
}
shape(
  [
    [355, 25],
    [635, 158],
    [632, 159],
  ],
  '#fff4ed',
  0.7,
)
spot(634, 158, 2.6, '#ffffff')
for (let i = 110; i >= 1; i--) spot(332, 377, 58 + i * 2.4, '#ffbc78', 0.023 * (1 - i / 111))
for (let i = 18; i >= 1; i--) spot(332, 377, 57 + i * 3, '#fff5a9', 0.063)
spot(332, 377, 57, '#ffffeb').name('Rising sun')

// Fracture the ridgelines, retaining the large planes of a cel painting.
function rough(points, amount = 0.1, level = 4) {
  function edge(a, b, l) {
    if (l === 0 || Math.hypot(a[0] - b[0], a[1] - b[1]) < 6) return [a]
    const m = pair(a, b, 0.32 + rnd() * 0.36)
    const f = amount * (rnd() * 2 - 1)
    m[0] += (a[1] - b[1]) * f
    m[1] += (b[0] - a[0]) * f
    return [...edge(a, m, l - 1), ...edge(m, b, l - 1)]
  }
  return [...points.slice(1).flatMap((b, i) => edge(points[i], b, level)), points.at(-1)]
}
function shard(a, b, w, c, alpha = 1) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    k = w / Math.hypot(dx, dy),
    p = pair(a, b, 0.28 + rnd() * 0.48)
  const q = [p[0] + k * dy, p[1] - k * dx]
  shape(rough([a, q, b, a], 0.125, 3), c, alpha)
}
function facets(points, color, amt = 0.09) {
  return shape(rough([...points, points[0]], amt, 4), color)
}
// Streaks of high cirrus, edged with apricot.
paint(
  'M0 201 Q68 203 112 222 L101 222 Q163 248 261 252 Q166 255 139 248 L148 253 Q64 248 0 229Z',
  '#f6a1b6',
)
paint(
  'M0 214 Q50 225 90 236 L64 235 Q128 252 273 258 Q157 261 107 253 L128 259 Q35 249 0 239Z',
  '#ffd1bf',
)
paint(
  'M0 253 Q79 266 175 268 Q75 273 0 260Z M146 278 L383 283 L251 286Z M398 247 Q511 236 584 214 L568 223 L633 207 Q590 229 398 247Z',
  '#ffcec4',
  0.77,
)
paint(
  'M1600 112 Q1515 117 1423 148 L1457 146 Q1370 175 1214 202 L1298 198 Q1470 171 1600 140Z',
  '#b3acdf',
  0.6,
)
paint(
  'M1600 140 Q1467 177 1365 185 L1475 163 L1552 148 L1503 161 L1600 132Z M1600 164 L1432 197 L1542 181Z',
  '#ffcdc8',
  0.85,
)
paint('M1600 231 L1510 244 L1534 237 Q1448 261 1310 265 Q1480 267 1600 250Z', '#ffa7b0')
paint('M1600 248 Q1478 268 1198 273 Q1404 276 1511 265 L1490 271 L1600 259Z', '#ffe1c4')
paint(
  'M0 332 L104 315 L75 324 L257 323 L197 329 L86 330 L124 332 L0 348Z M24 359 L304 351 L179 359Z M388 372 L677 351 L595 365Z',
  '#ffdfaf',
)
paint('M0 401 Q258 380 391 390 L271 396 L347 397 L0 410Z M300 416 L532 402 L415 414Z', '#fff1b9')
function range(pts, base, cap, bottom) {
  const ridge = rough(pts, 0.15, 4)
  shape([...ridge, [1600, bottom], [0, bottom]], base)
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i]
    if (pts[i - 1][1] < y || pts[i + 1][1] < y) continue
    const t = ridge.findIndex((p) => p[0] === x && p[1] === y)
    const l = ridge.indexOf(pts[i - 1])
    shape(
      [
        ...ridge.slice(l, t + 1),
        ...rough([
          [x - 6, y + 19],
          [x - 18, y + 21],
          [x - 14, y + 29],
          pair(pts[i - 1], pts[i], 0.35).map((v, j) => v + (j ? 15 : 0)),
        ]),
      ],
      cap,
    )
  }
}
range(
  [
    [0, 421],
    [72, 380],
    [138, 439],
    [216, 416],
    [275, 458],
    [374, 444],
    [500, 384],
    [536, 393],
    [598, 328],
    [730, 453],
    [1040, 414],
    [1266, 313],
    [1294, 335],
    [1373, 287],
    [1478, 367],
    [1564, 300],
    [1600, 323],
  ],
  '#b28bb7',
  '#ffd0bd',
  650,
)
range(
  [
    [0, 452],
    [93, 424],
    [125, 455],
    [157, 446],
    [250, 490],
    [356, 472],
    [515, 425],
    [610, 359],
    [741, 483],
    [1204, 442],
    [1340, 343],
    [1381, 384],
    [1489, 309],
    [1520, 342],
    [1600, 367],
  ],
  '#827bc1',
  '#fac2bf',
  665,
)

// Wind lifts ice crystals over the summit.
paint(
  'M888 153 C921 85 967 142 1021 105 Q1063 81 1129 110 L1110 110 Q1168 130 1259 95 Q1204 130 1128 127 L1150 133 Q1045 114 1006 146 L1031 143 Q969 179 888 153Z',
  '#d8d8ff',
  0.44,
)
paint(
  'M884 145 Q912 110 953 129 Q977 132 1008 124 Q1047 97 1102 112 Q1043 107 1013 137 Q962 164 884 145Z',
  '#fff3e8',
  0.88,
)
paint(
  'M970 159 Q1021 151 1068 126 Q1120 113 1188 147 Q1097 119 1069 141 Q1034 165 970 159Z M1141 151 Q1235 166 1323 117 Q1250 165 1141 151Z',
  '#fff0e9',
  0.57,
)
stroke('M935 115 Q962 124 1009 101 T1102 98 M1100 88 Q1162 115 1200 94', '#fff8f0', 1.2, 0.6)
const summit = [907, 128]
const left = rough(
  [
    [181, 615],
    [354, 492],
    [441, 464],
    [496, 415],
    [522, 411],
    [602, 330],
    [648, 313],
    [690, 264],
    [708, 265],
    [772, 209],
    [798, 205],
    [839, 169],
    [859, 166],
    [888, 136],
    summit,
  ],
  0.105,
)
const right = rough(
  [
    summit,
    [952, 161],
    [970, 185],
    [1033, 222],
    [1048, 251],
    [1117, 307],
    [1135, 306],
    [1172, 348],
    [1243, 375],
    [1285, 428],
    [1325, 421],
    [1441, 517],
    [1543, 604],
  ],
  0.12,
)
const spine = rough(
  [
    summit,
    [888, 178],
    [861, 217],
    [842, 270],
    [805, 309],
    [781, 379],
    [761, 386],
    [717, 456],
    [692, 475],
    [649, 555],
    [574, 630],
  ],
  0.105,
)
const snow = '#fff0d9',
  peach = '#ffbf9e',
  coral = '#f08e89',
  dusk = '#aa6c98',
  lith = '#674d89',
  navy = '#242958',
  deep = '#35397c',
  blue = '#505db2',
  ice = '#98b6f6',
  frost = '#dce8ff'
shape([...left, ...spine.slice(1), [181, 655]], peach).name('Western face')
shape([...right, [1543, 725], [574, 725], ...spine.slice().reverse()], deep).name('Southwest face')
function crest(edge, from, to, tail, c) {
  shape([...edge.slice(edge.indexOf(from), edge.indexOf(to) + 1), ...rough(tail, 0.13)], c)
}
function atX(edge, x) {
  return edge.reduce((a, b) => (Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a))
}
function atY(edge, y) {
  return edge.reduce((a, b) => (Math.abs(b[1] - y) < Math.abs(a[1] - y) ? b : a))
}
crest(
  left,
  left[0],
  summit,
  [
    [871, 174],
    [837, 185],
    [795, 237],
    [785, 226],
    [768, 242],
    [740, 251],
    [715, 290],
    [685, 285],
    [650, 348],
    [621, 342],
    [551, 406],
    [490, 439],
    [403, 492],
    [354, 509],
    [221, 610],
  ],
  snow,
)
crest(
  right,
  summit,
  right.at(-1),
  [
    [1390, 562],
    [1273, 474],
    [1235, 459],
    [1151, 398],
    [1121, 385],
    [1051, 314],
    [1001, 305],
    [967, 232],
    [942, 217],
    [936, 186],
  ],
  ice,
)
crest(
  right,
  summit,
  atX(right, 1155),
  [
    [1105, 320],
    [1070, 301],
    [1035, 263],
    [997, 242],
    [974, 221],
    [939, 175],
    [918, 160],
  ],
  frost,
)
crest(
  spine,
  summit,
  atY(spine, 508),
  [
    [811, 426],
    [801, 400],
    [855, 354],
    [852, 306],
    [884, 272],
    [886, 223],
    [919, 188],
  ],
  blue,
)
crest(
  spine,
  summit,
  atY(spine, 338),
  [
    [842, 298],
    [869, 263],
    [871, 226],
    [907, 173],
  ],
  frost,
)
// Broken rock bands between the snowfields.
for (const [pts, c] of [
  [
    [
      [868, 176],
      [801, 236],
      [780, 248],
      [695, 364],
      [698, 331],
      [668, 354],
      [599, 431],
      [631, 368],
      [554, 441],
      [423, 504],
      [584, 398],
      [648, 338],
      [715, 294],
      [779, 237],
    ],
    coral,
  ],
  [
    [
      [832, 227],
      [771, 289],
      [773, 278],
      [735, 309],
      [719, 354],
      [622, 446],
      [712, 400],
      [713, 379],
      [758, 353],
    ],
    dusk,
  ],
  [
    [
      [724, 287],
      [678, 332],
      [654, 365],
      [632, 365],
      [596, 402],
      [651, 374],
    ],
    lith,
  ],
  [
    [
      [810, 286],
      [777, 347],
      [767, 347],
      [677, 447],
      [680, 420],
      [647, 455],
      [576, 485],
      [662, 415],
      [698, 409],
      [719, 380],
    ],
    snow,
  ],
  [
    [
      [623, 347],
      [554, 410],
      [552, 426],
      [481, 457],
      [525, 423],
    ],
    dusk,
  ],
  [
    [
      [913, 166],
      [942, 226],
      [971, 264],
      [970, 279],
      [999, 330],
      [1010, 354],
      [967, 321],
      [930, 242],
      [924, 254],
      [899, 221],
    ],
    navy,
  ],
  [
    [
      [910, 196],
      [918, 272],
      [947, 329],
      [939, 317],
      [943, 350],
      [894, 297],
      [885, 305],
      [894, 253],
    ],
    ice,
  ],
  [
    [
      [955, 261],
      [981, 288],
      [984, 282],
      [1067, 375],
      [1043, 363],
      [1091, 419],
      [1012, 372],
    ],
    blue,
  ],
  [
    [
      [1012, 281],
      [1041, 292],
      [1060, 325],
      [1128, 369],
      [1190, 454],
      [1139, 420],
      [1150, 442],
      [1072, 385],
    ],
    navy,
  ],
  [
    [
      [1090, 323],
      [1151, 370],
      [1185, 410],
      [1240, 439],
      [1300, 503],
      [1248, 483],
      [1219, 466],
      [1191, 463],
    ],
    frost,
  ],
  [
    [
      [884, 297],
      [889, 360],
      [953, 448],
      [948, 467],
      [1026, 571],
      [865, 448],
      [854, 412],
      [799, 476],
      [835, 381],
    ],
    navy,
  ],
  [
    [
      [872, 333],
      [862, 392],
      [810, 464],
      [768, 484],
      [733, 534],
      [659, 569],
      [717, 495],
      [759, 468],
    ],
    ice,
  ],
  [
    [
      [888, 396],
      [918, 465],
      [1002, 555],
      [1062, 561],
      [1156, 631],
      [1003, 602],
      [935, 537],
    ],
    blue,
  ],
  [
    [
      [994, 381],
      [1057, 425],
      [1152, 510],
      [1201, 520],
      [1260, 574],
      [1135, 555],
      [1037, 489],
    ],
    navy,
  ],
])
  facets(pts, c)
for (let i = 0; i < 168; i++) {
  const y = 169 + rnd() * 353,
    x = atY(spine, y)[0] + rnd() * (atY(right, y)[0] - atY(spine, y)[0])
  const h = (8 + rnd() * 52) * Math.min((y - 110) / 160, 1)
  const d = (x - 891) / 360 + 0.25
  shard([x, y], [x + h * d, y + h], 2 + rnd() * 9, pick([blue, blue, navy, navy, deep, ice]), 0.88)
}
for (let i = 0; i < 98; i++) {
  const y = 181 + rnd() * 315,
    x = atY(left, y)[0] + rnd() * (atY(spine, y)[0] - atY(left, y)[0])
  const h = 7 + rnd() * 31
  shard(
    [x, y],
    [x - h * (0.75 + rnd() * 0.9), y + h],
    2 + rnd() * 6,
    pick([snow, peach, coral, dusk, lith]),
    0.9,
  )
}
for (let i = 0; i < 70; i++) {
  const y = 196 + rnd() * 350,
    x = atY(spine, y)[0] + rnd() * (atY(right, y)[0] - atY(spine, y)[0])
  const w = 7 + rnd() * 28
  shard([x, y], [x + w, y + w * 0.48], 1 + rnd() * 3, pick([navy, blue, ice]), 0.9)
}
crest(
  spine,
  summit,
  atY(spine, 472),
  [
    [729, 424],
    [762, 371],
    [783, 341],
    [803, 293],
    [817, 286],
    [848, 218],
    [866, 207],
    [887, 160],
  ],
  snow,
)
stroke('M889 136 L907 128 L923 140', '#fff7d5', 3)

// Shoulders of the neighbouring peaks and serrated bands of ice.
function crag(outline, feet, light, shade, rock, glint, lean) {
  const ridge = rough(outline, 0.12)
  shape([...ridge, [ridge.at(-1)[0], feet], [ridge[0][0], feet]], shade)
  for (let i = 0; i < outline.length - 1; i++) {
    const a = outline[i],
      b = outline[i + 1],
      top = a[1] < b[1] ? a : b
    const falling = top === a,
      h = feet - top[1]
    const tail = [Math.min(1598, Math.max(2, top[0] + lean * h * (0.7 + 0.38 * Math.sin(top[0])))), feet]
    const section = ridge.slice(ridge.indexOf(a), ridge.indexOf(b) + 1)
    const c = falling ? rock : light
    shape([...section, ...rough([pair(b, tail, 0.7), tail, pair(a, tail, 0.32)], 0.11)], c)
    const start = falling ? pair(b, a, 0.28) : pair(a, b, 0.15)
    facets(
      [start, pair(start, top, 0.76), pair(top, tail, 0.59), pair(start, tail, 0.4)],
      falling ? shade : glint,
      0.12,
    )
    for (let j = 0; j < 7; j++) {
      const t = 0.06 + rnd() * 0.78
      const p = pair(pick(section), tail, t)
      if (p[0] < 14 || p[0] > 1586) continue
      shard(
        p,
        pair(p, tail, 0.1 + 0.5 * rnd()),
        1 + rnd() * 8,
        pick(falling ? [shade, rock, light] : [shade, glint, light]),
      )
    }
  }
}
crag(
  [
    [0, 384],
    [109, 460],
    [148, 450],
    [239, 505],
    [309, 464],
    [350, 478],
    [408, 442],
    [452, 449],
    [477, 411],
    [519, 436],
    [553, 429],
    [594, 462],
    [681, 493],
    [783, 610],
  ],
  701,
  '#ffa699',
  '#7561a6',
  '#524c90',
  '#ffdcc5',
  -0.65,
)
crag(
  [
    [898, 603],
    [996, 542],
    [1035, 495],
    [1074, 499],
    [1118, 457],
    [1132, 423],
    [1173, 392],
    [1224, 451],
    [1269, 463],
    [1298, 484],
    [1338, 456],
    [1364, 453],
    [1493, 377],
    [1537, 418],
    [1600, 367],
  ],
  697,
  '#8b9cef',
  '#43478c',
  '#2b326d',
  '#d1ddff',
  -0.52,
)
crag(
  [
    [456, 584],
    [534, 553],
    [581, 514],
    [637, 499],
    [711, 438],
    [738, 446],
    [794, 394],
    [811, 429],
    [855, 465],
    [884, 513],
    [978, 566],
    [1085, 622],
  ],
  709,
  '#cf849b',
  '#6363b0',
  '#373976',
  '#ffc3ab',
  -0.85,
)
// Sea of clouds at the foot of the peaks.
function bank(y, amp, depth, c, light, opacity = 1) {
  let x = 0,
    outline = 'M0 ' + y,
    cap = ''
  while (x < 1600) {
    const w = Math.min(1600 - x, 48 + Math.round(155 * rnd()))
    const h = (0.28 + 0.72 * rnd()) * amp
    const end = x + w
    const d =
      ' C' +
      (x + w * 0.1) +
      ' ' +
      (y - h * 0.81) +
      ' ' +
      (x + w * 0.27) +
      ' ' +
      (y - h * 0.35) +
      ' ' +
      (x + w * 0.32) +
      ' ' +
      (y - h * 0.53) +
      ' C' +
      (x + w * 0.48) +
      ' ' +
      (y - h * 1.3) +
      ' ' +
      (x + w * 0.74) +
      ' ' +
      (y - h * 1.06) +
      ' ' +
      (x + w * 0.8) +
      ' ' +
      (y - h * 0.41) +
      ' Q' +
      (x + w * 0.98) +
      ' ' +
      (y - h * 0.42) +
      ' ' +
      end +
      ' ' +
      y
    outline += d
    cap +=
      'M' + x + ' ' + y + d + ' Q' + (x + w * 0.62) + ' ' + (y - h * 1.42) + ' ' + x + ' ' + y + 'Z '
    x = end
  }
  paint(outline + 'V' + depth + 'H0Z', c, opacity)
  paint(cap, light, opacity * 0.84)
}
paint(
  'M0 483 Q95 454 177 482 L109 478 Q275 510 467 469 Q348 503 229 510 L272 513 Q156 529 0 501Z M0 524 Q107 553 275 530 Q134 570 0 539Z',
  '#ffbfab',
  0.85,
)
paint(
  'M1600 411 Q1507 452 1384 462 L1421 465 Q1343 485 1254 479 Q1374 506 1534 465 L1499 481 L1600 449Z M1298 505 Q1472 495 1600 461 L1600 470 Q1449 508 1298 505Z',
  '#ebc5df',
  0.78,
)
paint(
  'M373 564 Q493 572 591 542 L565 556 Q684 512 786 514 Q700 518 609 560 L659 547 Q544 597 373 564Z M681 559 Q810 517 947 535 Q817 530 681 559Z',
  '#d6c6ef',
  0.56,
)
bank(608, 49, 784, '#edb2c2', '#ffdebf', 0.86)
bank(641, 68, 815, '#b493cb', '#ffd0bd')
paint(
  'M0 587 C138 538 270 616 360 590 C424 571 506 625 631 589 Q572 621 458 614 Q207 579 0 617Z M510 649 Q754 585 864 614 Q1020 628 1094 586 Q1050 640 844 632 Q713 627 510 649Z M1600 530 Q1460 503 1328 557 Q1250 584 1135 560 Q1248 604 1369 570 Q1442 542 1600 553Z',
  '#ffddd1',
  0.91,
)
bank(684, 50, 843, '#787ac3', '#ceb2e3')
paint(
  'M0 646 Q126 697 312 660 Q462 625 681 686 Q552 669 470 675 Q664 677 842 719 Q1034 748 1280 654 Q1216 694 1107 721 L1196 705 Q1068 772 788 740 Q322 666 0 729Z',
  '#bdb2e5',
)
paint(
  'M588 675 Q735 649 865 670 T1110 647 Q1005 699 848 678 Q745 661 588 675Z M711 626 Q844 598 955 624 Q816 611 711 626Z M0 639 Q179 628 243 603 L187 624 Q317 613 406 635 Q208 615 74 655 L124 638Z',
  '#ffe0db',
  0.75,
)
crag(
  [
    [0, 533],
    [40, 550],
    [76, 598],
    [95, 593],
    [167, 649],
    [234, 662],
    [307, 726],
    [446, 727],
    [639, 812],
    [830, 845],
  ],
  900,
  '#6269b3',
  '#383f83',
  '#242c68',
  '#a09bdb',
  -0.45,
)
crag(
  [
    [780, 833],
    [916, 772],
    [1012, 763],
    [1172, 692],
    [1215, 698],
    [1262, 641],
    [1294, 653],
    [1374, 572],
    [1418, 593],
    [1496, 545],
    [1541, 550],
    [1600, 493],
  ],
  900,
  '#5d65b1',
  '#353878',
  '#22275a',
  '#afabe8',
  -0.5,
)
paint(
  'M1600 613 Q1507 604 1397 635 Q1314 659 1239 654 Q1334 676 1466 641 Q1543 624 1600 635Z M805 769 Q962 765 1045 719 Q992 765 805 769Z M0 602 Q86 642 224 623 Q145 658 0 619Z',
  '#b7b4e8',
  0.63,
)
paint(
  'M580 775 Q682 789 735 768 Q815 738 865 761 Q913 792 978 759 Q1032 732 1082 738 L1130 880 L709 866Z',
  '#787ac3',
)
bank(820, 53, 900, '#575eac', '#aba7e6')
paint(
  'M442 799 Q563 775 700 805 T1001 785 Q917 821 839 820 Q911 839 1024 807 Q959 862 753 834 Q581 784 442 799Z',
  '#9593db',
)
// A snow cornice in the foreground.
const ledge = rough(
  [
    [0, 690],
    [87, 721],
    [126, 715],
    [189, 751],
    [234, 746],
    [310, 781],
    [391, 779],
    [492, 765],
    [556, 772],
    [566, 790],
    [633, 815],
    [621, 826],
    [692, 857],
    [742, 864],
    [804, 900],
  ],
  0.09,
  3,
)
shape([...ledge, [0, 900]], '#11183c')
shape(
  [
    ...ledge,
    ...rough([
      [715, 873],
      [669, 875],
      [623, 849],
      [591, 844],
      [606, 828],
      [538, 813],
      [553, 798],
      [487, 787],
      [465, 803],
      [413, 795],
      [350, 810],
      [284, 808],
      [301, 795],
      [198, 770],
      [169, 784],
      [77, 739],
      [0, 717],
    ]),
  ],
  '#8294e3',
)
shape(
  [
    ...ledge.slice(0, ledge.indexOf(atX(ledge, 555)) + 1),
    ...rough([
      [481, 777],
      [481, 784],
      [371, 787],
      [329, 796],
      [262, 781],
      [108, 730],
      [0, 705],
    ]),
  ],
  '#ffcfb7',
)
facets(
  [
    [0, 759],
    [107, 774],
    [147, 811],
    [219, 799],
    [271, 830],
    [333, 841],
    [447, 861],
    [478, 900],
    [0, 900],
  ],
  '#222957',
)
facets(
  [
    [373, 817],
    [484, 804],
    [528, 821],
    [502, 832],
    [576, 867],
    [547, 875],
    [611, 899],
    [514, 899],
  ],
  '#28316a',
)
const bankR = rough(
  [
    [922, 900],
    [1048, 846],
    [1103, 838],
    [1133, 815],
    [1196, 818],
    [1248, 778],
    [1340, 766],
    [1391, 729],
    [1436, 726],
    [1493, 698],
    [1525, 702],
    [1600, 656],
  ],
  0.1,
  3,
)
shape([...bankR, [1600, 900]], '#101936')
shape(
  [
    ...bankR,
    ...rough([
      [1600, 689],
      [1543, 735],
      [1505, 733],
      [1454, 789],
      [1414, 766],
      [1356, 799],
      [1319, 797],
      [1269, 824],
      [1186, 841],
      [1145, 863],
      [1102, 856],
      [974, 900],
    ]),
  ],
  '#697bd2',
)
shape(
  [
    ...bankR,
    ...rough([
      [1600, 669],
      [1513, 716],
      [1493, 708],
      [1405, 748],
      [1370, 748],
      [1331, 781],
      [1265, 786],
      [1173, 832],
      [1109, 843],
      [954, 900],
    ]),
  ],
  '#f7b0ae',
)
for (let i = 0; i < 49; i++) {
  const x = 64 + rnd() * 1470,
    y = 810 + 84 * rnd()
  if (x < 575 || x > 1220)
    shard(
      [x, y],
      [x + (x < 575 ? 1 : -1) * (14 + rnd() * 53), y + 3 + rnd() * 15],
      2 + rnd() * 12,
      pick(['#414b8f', '#080f2b', '#435093']),
      0.74,
    )
}

// Prayer flags trail off the right-hand ridge.
const night = '#101534',
  red = '#fc3833'
paint('M1396 752 L1446 499 L1452 497 L1410 750Z', night)
stroke('M1398 736 L1446 499', '#f89d81', 2.5)
paint('M1075 862 L1058 710 L1062 707 L1084 855Z', night)
stroke('M1058 710 L1077 849', '#f09c88', 2)
function bunting(x0, y0, x1, y1, sag, count, scale) {
  const pos = (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)]
  const flags = ['#265de1', '#fff2cf', '#e64044', '#119f8a', '#ffc342']
  stroke(
    'M' + x0 + ' ' + y0 + 'Q' + (x0 + x1) / 2 + ' ' + ((y0 + y1) / 2 + 2 * sag) + ' ' + x1 + ' ' + y1,
    night,
    2,
  )
  for (let i = 0; i < count; i++) {
    const a = pos((i + 0.06) / count),
      b = pos((i + 0.91) / count)
    const dx = (-7 - rnd() * 10 + (12 * i) / count) * scale,
      dy = (32 + rnd() * 22) * scale
    const c = [b[0] + dx, b[1] + dy],
      d = [a[0] + dx - 6, a[1] + dy - 3]
    const m = pair(a, d, 0.5),
      n = pair(b, c, 0.5)
    const color = flags[i % 5]
    shape([a, b, [n[0] + 4, n[1]], c, [c[0] - 3, c[1] - 4], pair(d, c, 0.3), d, [m[0] + 3, m[1]]], color)
    shape([a, b, [n[0] + 4, n[1]], pair(d, c, 0.54), [m[0] + 5, m[1]]], night, 0.26)
    shape([a, b, [b[0] - 2, b[1] + 4], [a[0] - 2, a[1] + 4]], '#fff5c8', 0.6)
    for (let j = 0; j < 3; j++) {
      const p = pair(a, d, 0.32 + j * 0.12),
        q = pair(b, c, 0.32 + j * 0.12)
      stroke('M' + pair(p, q, 0.24) + 'L' + pair(p, q, 0.84), night, 1, 0.48)
    }
  }
}
bunting(1061, 722, 1445, 521, 56, 13, 1)
bunting(1443, 526, 1600, 485, 15, 5, 1.17)
for (let i = 0; i < 7; i++)
  stroke('M' + (1440 - i * 0.5) + ' ' + (514 + i * 3) + 'l13 2', i % 2 ? '#d1a2ac' : '#60446f', 2)
paint(
  'M1446 517 Q1391 525 1374 502 Q1398 514 1448 511Z M1442 525 Q1417 533 1387 522 Q1417 527 1443 518Z',
  red,
)

// Airborne snow lit from the west.
for (let i = 0; i < 117; i++) {
  const x = 30 + rnd() * 1540,
    y = 265 + rnd() * 610,
    r = 0.25 + rnd() ** 3 * 2.4
  if (x > 360 && x < 516 && y > 535) continue
  if (i % 4) spot(x, y, r, '#fff9db', 0.35 + rnd() * 0.64)
  else stroke('M' + x + ' ' + y + 'l' + -r * 5 + ' ' + r * 2, '#fff5de', r * 0.87, 0.78)
}
group(layers).name('Everest • First light')
cursor(1610, 900)
