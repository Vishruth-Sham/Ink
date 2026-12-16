import test from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { Board } from '../src/board.js'

test('stdio tools share edits across clients, check revisions and return images', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ink-mcp-'))
  const file = join(dir, 'board.db')
  const local = new Board(file)
  const client = new Client({ name: 'test', version: '1' })
  try {
    await client.connect(
      new StdioClientTransport({
        command: process.execPath,
        args: [fileURLToPath(new URL('../src/mcp.js', import.meta.url))],
        cwd: dir,
        env: { INK_DB: file },
      }),
    )
    const call = (name, args = {}) => client.callTool({ name, arguments: args })
    const ok = async (...args) => {
      const r = await call(...args)
      assert(!r.isError, r.content[0].text)
      return JSON.parse(r.content[0].text)
    }
    assert.deepEqual((await client.listTools()).tools.map((t) => t.name).sort(), [
      'ink_changes',
      'ink_draw',
      'ink_export',
      'ink_inspect',
      'ink_read',
      'ink_redo',
      'ink_undo',
    ])
    assert.equal((await ok('ink_read')).revision, 0)
    const r = await call('ink_draw', {
      code: "const a=rect(100,60).at(80,80);text('Web').bind(a);link(a,'right',circle(30).at(260,80),'left')",
      revision: 0,
      preview: true,
    })
    assert.equal(r.content[1].mimeType, 'image/png')
    assert.equal(local.state().revision, 1)
    local.human('draw', [['move', 'i1', 20, 15]], 1)
    assert.equal((await call('ink_draw', { revision: 1, code: 'clear()' })).isError, true)
    assert.equal(
      (await call('ink_draw', { revision: 2, code: 'circle(1);throw Error("stop")' })).isError,
      true,
    )
    const { objects } = await ok('ink_inspect', { ids: ['i2', 'i4'] })
    assert.equal(objects[0].matrix[4], 100)
    assert.equal(objects[1].geometry.points[0].x, 150)
    assert.equal((await ok('ink_changes', { since: 1 })).events[0].actor, 'human')
    assert.equal((await ok('ink_undo', { revision: 2 })).revision, 3)
    assert.equal((await ok('ink_redo', { revision: 3 })).revision, 4)
    const area = { x: 220, y: 50, width: 80, height: 80 }
    const read = await call('ink_read', { area, preview: true })
    assert.equal(JSON.parse(read.content[0].text).objects.length, 2)
    assert.equal(Buffer.from(read.content[1].data, 'base64').readUInt32BE(16), 160)
    const svg = await ok('ink_export', { format: 'svg' })
    assert.match(readFileSync(svg.path, 'utf8'), /<svg/)
    assert.equal(
      readFileSync((await ok('ink_export', { format: 'png', area })).path).readUInt32BE(16),
      160,
    )
    for (const uri of ['ink://docs/language', 'ink://board/scene.svg'])
      assert((await client.readResource({ uri })).contents[0].text.length > 100)
  } finally {
    await client.close()
    local.close()
    rmSync(dir, { recursive: true, force: true })
  }
})
