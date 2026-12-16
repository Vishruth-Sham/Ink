#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs'
import { Board } from './board.js'
const argv = process.argv.slice(2)
const brief = argv[0] === '--brief'
const [op, ...args] = argv.slice(brief ? 1 : 0)
const usage = `node src/cli.js [--brief] <command>  (INK_DB defaults to .ink/board.sqlite)
 execute file.js [file2.js ...]    concatenate into one transaction, - for stdin
 eval 'code'                       execute an inline program
 list [name] | inspect [id ...] | query x y w h | spatial | changes [since] | history revision
 observe out.png [x y w h] | export out.svg [x y w h]
 undo | redo
Set INK_REV to require an exact revision for writes.`
const board = new Board()
const rev = process.env.INK_REV === undefined ? undefined : Number(process.env.INK_REV)
function region(values) {
  if (!values.length) return
  const [x, y, width, height] = values.map(Number)
  return { x, y, width, height }
}
function run() {
  switch (op) {
    case 'eval':
      return board.execute(args[0], rev)
    case 'execute':
      return board.execute(
        (args.length ? args : ['-']).map((f) => readFileSync(f === '-' ? 0 : f, 'utf8')).join('\n;\n'),
        rev,
      )
    case 'list': {
      const { revision, objects } = board.inspect()
      return {
        revision,
        objects: objects
          .filter((o) => (args.length ? o.name === args[0] : o.name))
          .map(({ id, name, type, bounds, modifiedBy }) => ({ id, name, type, bounds, modifiedBy })),
      }
    }
    case 'inspect':
      return board.inspect(args)
    case 'query':
      return board.query(region(args))
    case 'spatial':
      return board.spatial()
    case 'history':
      return board.event(Number(args[0]))
    case 'changes':
      return board.changes(Number(args[0] ?? 0))
    case 'undo':
    case 'redo':
      return board[op](rev)
    case 'observe':
    case 'export': {
      const crop = region(args.slice(1))
      const { revision, region: view, bytes } = board.capture(crop, op === 'observe')
      writeFileSync(args[0], bytes)
      return { path: args[0], revision, region: view }
    }
    default:
      console.log(usage)
      if (op && op !== '--help') process.exitCode = 1
  }
}
function summarize(r) {
  if (Array.isArray(r)) return r.map(summarize)
  if (!r?.created) return r
  const { created, modified, removed, revision, actor, action } = r
  return {
    revision,
    actor,
    action,
    created: created.length,
    modified: modified.length,
    removed: removed.length,
  }
}
try {
  const result = run()
  if (result) console.log(JSON.stringify(brief ? summarize(result) : result))
} catch (e) {
  console.error(JSON.stringify({ error: e.message, revision: board.state().revision }))
  process.exitCode = 1
} finally {
  board.close()
}
