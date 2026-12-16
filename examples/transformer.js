// Pre-norm decoder-only transformer. Bottom-to-top residual stream.
const blue = '#3456ba',
  green = '#088577',
  orange = '#d85323'
const layer = (s, y, fill, edge) => block(s, 240, y, 242, 42, fill, edge)
const up = (from, to) => arrow([from.top, to.bottom])
rect(384, 425, 18)
  .at(274, 425)
  .fill('#f7f9fe')
  .stroke('#adbbd5', 1.5)
  .style({ dash: [6, 5] })
text('× N', 17, 700).at(433, 236).fill(blue)
const tokens = layer('Token embeddings', 699)
const pos = layer('Position', 699, '#ffefe6', orange).at(526, 699).reshape(132, 42, 10)
const add = (y) => {
  const c = circle(14).at(240, y).stroke(blue, 1.7).fill('white')
  text('+', 22).bind(c)
  return c
}
let stream = add(654)
up(tokens, stream)
arrow([pos.top, [526, 654], stream.right], orange)
for (const [y, label] of [
  [588, 'Masked self-attention'],
  [388, 'Feed-forward'],
]) {
  const norm = layer('RMSNorm', y, '#e0f7f3', green)
  const sub = layer(label, y - 69)
  const sum = add(y - 128)
  up(stream, norm)
  up(norm, sub)
  up(sub, sum)
  const p = point(240, y + 36)
  dot(3).at(p).fill(orange)
  arrow([p, [402, p.y], [402, y - 128], sum.right], orange)
  stream = sum
}
const norm = layer('Final RMSNorm', 159, '#e0f7f3', green)
const head = layer('Vocabulary projection', 86)
up(stream, norm)
up(norm, head)
arrow([head.top, [240, 32]])
text('Next-token logits', 18, 600).at(240, 14)
