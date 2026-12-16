import { Resvg } from '@resvg/resvg-js'
import { box, union, check, pos } from './geometry.js'
const escape = (s) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
export function fragment(n) {
  if (n.children) return ''
  const { geometry: g, style: s } = n
  const props =
    'id="' +
    n.id +
    '" transform="matrix(' +
    n.matrix.join(' ') +
    ')" fill="' +
    s.fill +
    '" stroke="' +
    s.stroke +
    '" stroke-width="' +
    s.width +
    '" stroke-linecap="round" stroke-linejoin="round" opacity="' +
    (s.opacity ?? 1) +
    '"' +
    (s.dash?.length ? ' stroke-dasharray="' + s.dash.join(' ') + '"' : '')
  switch (n.type) {
    case 'point':
    case 'circle':
      return '<circle ' + props + ' r="' + g.r + '"/>'
    case 'ellipse':
      return '<ellipse ' + props + ' rx="' + g.rx + '" ry="' + g.ry + '"/>'
    case 'rect':
      return (
        '<rect ' +
        props +
        ' x="' +
        -g.width / 2 +
        '" y="' +
        -g.height / 2 +
        '" width="' +
        g.width +
        '" height="' +
        g.height +
        '" rx="' +
        Math.max(0, g.radius) +
        '"/>'
      )
    case 'text':
      return (
        '<text ' +
        props +
        ' font-family="Arial, sans-serif" font-weight="' +
        g.weight +
        '" font-size="' +
        g.size +
        '" text-anchor="middle" y="' +
        g.size * 0.345 +
        '">' +
        escape(g.text) +
        '</text>'
      )
    default:
      return '<path ' + props + ' d="' + escape(g.d) + '"/>'
  }
}
export function frame(nodes) {
  const leaves = nodes.filter((n) => !n.children)
  if (!leaves.length) return box(0, 0, 960, 640)
  return union(
    leaves.map(({ bounds: b, matrix: m, style: s }) => {
      const pad = 32 + (s.width * Math.hypot(...m.slice(0, 4))) / 2
      return box(b.x - pad, b.y - pad, b.width + 2 * pad, b.height + 2 * pad)
    }),
  )
}
export function render(nodes, region = frame(nodes), png = false) {
  const { x, y, width: w, height: h } = region
  box(x, y, pos(w), pos(h))
  const scale = Math.min(1600 / Math.max(w, h), png ? 2 : 1)
  const width = Math.max(1, Math.round(w * scale)),
    height = Math.max(1, Math.round(h * scale))
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    width +
    '" height="' +
    height +
    '" viewBox="' +
    [x, y, w, h].join(' ') +
    '">\n' +
    nodes.map(fragment).join('\n') +
    '\n</svg>'
  if (!png) return svg
  check(width * height <= 2560000)
  return new Resvg(svg, {
    background: 'white',
    font: {
      loadSystemFonts: nodes.some((n) => n.type === 'text'),
      defaultFontFamily: 'Arial',
      sansSerifFamily: 'Arial',
    },
  })
    .render()
    .asPng()
}
