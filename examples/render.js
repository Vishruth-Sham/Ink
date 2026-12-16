import { readFileSync, writeFileSync } from 'node:fs'
import { Board } from '../src/board.js'
const source = (name) => readFileSync(new URL(name + '.js', import.meta.url), 'utf8')
const names = ['bicycle', 'face', 'pattern', 'network', 'transformer', 'cube', 'system', 'sketch']
for (const name of names) {
  const b = new Board(':memory:')
  const program =
    (['network', 'transformer', 'system'].includes(name) ? source('parts') + '\n' : '') + source(name)
  const start = performance.now()
  const event = b.execute(program)
  console.log(name, event.created.length, Math.round(performance.now() - start) + 'ms')
  if (name === 'system') {
    writeFileSync('renders/system-before.png', b.observe())
    const changes = b.execute(source('fix'), event.revision)
    console.log('Corrected', changes.modified)
  }
  for (const ext of ['svg', 'png'])
    writeFileSync('renders/' + name + '.' + ext, b.observe(undefined, ext === 'png'))
  b.close()
}
