// Portrait in four inks
const ink = '#202340',
  skin = '#f7bb8a',
  shade = '#e68969',
  light = '#ffdcab',
  red = '#d64539'
const paint = (d, c) => path(d).fill(c).stroke('none')
const pen = (d, w = 2, c = ink) => path(d).stroke(c, w)
const spot = (x, y, r, c) => circle(r).at(x, y).fill(c).stroke('none')
spot(250, 227, 207, '#ffda65')
paint('M135 287 Q60 225 95 118 C74 47 212 -22 301 45 Q412 57 389 175 Q422 240 331 297Z', ink)
paint('M180 293 L176 380 L110 416 Q231 517 379 420 L310 381 L301 275Z', skin)
paint('M178 295 L180 375 Q262 392 305 315 L303 275Z', shade)
paint('M47 468 Q60 418 174 381 Q226 452 310 380 Q407 397 451 468Z', '#3455bb')
pen('M176 392 Q240 461 313 391', 4, 'white')
for (const x of [139, 348]) {
  spot(x, 230, 30, skin)
  spot(x, 230, 18, shade)
  spot(x, 258, 9, ink)
  spot(x, 257, 6, '#ffcf43')
}
paint(
  'M136 149 Q156 58 259 73 Q378 88 348 219 L338 275 C335 311 288 359 253 357 C208 356 158 311 153 274Z',
  skin,
)
paint('M279 101 Q353 164 319 263 Q316 321 239 355 Q280 370 331 296 Q349 270 352 162 L324 115Z', shade)
paint('M100 200 Q112 30 254 61 Q369 56 368 186 Q323 171 295 104 Q234 189 113 177Z', ink)
for (let i = 0; i < 5; i++)
  pen('M' + (124 + i * 11) + ' ' + (145 - i * 3) + ' q32 -70 106 -76', 1.5, '#484970')
for (const x of [195, 293]) {
  const eye = group(
    paint('M-30 2 Q-4 -22 27 0 Q3 19 -30 2Z', 'white'),
    spot(0, 0, 10, ink),
    spot(3, -4, 3, 'white'),
    pen('M-32 0 Q-8 -21 28 0', 4),
    pen('M-31 -24 Q-9 -36 19 -26', 7),
  )
  eye.move(x, 214)
  ellipse(23, 10).at(x, 248).fill('#e97462').stroke('none').style({ opacity: 0.55 })
  for (let i = 0; i < 5; i++) spot(x - 16 + i * 7, 240 + Math.sin(i * 7) * 4, 1.6, '#ae5747')
}
pen('M245 214 Q244 236 232 254 Q230 261 245 261', 3)
pen('M253 260 Q258 255 262 260', 2.5)
paint('M212 289 Q236 278 244 283 Q250 278 280 287 Q252 323 212 289', red)
pen('M212 289 Q243 296 280 287')
pen('M237 300 Q245 303 254 300', 2, light)
pen('M136 261 C75 324 192 331 142 260 M346 259 C296 326 413 320 350 260', 5, '#ed9a24')
