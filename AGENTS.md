# Drawing with Ink

Run from the project root. Use the same INK_DB as the person editing the board. The default is .ink/board.sqlite. Use a separate file for experiments. When connected, use [Ink MCP tools](docs/mcp.md). Start with `ink_read`, then batch changes with `ink_draw` using the current revision. Set `preview: true` for a PNG in the same call. The CLI fallback is `node src/cli.js`. The board UI is optional. See [language reference](docs/language.md).

## Work in short feedback loops

1. Read `node src/cli.js spatial`. Remember the revision and viewport. Check `list` for names, `changes N` for edits since N and `inspect i1 i2` for exact geometry and authors. IDs in this guide are examples. Query a region before assuming it is empty.
2. Run `node src/cli.js observe .ink/before.png` and actually view the file with your image tool. Append `x y width height` to capture a detail. World coordinates use positive y down. The PNG omits cursors, selection and UI. Its JSON response reports the world region.
3. Write a synchronous JavaScript program. Use centers, bounds and anchors instead of manually repeating coordinates. Give important objects unique names. Use `get("i7")` or `named("ring")` in later programs. Save useful functions in a separate JS file, then pass that file first to `execute`. Variables last one execution.
4. Use `INK_REV=N node src/cli.js execute program.js` with the actual observed revision. For short edits use `eval '...'`. A stale revision means someone edited the drawing. Read the delta and adapt. A failed program commits no scene changes. Use `--brief` before the command for dense batches.
5. Inspect the result and view a fresh PNG. Check for clipped labels, ambiguous crossings, missing strokes, unwanted occlusion and symmetry errors. Use `query x y width height` to find candidates and `inspect` to distinguish true overlaps from intersecting bounds. Correct only affected IDs. Reobserve. Describe anything still wrong.
6. Preserve human edits. A move or reshape on a follower breaks its binding. A move on its target updates the follower. Changing an old source file has no effect until run again. Replaying constructors adds new objects. Shared undo can undo someone else's latest change. Check the revision first. Reserve `clear()` for intentionally replacing the entire scene.

## Reproducible practice

Use a new scratch database. These commands run inside a subshell so they leave the active board choice alone.

```sh
(
  export INK_DB="$(mktemp -d)/practice.sqlite"
  node src/cli.js --brief execute examples/parts.js examples/system.js
  node src/cli.js observe .ink/before.png 435 90 415 295
  node src/cli.js query 643 148 24 24
  INK_REV=1 node src/cli.js execute examples/fix.js
  node src/cli.js changes 1
  node src/cli.js observe .ink/after.png 435 90 415 295
)
```

Create the output directory first with `mkdir -p .ink` on a fresh checkout. Compare the two images. The status path should now leave the workers from below. Keep domain-specific abstractions in example or user files. The runtime should know only drawing operations.
