// The status route initially shared a segment with the queue's outgoing arrow.
const route = named('status route')
const shaft = get(route.inspect().children[0])
const worker = named('Workers')
shaft.reshape([
  [worker.bottom.x - 36, worker.bottom.y],
  [worker.bottom.x - 36, 228],
  [640, 228],
  [640, 330],
  [480, 330],
])
cursor(652, 266)
