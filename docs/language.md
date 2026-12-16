# Ink language and agent interface

## First drawing

Save as pair.js and run `node src/cli.js execute pair.js`. This program works on any board with room around the given coordinates.

```js
const a = circle(40).at(100,100).name('origin')
const b = rect(120,60,8).rightOf(a,100).name('destination')
link(a,'right',b,'left').stroke('#365bf4',2)
text('Hello').above(a)
text('Client').bind(b)
cursor(b.right)
```

Run `node src/cli.js eval 'named("destination").move(40,80)'`. The line and Client label follow. Hello stays at its original position even if you move the circle. To make Hello follow as well, use `text('Hello').bind(a,'above')` in the initial program.

## Values and constructors

JavaScript runs synchronously inside a fresh QuickJS context. Functions, loops, conditionals, arrays and Math work. There is no DOM, Node API, module loader, timer or network API. Use plain JS files. The CLI joins multiple files into one scope in the order supplied. Each drawing constructor immediately inserts a persistent object and returns a chainable handle.

World units are independent of screen zoom. Positive x points right and positive y down. Ink angles are clockwise degrees from positive x. JavaScript trigonometry uses radians. A position can be `[x,y]`, `{x,y}` or a returned anchor.

| Expression | Meaning |
| --- | --- |
| `point(x,y)`, `polar(p,r,degrees)` | Plain coordinate values with x and y. No mark. |
| `dot(radius=2)`, `circle(r)`, `ellipse(rx,ry)` | Visible point or ellipse centered on the origin |
| `rect(width,height,cornerRadius=0)` | Centered rectangle |
| `line(p,q)`, `polyline([p,q,...])`, `polygon([p,q,r,...])` | Open segment, open chain or closed chain |
| `arc(center,r,start,end)` | Signed sweep end minus start up to one revolution |
| `bezier(p,control,q)`, `bezier(p,c1,c2,q)` | Quadratic or cubic curve |
| `path('M0 0 Q20 50 80 0 Z')` | SVG path data in local units |
| `text(value,size=18,weight=400)` | Single centered line, Arial with sans-serif fallback |
| `group(a,b,...)` or `group([a,b])` | Addressable collection, nestable with one parent per member |

## Handles

- Read `.id`, `.center`, `.top`, `.bottom`, `.left`, `.right`, `.width`, `.height` or `.bounds` (x, y, width, height). Sides are edge midpoints of world axis-aligned bounds. Bounds exclude strokes. Text uses measured advance and a 1.15 em height estimate.
- `.at(x,y)` or `.at(p)` centers the bounds. `.move(dx,dy)` translates. `.rotate(degrees,pivot?)`, `.scale(sx,sy=sx,pivot?)` and `.reflect('x' or 'y',pivot?)` default to the current center. Reflecting across x flips y. Matrix transforms also scale strokes.
- `.stroke(color,width?)`, `.fill(color)` or `.style({stroke,fill,width,opacity,dash})` merge supplied fields. Use hex, named colors or 'none', opacity 0–1 and a positive dash array. Empty dash clears dashing. Default stroke width is 2. Text and dots default to solid fill.
- `.name(s)` assigns a label. `named(s)` requires exactly one match. `get(id)` returns a handle, `all()` returns handles in drawing order, and `.inspect()` returns a detached record. Geometry is local. The SVG affine matrix [a,b,c,d,e,f] maps (x,y) to (ax+cy+e,bx+dy+f).
- `.reshape(...constructorArgs)` replaces local geometry on a leaf while retaining its ID, matrix and style. For a transformed path use local coordinates. `.clone()` creates new IDs, remaps internal bindings, drops external ones and omits names. `.front()` and `.back()` reorder paint. `.remove()` deletes a mark or subtree. `.ungroup()` releases members. Empty groups disappear. `clear()` removes all objects.
- Groups keep world-space children. A group transform acts on all descendants, while a child remains independently accessible. A group style propagates to its descendants. After group edits, live dependencies resolve again in world axes.
- `cursor(x,y)` or `cursor(p)` sets the blue pointer independently of geometry. It defaults to the center of the last touched object in scene order. Cursor-only actions do not advance the scene revision.

## Relationships

`.rightOf(a,gap)`, `.leftOf(a,gap)`, `.above(a,gap)`, `.below(a,gap)` use edge separation with a default of 12, centering on the other axis. `.centerIn(a)` matches centers. These are one-time placements. Negative gaps allow overlap. `align(items,side)` aligns to the first object. Use left, right or center for x and top, bottom or middle for y. `distribute(items,'horizontal' or 'vertical',gap?)` sorts spatially and equalizes edge gaps. With no gap it retains the outer extent.

A leaf can instead `.bind(target,relation='centerIn',gap=12)` with any placement name. `link(a,'right',b,'top')` makes a live line between anchors. Both kinds recompute when dependencies move, including after browser edits. They can depend on groups. Cycles abort the transaction. Directly transforming, placing or reshaping a follower detaches it. `.detach()` freezes the current geometry. Deleting a target freezes its dependents. Styling preserves bindings.

## CLI and SDK

Use `node src/cli.js` with the following arguments. Results are JSON on stdout except help. Errors are JSON on stderr with a nonzero exit. Writes accept an optional INK_REV environment variable to reject stale changes.

| Arguments | Result |
| --- | --- |
| `execute [file ...]`, `eval 'code'` | One atomic batch. Use - or no file for stdin. Returns revision, created, modified and removed IDs and changed bounds. |
| `inspect [id ...]`, `list [name]` | Full records for given IDs or the whole board. List gives only named objects, optionally filtered. |
| `query x y width height` | Objects whose world bounds intersect the region, including groups |
| `spatial` | Viewport, cursors, selection, frame, count, activity and undo availability. Browser data is last reported. |
| `changes [since]`, `history revision` | Events strictly after a revision, or one event with its program if applicable |
| `observe out.png [x y w h]`, `export out.svg [x y w h]` | Scene render with automatic framing or an explicit region. PNG uses a white background, up to 2× and 1600 pixels on its longer side. SVG stays scalable. |
| `undo`, `redo` | Shared history with monotonically increasing revisions and no ID recycling |

Use `--brief` before execute, eval or changes for counts. A no-op leaves the revision unchanged. Each changed object has author, created, modifiedBy and modified fields. Bindings can cause indirect modifications. The editor submits one batch per gesture. A new change after undo discards the redo branch while preserving the event log.

For a warm Node process import `Board` from [src/board.js](../src/board.js). Use `new Board()` or supply a SQLite filename or ':memory:'. Methods include `execute(source,expectedRevision?)`, `inspect(ids?)`, `query(region)`, `spatial()`, `changes(since)`, `event(revision)`, `undo(expectedRevision?)`, `redo(expectedRevision?)`, `observe(region?,png=true)` and `close()`. Regions use {x,y,width,height}. Observe returns PNG bytes or an SVG string. `capture` also returns the region and corresponding revision.
