const $ = (s) => document.querySelector(s),
  canvas = $('#canvas'),
  world = $('#world'),
  art = $('#art'),
  overlay = $('#overlay'),
  preview = $('#preview'),
  label = $('#label'),
  status = $('#status')
const colors = ['#202634', '#365bf4', '#8647de', '#ea4b35', '#ff9c21', '#139b76', '#ffffff']
let fitted = true,
  previousWidth = innerWidth,
  previousHeight = innerHeight
let color = colors[0],
  tool = 'select',
  camera = { x: 0, y: 0, z: 1 },
  selected = [],
  pointer = null,
  drag,
  space = false,
  scene = { revision: -1 },
  editing = false,
  dirty = false,
  online = false
const objects = new Map(),
  buttons = {},
  keys = {}
function button(parent, icon, title, fn) {
  const el = document.createElement('button')
  el.title = title
  el.setAttribute('aria-label', title)
  if (icon) el.innerHTML = '<b style="--icon:url(/icons/' + icon + '.svg)"></b>'
  el.onclick = fn
  $(parent).append(el)
  return el
}
const divider = (p) => $(p).append(document.createElement('i'))
const undo = button('#history', 'undo-2', 'Undo (⌘Z)', () => edit([], 'undo')),
  redo = button('#history', 'redo-2', 'Redo (⇧⌘Z)', () => edit([], 'redo'))
for (const [name, icon, key] of [
  ['select', 'mouse-pointer-2', 'v'],
  ['hand', 'hand', 'h'],
  ['pencil', 'pencil', 'p'],
  ['line', 'slash', 'l'],
  ['rect', 'square', 'r'],
  ['circle', 'circle', 'o'],
  ['text', 'type', 't'],
  ['eraser', 'eraser', 'e'],
]) {
  if (name === 'pencil') divider('#tools')
  keys[key] = name
  buttons[name] = button(
    '#tools',
    icon,
    name[0].toUpperCase() + name.slice(1) + ' (' + key.toUpperCase() + ')',
    () => choose(name),
  )
}
divider('#tools')
const palette = $('#palette'),
  swatch = button('#tools', '', 'Color', () => (palette.hidden = !palette.hidden))
