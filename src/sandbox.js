import { getQuickJS } from 'quickjs-emscripten'
import { readFileSync } from 'node:fs'
import { check } from './geometry.js'
const Q = await getQuickJS()
const pen = readFileSync(new URL('pen.js', import.meta.url), 'utf8')
export function execute(scene, source) {
  check(typeof source === 'string' && source.length <= 128000, 'Program too large')
  const ctx = Q.newContext(),
    deadline = performance.now() + 1200
  ctx.runtime.setMemoryLimit(32 * 1024 * 1024)
  ctx.runtime.setMaxStackSize(512 * 1024)
  ctx.runtime.setInterruptHandler(() => performance.now() > deadline)
  let failure,
    bytes = 0
  const draw = ctx.newFunction('__draw', (arg) => {
    try {
      if (failure) throw failure
      check(performance.now() < deadline, 'Program timed out')
      check(ctx.typeof(arg) === 'string', 'Invalid request')
      const json = ctx.getString(arg)
      check((bytes += json.length) < 8000000 && json.length <= 160000, 'Message budget exceeded')
      const value = scene.call(...JSON.parse(json))
      const out = JSON.stringify({ value })
      check((bytes += out.length) < 8000000, 'Response budget exceeded')
      return ctx.newString(out)
    } catch (e) {
      failure = e
      return ctx.newString(JSON.stringify({ error: e.message }))
    }
  })
  ctx.setProp(ctx.global, '__draw', draw)
  draw.dispose()
  try {
    for (const [code, file] of [
      [pen, 'ink.js'],
      ['"use strict";' + source + '\n;void 0', 'program.js'],
    ]) {
      const r = ctx.evalCode(code, file)
      if (r.error) {
        const err = ctx.dump(r.error)
        r.error.dispose()
        throw Error(
          failure?.message ?? [err?.message ?? String(err), err?.stack].filter(Boolean).join('\n'),
        )
      }
      r.value.dispose()
      if (failure) throw failure
    }
  } finally {
    ctx.dispose()
  }
}
