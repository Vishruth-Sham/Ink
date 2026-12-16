# Connect Ink over MCP

Ink runs as a local stdio process. A client starts it once and sends tool calls over the same connection. Use Node 22.13+ and run `npm ci` in the checkout first. The client can launch Ink from any directory. The browser is optional. Run `npm start` in the project to watch and edit the same scene at [localhost](http://127.0.0.1:4317).

## Connect a client

Use absolute paths for Node and the script if the client has a different working directory or PATH. The following is a sample for a client with JSON configuration.

```json
{
  "mcpServers": {
    "ink": {
      "command": "node",
      "args": ["/absolute/path/to/Ink/src/mcp.js"]
    }
  }
}
```

For a single Codex session, launch from the Ink directory with this shell command. It passes the server configuration only to that invocation.

```sh
codex -c "mcp_servers.ink={command=\"$(command -v node)\",args=[\"$PWD/src/mcp.js\"]}"
```

For Claude Code, the following command registers the server for this checkout in your local settings.

```sh
claude mcp add --scope local ink -- "$(command -v node)" "$PWD/src/mcp.js"
```

Keep client approval settings appropriate for a shared drawing. Any client allowed to call drawing tools can change or delete marks. Grant access only to trusted clients. This integration does not run a public HTTP service. A cloud-only client needs a local bridge. An external whiteboard can display a PNG or import SVG. Native editing and two-way synchronization require an adapter for that board.

## Quick start

Call `ink_read` with `{}`. Check the returned revision, selection and viewport. On an empty board at revision 0, pass this to `ink_draw`.

```json
{
  "revision": 0,
  "code": "const a=rect(120,60).at(100,100).name('Web'), b=rect(120,60).rightOf(a,80).name('API'); text('Web').bind(a); text('API').bind(b); link(a,'right',b,'left')",
  "preview": true
}
```

The result includes the IDs, new revision and a PNG image block. Drag a box in the browser. Its label and line follow. Read `ink_changes` with the previous revision as `since` before your next edit. Use the latest revision for all writes. A stale revision rejects the transaction. If the response contains `previewError`, the edit committed. Read again to refresh the image without repeating the edit.

## Tools

| Name | Arguments | Result |
| --- | --- | --- |
| `ink_read` | Optional `ids`, `area`, `offset`, `preview` | Revision, viewport, cursors, selection, undo availability and up to 24 marks. Pass `next` as `offset` for more. |
| `ink_draw` | `revision`, `code`, optional `preview`, `area` | One atomic JS program. Returns IDs or counts for more than 12 changes of a kind. |
| `ink_inspect` | `ids` for 1–8 objects | Exact geometry, bindings, matrices, style, groups and authorship |
| `ink_changes` | `since` | Up to 20 events, with large ID lists summarized. Pass `next` as `since` to continue. |
| `ink_undo`, `ink_redo` | `revision`, optional `preview`, `area` | One shared transaction. Check the latest actor first. |
| `ink_export` | `format` of `png` or `svg`, optional `area` | A new file in the exports directory beside the database. Returns a path on the host. |

An area is a rectangle in world units, for example `{"x":0,"y":0,"width":420,"height":200}`. On reads the area filters by intersecting bounds. On writes it only crops the preview. An ID filter affects records only. SVG export changes the viewBox and keeps offscreen marks in the file. Use PNG when only the visible region should be shared.

For quick edits, batch operations in one program and leave preview off. To verify the result in the same call, set `preview` to true. Only call `ink_inspect` when compact bounds are insufficient. Clients supporting resources can fetch the [language reference](language.md) at `ink://docs/language` and the current vector scene at `ink://board/scene.svg`.

By default the MCP database is `.ink/board.sqlite` under the Ink checkout. Set `INK_DB` to the same absolute file path in all processes to select another board. Launch the server directly with Node, or use `npm run --silent mcp` to keep npm output off the protocol stream. Test with `npm test`. The stdio test uses a temporary directory and never writes to the default drawing.
