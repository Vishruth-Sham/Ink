// One long-lived local board per stdio connection. stdout belongs to MCP.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { z } from 'zod'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve, dirname, join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { Board } from './board.js'
import { render } from './render.js'
const db = process.env.INK_DB || fileURLToPath(new URL('../.ink/board.sqlite', import.meta.url))
const b = new Board(db)
const server = new McpServer({ name: 'ink', version: '0.1.0' })
const rev = z.number().int().nonnegative()
const coord = z.number().min(-1e7).max(1e7)
const region = z.object({ x: coord, y: coord, width: coord.positive(), height: coord.positive() })
const result = (data, image) => ({
  content: [
    { type: 'text', text: JSON.stringify(data) },
    ...(image ? [{ type: 'image', mimeType: 'image/png', data: image.toString('base64') }] : []),
  ],
})
const small = (v) => Math.round(v * 10) / 10
function summary(o) {
  const { x, y, width, height } = o.bounds
  return {
    id: o.id,
    type: o.type,
    name: o.name,
    text: o.type === 'text' ? o.geometry.text.slice(0, 100) : undefined,
    box: [x, y, width, height].map(small),
    by: o.modifiedBy,
  }
}
function read({ ids, area, offset = 0, preview = false }, state) {
  const info = b.spatial(state)
  const selected = new Set(info.selection)
  let nodes = b.inspect(ids, state).objects
  if (area)
    nodes = nodes.filter(
      ({ bounds: v }) =>
        v.x <= area.x + area.width &&
        v.x + v.width >= area.x &&
        v.y <= area.y + area.height &&
        v.y + v.height >= area.y,
    )
  if (!ids && !area && nodes.length > 24)
    nodes = nodes
      .filter((o) => o.name || selected.has(o.id))
      .concat(nodes.filter((o) => !o.name && !selected.has(o.id)))
  const page = nodes.slice(offset, offset + 24)
  const data = {
    revision: state.revision,
    count: info.count,
    viewport: info.viewport,
    cursors: info.cursors,
    undo: info.undo,
    redo: info.redo,
    selection: info.selection.slice(0, 24),
    objects: page.map(summary),
    next: offset + 24 < nodes.length ? offset + 24 : undefined,
  }
  return result(data, preview && render(b.inspect([], state).objects, area, true))
}
const safe = (fn) => (args) => {
  try {
    return fn(args)
  } catch (e) {
    return { ...result({ error: e.message.slice(0, 400), revision: b.state().revision }), isError: true }
  }
}
server.registerTool(
  'ink_read',
  {
    description:
      'Read current revision, selection and up to 24 marks (named first). Boxes are [x,y,width,height]. Optional area crop or PNG preview.',
    inputSchema: {
      ids: z.array(z.string()).min(1).max(24).optional(),
      area: region.optional(),
      offset: rev.optional(),
      preview: z.boolean().optional(),
    },
    annotations: { readOnlyHint: true },
  },
  safe((args) => read(args, b.state())),
)
server.registerTool(
  'ink_draw',
  {
    description:
      "One atomic Ink JS edit at a known revision. Optional PNG preview. rect(w,h), circle(r), text(s,size), line([x,y],[x,y]), polygon(points), path(d). Chain .at(x,y) (center), .name(s), .fill(color), .stroke(color,w), .bind(target) to center labels live. link(a,'right',b,'left') makes a live line. get(id) or named(s) then .move(dx,dy) or .remove(). Loops allowed. Preserve unrelated marks.",
    inputSchema: {
      revision: rev,
      code: z.string().min(1).max(128000),
      preview: z.boolean().optional(),
      area: region.optional(),
    },
    annotations: { readOnlyHint: false, destructiveHint: true },
  },
  safe(({ revision, code, preview, area }) => {
    return changed(b.execute(code, revision), preview, area)
  }),
)
function changed(r, preview, area) {
  const data = { revision: r.revision }
  for (const k of ['created', 'modified', 'removed'])
    data[k] = r[k].length <= 12 ? r[k] : { count: r[k].length }
  if (!preview) return result(data)
  // A concurrent edit or rendering failure must not misreport a committed write as failed.
  try {
    const s = b.state()
    if (s.revision !== r.revision) return result({ ...data, previewError: 'Board changed. Read again.' })
    return result(data, render(b.inspect([], s).objects, area, true))
  } catch (e) {
    return result({ ...data, previewError: e.message })
  }
}
const readOnly = { readOnlyHint: true, openWorldHint: false }
server.registerTool(
  'ink_inspect',
  {
    description:
      'Exact records for selected IDs, including transforms, geometry, style, bindings, group membership and authorship.',
    inputSchema: { ids: z.array(z.string()).min(1).max(8) },
    annotations: readOnly,
  },
  safe(({ ids }) => result(b.inspect(ids))),
)
server.registerTool(
  'ink_changes',
  {
    description: 'Human and agent edits since a revision. Use next as since to continue.',
    inputSchema: { since: rev },
    annotations: readOnly,
  },
  safe(({ since }) => {
    const rows = b.changes(since, 21)
    const events = rows.slice(0, 20).map(({ bounds, ...event }) => {
      for (const k of ['created', 'modified', 'removed'])
        if (event[k].length > 24) event[k] = { count: event[k].length, first: event[k].slice(0, 8) }
      return event
    })
    return result({ events, next: rows.length > 20 ? events.at(-1).revision : undefined })
  }),
)
for (const action of ['undo', 'redo']) {
  server.registerTool(
    'ink_' + action,
    {
      description: action + ' one shared board transaction. Check who made the last edit first.',
      inputSchema: { revision: rev, preview: z.boolean().optional(), area: region.optional() },
      annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: false },
    },
    safe(({ revision, preview, area }) => changed(b[action](revision), preview, area)),
  )
}
server.registerTool(
  'ink_export',
  {
    description:
      'Save SVG or white-background PNG on the MCP host. Returns a unique local path. SVG area sets the viewBox and retains offscreen objects.',
    inputSchema: { format: z.enum(['svg', 'png']), area: region.optional() },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  safe(({ format, area }) => {
    const output = resolve(dirname(db), 'exports')
    const capture = b.capture(area, format === 'png')
    mkdirSync(output, { recursive: true })
    const path = join(output, 'ink-' + capture.revision + '-' + randomUUID() + '.' + format)
    writeFileSync(path, capture.bytes, { flag: 'wx' })
    return result({ revision: capture.revision, region: capture.region, path })
  }),
)
server.registerResource('language', 'ink://docs/language', { mimeType: 'text/markdown' }, (uri) => ({
  contents: [
    {
      uri: uri.href,
      mimeType: 'text/markdown',
      text: readFileSync(new URL('../docs/language.md', import.meta.url), 'utf8'),
    },
  ],
}))
server.registerResource('svg', 'ink://board/scene.svg', { mimeType: 'image/svg+xml' }, (uri) => ({
  contents: [{ uri: uri.href, mimeType: 'image/svg+xml', text: b.observe(undefined, false) }],
}))
server.server.onclose = () => b.close()
await server.connect(new StdioServerTransport())
