import { imprint, planetPrint, rgba, paintSky, mist, sparkle } from './art.js'
import { frame, handles, sites, clamp } from './space.js'
import { random } from '../voyage/world.js'

export function backdrop(canvas, empty = false) {
  const w = Math.min(2100, Math.ceil(canvas.clientWidth * 1.25)),
    h = Math.min(1440, Math.ceil(canvas.clientHeight * 1.25))
  if (!w || !h) return
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d')
  paintSky(c, w, h)
  if (!empty) return
  // A stellar nursery for an empty archive. No pretend trips.
  c.save()
  const x = w * (w / h > 1.16 ? 0.7 : 0.5),
    y = h * (w / h > 1.16 ? 0.48 : 0.31)
  c.translate(x, y)
  c.rotate(-0.36)
  const r = Math.min(w * 0.4, h * 0.45),
    a = random(103)
  c.scale(r, r)
  c.globalCompositeOperation = 'lighter'
  mist(c, 0, 0, 1.2, [66, 99, 184], 0.6)
  for (let i = 0; i < 1850; i++) {
    const t = a() * Math.PI * 2,
      m = a() ** 1.4 + 0.035
    const k = t + m * 5
    const x = Math.cos(k) * m,
      y = Math.sin(k) * m * 0.36 + (a() - 0.5) * m * 0.09
    const ink = i % 3 ? [252, 179, 107] : [128, 192, 255]
    c.fillStyle = rgba(ink, a() * 0.6)
    c.fillRect(x, y, 0.0035, 0.0035)
    if (i % 5 === 0) mist(c, x, y, 0.018 + a() * 0.05, ink, 0.21)
    if (i % 53 === 0) sparkle(c, x, y, 0.011 + a() * 0.019)
  }
  for (let i = 1; i <= 5; i++) {
    c.beginPath()
    c.ellipse(0, 0, i * 0.22, i * 0.08, 0, 0, Math.PI * 2)
    c.lineWidth = 0.0016
    c.strokeStyle = '#ffedc940'
    c.stroke()
  }
  mist(c, 0, 0, 0.46, [255, 123, 61], 0.93)
  mist(c, 0, 0, 0.22, [255, 221, 122])
  mist(c, 0, 0, 0.1, [255, 239, 225])
  sparkle(c, 0, 0, 0.27)
  c.restore()
}

export function flatView(canvas, items, callback) {
  const layout = sites(items.length)
  let index = callback.index,
    all = callback.all,
    zoom = 1,
    turn = 0,
    tilt = 0
  const bodies = items.map((x) => imprint(x))
  let locations = []
  function draw() {
    const c = canvas.getContext('2d')
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    const k = Math.min(devicePixelRatio, 1.6, Math.sqrt(1900000 / (w * h)))
    canvas.width = w * k
    canvas.height = h * k
    c.scale(k, k)
    const f = frame(w, h, all)
    const x = w * f.x,
      y = h * f.y
    if (!all) {
      const b = bodies[index],
        radius = f.radius * zoom
      const shifted = { ...b, tilt: b.tilt + turn, angle: clamp(b.angle + tilt, 0.05, 0.72) }
      planetPrint(c, shifted, x, y, radius, { moon: true, resolution: w < 480 ? 320 : 560 })
      locations = []
      const pins = [
        [-0.43, 0.31],
        [0.47, 0.18],
        [0.19, -0.5],
      ].map(([a, b]) => ({
        x: x + radius * (a * Math.cos(turn) + b * Math.sin(turn)),
        y: y + radius * (a * Math.sin(turn) - b * Math.cos(turn)),
        visible: true,
      }))
      callback.frame([], pins, false, turn, tilt, zoom, 0)
      return
    }
    const s = (Math.min(w * (f.narrow ? 0.415 : 0.296), h * 0.52) / (layout.extent + 2)) * zoom
    const inclination = clamp(0.56 + tilt, 0.18, 0.91)
    for (const r of layout.tracks)
      if (r > 0) {
        c.beginPath()
        c.ellipse(x, y, r * s, r * s * inclination, -0.16, 0, Math.PI * 2)
        c.strokeStyle = '#c0d1fb55'
        c.lineWidth = 1
        c.stroke()
      }
    locations = layout.points.map(([px, py, pz], i) => {
      const u = px * Math.cos(turn) + pz * Math.sin(turn),
        v = pz * Math.cos(turn) - px * Math.sin(turn)
      const x1 = x + s * (u * 0.987 + v * 0.159 * inclination),
        y1 = y + s * (v * 0.987 * inclination - u * 0.159)
      const r = Math.max(
        3,
        Math.min(f.radius * 0.44, s * (1.33 + (v / (layout.extent + 1)) * 0.32)),
      )
      const info = bodies[i]
      if (r > 11 && items.length < 40) planetPrint(c, info, x1, y1, r, { resolution: 86 })
      else {
        mist(c, x1, y1, r * 2.9, info.colors[6], 0.45)
        const g = c.createLinearGradient(x1 - r * 0.69, y1 - r * 0.69, x1 + r * 0.69, y1 + r * 0.69)
        g.addColorStop(0, '#fff7e5')
        g.addColorStop(0.43, info.tint)
        g.addColorStop(1, '#1a2243')
        c.fillStyle = g
        c.beginPath()
        c.arc(x1, y1, r, 0, Math.PI * 2)
        c.fill()
      }
      return { x: x1, y: y1, r, visible: true }
    })
    callback.frame(locations, [], false, turn, tilt, zoom, 0)
  }
  const resize = new ResizeObserver(draw)
  resize.observe(canvas)
  const api = {
    select(n, overview = false) {
      index = n
      all = overview
      turn = tilt = 0
      zoom = 1
      draw()
    },
    drag(dx, dy) {
      turn += dx * 0.007
      tilt = clamp(tilt + dy * 0.004, -0.37, 0.35)
      draw()
    },
    zoom(s) {
      zoom = clamp(zoom * s, 0.64, all ? 4 : 2)
      draw()
    },
    reset() {
      api.select(index, all)
    },
    pick(x, y) {
      const hits = locations
        .map((p, i) => ({ i, r: p.r, d: Math.hypot(p.x - x, p.y - y) }))
        .sort((a, b) => a.d - b.d)
      const near = hits[0]
      if (!near || near.d > Math.max(near.r, 24)) return false
      callback.pick(near.i)
      return true
    },
    dispose() {
      resize.disconnect()
      detach()
    },
  }
  const detach = handles(canvas, api)
  draw()
  return api
}
