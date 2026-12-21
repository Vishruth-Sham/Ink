# Ink

A JavaScript pen, a shared vector scene, and a local whiteboard. A coding agent can draw, read geometry or pixels, and change specific objects while a person edits the same board.

Use the [MCP setup guide](docs/mcp.md) to connect Codex, Claude Code or another local stdio client. Ink supports editing and PNG previews in one call.

![Road bicycle drawn with Ink](renders/bicycle.png)

## Run locally

Use Node 22.13+ with built-in SQLite (tested with Node 26.5 on macOS).

```sh
npm ci
npm start
```

Open [the board](http://127.0.0.1:4317). A fresh board starts with the bicycle. Press Undo to take a fresh demo back to blank. For an isolated blank board, run `export INK_DB=.ink/blank.sqlite` in each participating terminal, then `INK_BLANK=1 npm start` in one. Set `PORT` to use another local port. Default storage is `.ink/board.sqlite`, relative to the working directory. The CLI works with the browser closed.

In another terminal in this directory, try this on the bicycle.

```sh
node src/cli.js spatial
node src/cli.js list
node src/cli.js eval 'text("Front wheel",18).bind(named("front wheel"),"below",33).name("caption");cursor(750,465)'
node src/cli.js observe .ink/look.png
node src/cli.js eval 'named("caption").fill("#335ef6")'
```

Open the PNG between edits. Use **F** in the browser to refit after an offscreen change. For a new board, start with the [language walkthrough](docs/language.md). The [agent guide](AGENTS.md) covers the external interface and [technical report](docs/report.md) covers the research, measurements and limitations.

## Board controls

- **V** selects and drags. Shift toggles multi-selection. Option/Alt selects a group member. Use the color swatch on a selection to recolor it. Delete removes the selection. Escape deselects.
- **P** draws freehand, **L** a line, **R** a rectangle, **O** an ellipse. **T** places text. Press Enter to commit. Double-click text to revise it. **E** removes a clicked mark.
- **H** or Space-drag pans. Use a trackpad, wheel, pinch gesture or zoom buttons. Click the percentage for 100%. **F** fits the drawing.
- Use ⌘/Ctrl Z and Shift ⌘/Ctrl Z for shared undo and redo. ⌘/Ctrl A selects top-level objects. The download icon exports SVG.
- The native pointer is yours. The blue marker tracks the agent's last drawing position, even when the agent is idle. Connected refers to the local board server.

## Gallery

Each example is a drawing program. Run `npm run examples` to regenerate the [SVG and PNG files](renders/) in isolated in-memory boards. The diagram examples include [parts.js](examples/parts.js) first. The [system drawing](examples/system.js) also gets a [second transaction](examples/fix.js).

| [Bicycle](examples/bicycle.js) | [Portrait](examples/face.js) | [Pattern](examples/pattern.js) |
| --- | --- | --- |
| ![](renders/bicycle.png) | ![](renders/face.png) | ![](renders/pattern.png) |
| [Network](examples/network.js) | [Transformer](examples/transformer.js) | [Perspective](examples/cube.js) |
| ![](renders/network.png) | ![](renders/transformer.png) | ![](renders/cube.png) |
| [Duck–rabbit study](examples/sketch.js) | [System before](examples/system.js) | [System after](examples/fix.js) |
| ![](renders/sketch.png) | ![](renders/system-before.png) | ![](renders/system.png) |

## Verification

`npm test` exercises the scene, isolation, persistence, editing, CLI and observations. `npm run compare` measures radial drawing source tokens and warm Ink execution and PNG rendering. No API keys, hosted services or model calls are needed.

This is a local experiment. Use trusted local accounts and keep the HTTP server on loopback. The full history includes drawing program source. Avoid putting secrets in programs.

## License

[MIT](LICENSE)

---

Built by [Vishruth Shambhat](https://vshamb.dev). More about this one [on my site](https://vshamb.dev/projects/ink).
