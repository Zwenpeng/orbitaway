// Positions never depend on sorting or filtering in the library.
export const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
export function sites(count) {
  const tracks = [],
    points = []
  let r = count === 1 ? 0 : 4,
    i = 0
  while (i < count) {
    const slots = Math.min(count - i, Math.max(1, Math.floor(r * 0.85)))
    tracks.push(r)
    for (let j = 0; j < slots; j++) {
      const a = 2 * Math.PI * (j / slots + 0.11 * tracks.length)
      points.push([r * Math.cos(a), 0.45 * Math.sin(3 * a), r * Math.sin(a)])
      i++
    }
    r += 6
  }
  return { tracks, points, extent: r - 6 }
}
export function frame(width, height, all) {
  const narrow = width < 780
  const x = narrow ? 0.5 : all ? 0.62 : 0.65,
    y = narrow ? 0.51 : 0.48
  const radius = Math.min(height * (narrow ? 0.306 : 0.281), width * (narrow ? 0.254 : 0.162))
  return { x, y, radius, narrow }
}
export function handles(canvas, api) {
  const contacts = new Map(),
    controller = new AbortController()
  let distance = 0,
    moved = 0,
    lastTouch
  const on = (name, fn) =>
    canvas.addEventListener(name, fn, { signal: controller.signal, passive: false })
  const separation = () => {
    const [a, b] = [...contacts.values()]
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  on('pointerdown', (ev) => {
    if (ev.button !== 0) return
    canvas.setPointerCapture(ev.pointerId)
    contacts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY })
    moved = contacts.size > 1 ? 20 : 0
    if (contacts.size === 2) distance = separation()
    canvas.classList.add('grabbing')
  })
  on('pointermove', (ev) => {
    const last = contacts.get(ev.pointerId)
    if (!last) return
    const x = ev.clientX,
      y = ev.clientY,
      dx = x - last.x,
      dy = y - last.y
    contacts.set(ev.pointerId, { x, y })
    moved += Math.hypot(dx, dy)
    if (contacts.size === 2) {
      const n = separation()
      if (n > 0 && distance > 0) api.zoom(n / distance)
      distance = n
    } else if (moved > 3) api.drag(dx, dy)
  })
  function end(ev) {
    if (!contacts.delete(ev.pointerId)) return
    if (!contacts.size) canvas.classList.remove('grabbing')
    if (ev.type === 'pointerup' && moved < 5) {
      const r = canvas.getBoundingClientRect()
      const now = performance.now()
      if (!api.pick(ev.clientX - r.left, ev.clientY - r.top) && now - lastTouch < 290) api.reset()
      lastTouch = now
    }
  }
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) on(name, end)
  on('wheel', (ev) => {
    if (ev.ctrlKey || ev.metaKey) return
    ev.preventDefault()
    api.zoom(Math.exp(-clamp(ev.deltaY * (ev.deltaMode === 1 ? 18 : 1), -200, 200) * 0.0025))
  })
  return () => controller.abort()
}
