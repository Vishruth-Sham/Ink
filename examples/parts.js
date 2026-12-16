// Reusable marks included by passing this file first to ink execute.
function block(title, x, y, w = 160, h = 52, fill = '#edf2ff', edge = '#315aca') {
  const body = rect(w, h, 10).at(x, y).fill(fill).stroke(edge, 1.6).name(title)
  text(title, 16, 600).fill('#192a50').bind(body)
  return body
}
function arrow(points, color = '#435676', width = 2) {
  const [a, b] = points.slice(-2).map((p) => point(p))
  const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
  const shaft = polyline([...points.slice(0, -1), polar(b, 7, angle + 180)]).stroke(color, width)
  const tip = polygon([b, polar(b, 11, angle - 155), polar(b, 11, angle + 155)])
    .fill(color)
    .stroke('none')
  return group(shaft, tip)
}