swatch.innerHTML = '<span id="color"></span>'
$('#color').style.background = color
for (const c of colors) {
  const btn = button('#palette', '', c, () => {
    color = c
    $('#color').style.background = c
    palette.hidden = true
    if (selected.length)
      edit(
        selected.map((id) => [
          'style',
          id,
          { [objects.get(id).style.stroke === 'none' ? 'fill' : 'stroke']: c },
        ]),
      )
  })
  btn.innerHTML = '<span style="background:' + c + ';border:1px solid #0002"></span>'
}
button('#zoom', 'minus', 'Zoom out', () => zoom(0.8))
const percent = button('#zoom', '', 'Actual size', () => zoom(1 / camera.z))
percent.id = 'percent'
button('#zoom', 'plus', 'Zoom in', () => zoom(1.25))
divider('#zoom')
button('#zoom', 'scan', 'Fit drawing (F)', () => fit(scene.frame))
function choose(t) {
  tool = t
  canvas.dataset.tool = t
  palette.hidden = true
  canvas.style.cursor = { select: 'default', hand: 'grab', text: 'text' }[t] || 'crosshair'
  for (const [k, v] of Object.entries(buttons)) v.setAttribute('aria-pressed', k === t)
  if (t !== 'select') select([])
}
function select(ids) {
  selected = ids.filter((id) => objects.has(id))
  const pad = 5 / camera.z
  overlay.innerHTML = selected
    .map((id) => {
      const { x, y, width, height } = objects.get(id).bounds
      return (
        '<rect x="' +
        (x - pad) +
        '" y="' +
        (y - pad) +
        '" width="' +
        (width + pad * 2) +
        '" height="' +
        (height + pad * 2) +
        '" stroke="#365bf4" stroke-width="' +
        1.4 / camera.z +
        '" fill="#365bf409"/>'
      )
    })
    .join('')
  dirty = true
}
const toWorld = ({ x, y }) => ({ x: (x - camera.x) / camera.z, y: (y - camera.y) / camera.z })
function paint() {
  const { x, y, z } = camera
  world.setAttribute('transform', 'translate(' + x + ' ' + y + ') scale(' + z + ')')
  percent.textContent = Math.round(z * 100) + '%'
  const p = scene.cursors?.agent,
    agent = $('#agent')
  agent.hidden = !p
  if (p) agent.style.transform = 'translate(' + (x + p.x * z) + 'px,' + (y + p.y * z) + 'px)'
  select(selected)
}
function fit(b) {
  fitted = true
  const z = Math.max(0.005, Math.min(1.3, (innerWidth - 48) / b.width, (innerHeight - 165) / b.height))
  camera = {
    x: innerWidth / 2 - (b.x + b.width / 2) * z,
    y: innerHeight / 2 - 15 - (b.y + b.height / 2) * z,
    z,
  }
  paint()
}
function zoom(k, x = innerWidth / 2, y = innerHeight / 2) {
  fitted = false
  const p = toWorld({ x, y }),
    z = Math.max(0.005, Math.min(64, camera.z * k))
  camera = { x: x - p.x * z, y: y - p.y * z, z }
  paint()
}
function receive(data) {
  if (data.revision < scene.revision) return
  const initial = scene.revision < 0,
    changed = data.revision !== scene.revision
  scene = data
  online = true
  if (data.order) {
    const keep = new Set(data.order)
    for (const [id, o] of objects)
      if (!keep.has(id)) {
        o.el?.remove()
        objects.delete(id)
      }
    for (const o of data.objects) {
      objects.get(o.id)?.el?.remove()
      if (o.svg) {
        art.insertAdjacentHTML('beforeend', o.svg)
        o.el = document.getElementById(o.id)
      }
      objects.set(o.id, o)
    }
    let next = art.firstElementChild
    for (const id of data.order) {
      const el = objects.get(id).el
      if (!el) continue
      if (el !== next) art.insertBefore(el, next)
      next = el.nextElementSibling
    }
  }
  undo.disabled = !data.undo
  redo.disabled = !data.redo
  if (initial && data.viewport && data.fitted === false) {
    fitted = false
    const v = data.viewport,
      z = Math.min(innerWidth / v.width, innerHeight / v.height)
    camera = {
      x: innerWidth / 2 - (v.x + v.width / 2) * z,
      y: innerHeight / 2 - (v.y + v.height / 2) * z,
      z,
    }
    selected = data.selection
    paint()
  } else if (initial) {
    selected = data.selection
    fit(data.frame)
  } else if (changed) paint()
  else if (data.agentAt !== lastAgent) paint()
  lastAgent = data.agentAt
  showStatus()
}
let lastAgent
function showStatus() {
  status.textContent = !online
    ? 'Offline'
    : editing
      ? 'Saving'
      : scene.running
        ? 'Agent drawing'
        : scene.failed
          ? 'Program failed'
          : Date.now() - scene.agentAt < 1600
            ? 'Agent updated'
            : 'Connected'
  status.className = !online || scene.failed ? 'off' : editing || scene.running ? 'busy' : ''
}
async function request(url, body) {
  const res = await fetch(
    url,
    body
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
      : {},
  )
  const data = await res.json()
  if (!res.ok) throw Error(data.error)
  return data
}
let timer
function notice(msg) {
  const el = $('output')
  el.textContent = msg
  el.hidden = false
  clearTimeout(timer)
  timer = setTimeout(() => (el.hidden = true), 3000)
}
async function edit(ops, action = 'draw', revision = scene.revision) {
  if (editing || scene.revision < 0) return
  editing = true
  showStatus()
  try {
    receive(await request('/edit', { revision, action, ops }))
  } catch (e) {
    notice(e.message)
  } finally {
    editing = false
    showStatus()
  }
}
async function poll() {
  try {
    if (!drag && !editing && label.hidden) {
      const rev = scene.revision,
        data = await request('/scene?since=' + rev)
      if (!drag && !editing && label.hidden && rev === scene.revision) receive(data)
    }
  } catch {
    online = false
    showStatus()
  } finally {
    setTimeout(poll, 350)
  }
}
setInterval(() => {
  if (!dirty || scene.revision < 0) return
  dirty = false
  request('/view', {
    fitted,
    cursor: pointer && toWorld(pointer),
    selection: selected,
    viewport: {
      ...toWorld({ x: 0, y: 0 }),
      width: innerWidth / camera.z,
      height: innerHeight / camera.z,
    },
  }).catch(() => (dirty = true))
}, 125)
function write(p, id) {
  const g = objects.get(id)?.geometry,
    rev = scene.revision
  label.hidden = false
  label.value = g?.text || ''
  label.style.left = p.x * camera.z + camera.x + 'px'
  label.style.top = p.y * camera.z + camera.y + 'px'
  label.focus()
  label.select()
  label.onkeydown = (e) => {
    if (e.key === 'Enter') label.blur()
    if (e.key === 'Escape') {
      label.value = ''
      label.blur()
    }
  }
  label.onblur = () => {
    label.hidden = true
    if (label.value.trim())
      edit(
        id
          ? [['reshape', id, label.value, g.size, g.weight]]
          : [
              ['create', null, 'text', [label.value, 20]],
              ['at', '$', p],
              ['style', '$', { fill: color }],
            ],
        'draw',
        rev,
      )
    choose('select')
  }
}
function leaves(id) {
  const o = objects.get(id)
  return o.children ? o.children.flatMap(leaves) : [o.el]
}
canvas.onpointerdown = (e) => {
  if (editing || drag || scene.revision < 0 || !label.hidden) return
  palette.hidden = true
  const p = toWorld(e),
    id = objects.has(e.target.id) ? e.target.id : null,
    t = space || e.button === 1 ? 'hand' : tool
  if (t === 'text') return write(p)
  if (t === 'eraser') return id && edit([['remove', id]])
  if (t === 'select') {
    if (!id) {
      select([])
      return
    }
    let target = id
    if (!e.altKey) {
      const parents = new Map(
        [...objects.values()].flatMap((o) => o.children?.map((k) => [k, o.id]) ?? []),
      )
      while (parents.has(target)) target = parents.get(target)
    }
    if (e.shiftKey)
      select(selected.includes(target) ? selected.filter((k) => k !== target) : [...selected, target])
    else if (!selected.includes(target)) select([target])
    if (!selected.length) return
  }
  canvas.setPointerCapture(e.pointerId)
  drag = {
    t,
    p,
    start: [e.x, e.y],
    camera: { ...camera },
    points: [p],
    els: t === 'select' ? selected.flatMap(leaves).map((el) => [el, el.getAttribute('transform')]) : [],
  }
}
canvas.onpointermove = (e) => {
  pointer = { x: e.x, y: e.y }
  dirty = true
  if (!drag) return
  const { p, t, start, points, els } = drag,
    q = toWorld(e),
    dx = q.x - p.x,
    dy = q.y - p.y
  if (t === 'hand') {
    fitted = false
    camera.x = drag.camera.x + e.x - start[0]
    camera.y = drag.camera.y + e.y - start[1]
    return paint()
  }
  if (t === 'select') {
    for (const [el, m] of els) el.setAttribute('transform', 'translate(' + dx + ' ' + dy + ') ' + m)
    overlay.setAttribute('transform', 'translate(' + dx + ' ' + dy + ')')
    return
  }
  const x = Math.min(p.x, q.x),
    y = Math.min(p.y, q.y),
    w = Math.abs(dx),
    h = Math.abs(dy)
  if (t === 'pencil' && points.length < 5000) points.push(q)
  const d =
    t === 'rect'
      ? 'M' + x + ' ' + y + 'h' + w + 'v' + h + 'h-' + w + 'Z'
      : 'M' + (t === 'pencil' ? points : [p, q]).map((a) => a.x + ',' + a.y).join('L')
  preview.innerHTML =
    t === 'circle'
      ? '<ellipse cx="' +
        (x + w / 2) +
        '" cy="' +
        (y + h / 2) +
        '" rx="' +
        w / 2 +
        '" ry="' +
        h / 2 +
        '"/>'
      : '<path d="' + d + '"/>'
  preview.setAttribute('fill', 'none')
  preview.setAttribute('stroke', color)
  preview.setAttribute('stroke-width', 2)
}
function cancel() {
  for (const [el, m] of drag?.els ?? []) el.setAttribute('transform', m)
  drag = null
  overlay.removeAttribute('transform')
  preview.replaceChildren()
}
canvas.onpointercancel = cancel
canvas.onpointerup = (e) => {
  if (!drag) return
  const { t, p, points } = drag,
    q = toWorld(e),
    dx = q.x - p.x,
    dy = q.y - p.y,
    w = Math.abs(dx),
    h = Math.abs(dy)
  cancel()
  if (t === 'hand' || (w + h < 1 / camera.z && points.length < 3)) return
  if (t === 'select') return edit(selected.map((id) => ['move', id, dx, dy]))
  const ops = []
  if (t === 'line') ops.push(['create', null, t, [p, q]])
  else if (t === 'pencil') ops.push(['create', null, 'polyline', [[...points.slice(0, 4999), q]]])
  else {
    if (!w || !h) return
    ops.push(
      ['create', null, t === 'circle' ? 'ellipse' : t, t === 'circle' ? [w / 2, h / 2] : [w, h]],
      ['at', '$', [(p.x + q.x) / 2, (p.y + q.y) / 2]],
    )
  }
  edit([...ops, ['style', '$', { stroke: color }]])
}
canvas.ondblclick = (e) => {
  if (objects.get(e.target.id)?.type === 'text') write(toWorld(e), e.target.id)
}
canvas.onwheel = (e) => {
  e.preventDefault()
  if (drag) return
  if (e.ctrlKey || e.metaKey || e.deltaMode || Math.abs(e.deltaY) >= 80)
    zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002)), e.x, e.y)
  else {
    fitted = false
    camera.x -= e.deltaX
    camera.y -= e.deltaY
    paint()
  }
}
window.onkeydown = (e) => {
  if (!label.hidden) return
  const k = e.key.toLowerCase(),
    mod = e.ctrlKey || e.metaKey
  if (k === 'escape') {
    cancel()
    choose('select')
    select([])
    return
  }
  if (drag) return
  if (k === ' ') {
    space = true
    e.preventDefault()
  } else if (mod && k === 'z') {
    e.preventDefault()
    edit([], e.shiftKey ? 'redo' : 'undo')
  } else if (mod && k === 'a') {
    e.preventDefault()
    const children = new Set([...objects.values()].flatMap((o) => o.children ?? []))
    select([...objects.keys()].filter((id) => !children.has(id)))
  } else if (mod) return
  else if (k === 'backspace' || k === 'delete') {
    e.preventDefault()
    if (selected.length) edit(selected.map((id) => ['remove', id]))
  } else if (k === 'f') fit(scene.frame)
  else if (keys[k]) choose(keys[k])
}
window.onkeyup = (e) => {
  if (e.key === ' ') space = false
}
window.onblur = () => {
  space = false
  cancel()
}
window.onresize = () => {
  if (fitted && scene.frame) fit(scene.frame)
  else {
    camera.x += (innerWidth - previousWidth) / 2
    camera.y += (innerHeight - previousHeight) / 2
    paint()
  }
  previousWidth = innerWidth
  previousHeight = innerHeight
}
choose('select')
poll()
