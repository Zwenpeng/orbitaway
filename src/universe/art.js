// Palette and physical dimensions are derived from the signed ticket.
// Coordinates are normalized so the same art can be printed and viewed at any size.
import { random, biomes, palettes } from '../voyage/world.js'
import { effectsAt } from './journal.js'

const spectra = [
  // night, ocean, shallows, land, summits, glacial light, atmosphere, ring dust
  ['11102f', '672344', 'd24a35', 'fe7535', 'ffba66', 'fff3c9', 'ff925d', 'ffc482'],
  ['101735', '312663', '7665ac', 'c38bc0', 'edabc0', 'fff1cc', 'aaa3ff', 'ffcb9c'],
  ['061732', '07516a', '2cb7b4', '76dac6', 'ffe494', 'fffbe6', '85efff', 'fce0a9'],
  ['25132a', '752347', 'ce405e', 'ff8a69', 'ffc57c', 'fff3cc', 'ff9087', 'ffc79b'],
  ['0c1434', '1c3c75', '3f8bca', '87c9f1', 'cce6f2', 'ffffed', '75caff', 'ffdab0'],
  ['131c2f', '174451', '35787d', '75a883', 'ffd489', 'fdf3d2', '8be1dc', 'ffbc7e'],
  ['180f30', '55224a', 'a7485f', 'da8b5c', 'ffd277', 'fff3c7', 'ffa394', 'ffdd96'],
  ['100d30', '312375', '525bb5', '828acf', 'ffb8a8', 'fff4ce', 'a9c5ff', 'cabaff'],
]
const rgb = (hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16))
export const rgba = (c, a = 1) => 'rgba(' + c.join(',') + ',' + a + ')'
export const canvas = (w, h = w) => {
  const node = document.createElement('canvas')
  node.width = w
  node.height = h
  return node
}
export function imprint(x, stage) {
  const s = x.world.scene,
    k = biomes.indexOf(s.biome),
    p = palettes.indexOf(s.palette)
  const seed = x.paintSeed ?? (x.seed ^ Math.imul(x.i + 3, 2654435761)) >>> 0
  const r = random(seed ^ 11777)
  const effects = x.effects || effectsAt(x, stage)
  const tone = (p + (r() > 0.55 ? 4 : 0)) % 8
  const colors = spectra[tone].map(rgb)
  const kind = [0, 1, 2, 3][k]
  // The form reflects recent changes even from orbit.
  if (effects.includes('garden')) {
    colors[3] = [93, 179, 133]
    colors[4] = [252, 181, 175]
  }
  if (effects.includes('ferry')) colors[2] = [50, 180, 210]
  if (effects.includes('aurora')) colors[6] = [86, 248, 194]
  if (effects.includes('festival')) colors[7] = [253, 137, 129]
  return {
    seed,
    kind,
    tone,
    colors,
    effects,
    tint: rgba(colors[4]),
    haze: rgba(colors[6]),
    rings: s.rings,
    tilt: (r() < 0.74 ? -1 : 1) * (0.22 + r() * 0.41),
    angle: 0.21 + r() * 0.26,
    longitude: 0.1 + r() * 0.8,
    shift: r() * 194,
    scale: 1.1 + 1.6 * r(),
    moon: r(),
    key: [seed, tone, kind, s.rings, ...effects].join('.'),
  }
}
const tau = Math.PI * 2
export function mist(c, x, y, size, ink, a = 1) {
  const g = c.createRadialGradient(x, y, 0, x, y, size)
  g.addColorStop(0, rgba(ink, a))
  g.addColorStop(0.26, rgba(ink, a * 0.49))
  g.addColorStop(0.58, rgba(ink, a * 0.13))
  g.addColorStop(1, rgba(ink, 0))
  c.fillStyle = g
  c.fillRect(x - size, y - size, size * 2, size * 2)
}
export function sparkle(c, x, y, r, color = '#fff6d3') {
  c.save()
  c.translate(x, y)
  c.scale(r, r)
  c.fillStyle = color
  c.beginPath()
  c.moveTo(0, -1)
  for (let i = 0; i < 4; i++) {
    c.quadraticCurveTo(0, 0, 1, 0)
    c.rotate(Math.PI / 2)
  }
  c.fill()
  c.restore()
}
// Tiled noise with octave offsets, used for print grain, interstellar clouds,
// and the low-power orthographic version of a planet.
const rng = random(5331)
const values = Float32Array.from({ length: 65536 }, () => rng())
const smooth = (x) => x * x * (3 - 2 * x)
export function noise(x, y) {
  const a = Math.floor(x),
    b = Math.floor(y),
    u = smooth(x - a),
    v = smooth(y - b)
  const p = (a + b * 256) & 65535
  return (
    (1 - v) * (values[p] * (1 - u) + values[(p + 1) & 65535] * u) +
    v * (values[(p + 256) & 65535] * (1 - u) + values[(p + 257) & 65535] * u)
  )
}
function fb(x, y) {
  return (
    noise(x, y) * 0.5 +
    noise(2.09 * x + 15, 2.09 * y) * 0.25 +
    noise(4.22 * x, 4.22 * y + 44) * 0.15 +
    noise(x * 9.3, y * 9.3) * 0.07 +
    noise(x * 19.7 + 9, y * 19.7) * 0.03
  )
}
let universe
export function galaxy() {
  if (universe) return universe
  const low = canvas(992, 620),
    w = low.width,
    h = low.height,
    c = low.getContext('2d')
  const img = c.createImageData(w, h),
    d = img.data
  const r = random(4921)
  for (let i = 0; i < d.length; i += 4) {
    const x = ((i / 4) % w) / w,
      y = Math.floor(i / 4 / w) / h
    const a = x * 5.3,
      b = y * 4.5
    const n = fb(a - 1, b + 3)
    const lane = y - 0.89 + x * 0.71 + (n - 0.5) * 0.36 + Math.sin(x * 5) * 0.06
    const detail = fb(a * 4 + n * 3, b * 4 - 1)
    const sheet = fb(a * 1.8 + detail * 2, b * 1.9 + 7 + n)
    const nebulosity = Math.max(0, (sheet - 0.32) * 1.9 + (detail - 0.42) * 0.72)
    const fog = Math.exp(-lane * lane * 18) * (0.25 + nebulosity) * (0.6 + x * 0.5)
    const hot = Math.exp(-lane * lane * 61) * Math.pow(nebulosity, 2.25)
    const shadow = Math.max(
      0,
      1 - Math.exp(-Math.pow((lane + 0.014 + detail * 0.06) * 28, 2)) * 0.68,
    )
    const flare = Math.exp(-((x - 0.63) ** 2 + (y - 0.5) ** 2) * 8)
    const v = (r() - 0.5) * 5 + 4 * detail
    d[i] = 5 + v + 6 * flare + fog * (9 + n * 25) * shadow + hot * 117
    d[i + 1] = 12 + v + 16 * flare + fog * (17 + detail * 31) * shadow + hot * 61
    d[i + 2] = 29 + v + 26 * flare + fog * (32 + sheet * 41) * shadow + hot * 60
    d[i + 3] = 255
  }
  c.putImageData(img, 0, 0)
  universe = canvas(1984, 1240)
  const a = universe.getContext('2d')
  a.drawImage(low, 0, 0, 1984, 1240)
  a.globalCompositeOperation = 'lighter'
  mist(a, 1770, 270, 680, [127, 66, 51], 0.38)
  mist(a, 860, 810, 830, [31, 86, 114], 0.27)
  mist(a, 410, 920, 660, [139, 64, 98], 0.22)
  mist(a, 1320, 660, 640, [65, 29, 84], 0.24)
  for (let i = 0; i < 14600; i++) {
    const x = r() * 1984,
      y = r() * 1240
    const clump = Math.exp(-Math.pow((y / 1240 - 0.89 + (x / 1984) * 0.71) * 9, 2))
    const l = r() ** 4
    const size = 0.2 + l * 1.05
    a.fillStyle = rgba(
      i % 5 === 0 ? [255, 205, 156] : [181, 210, 253],
      Math.min(1, 0.08 + l * r() * 0.56 + clump * 0.19),
    )
    a.fillRect(x, y, size, size)
    if (i % 109 === 0) {
      const color = i % 3 ? [178, 207, 255] : [255, 204, 152]
      mist(a, x, y, 6 + r() * 16, color, 0.34)
      sparkle(a, x, y, 2 + r() ** 3 * 10, rgba(color, 0.8))
    }
  }
  a.globalCompositeOperation = 'source-over'
  return universe
}
export function paintSky(c, w, h, x = 0.62) {
  const sky = galaxy()
  const k = Math.max(w / sky.width, h / sky.height)
  c.drawImage(
    sky,
    (w - sky.width * k) * x,
    (h - sky.height * k) * 0.5,
    sky.width * k,
    sky.height * k,
  )
}

const orbs = new Map()
export function sphere(info, resolution = 320, turn = 0) {
  const key = info.key + '-' + resolution + '-' + turn
  if (orbs.has(key)) return orbs.get(key)
  const surface = canvas(resolution),
    c = surface.getContext('2d')
  const img = c.createImageData(resolution, resolution),
    d = img.data
  const { colors, tone, kind, shift, scale } = info
  const r = random(info.seed)
  const size = resolution * 0.5,
    phase = shift + turn
  const beams = info.effects.includes('beacon') || info.effects.includes('festival')
  for (let i = 0; i < d.length; i += 4) {
    const x = (((i / 4) % resolution) + 0.5) / size - 1,
      y = (Math.floor(i / 4 / resolution) + 0.5) / size - 1
    const q = x * x + y * y
    if (q > 1) continue
    const z = Math.sqrt(1 - q),
      u = x * scale + phase + z * 0.6,
      v = y * scale + tone
    const hill = fb(u + z, v)
    const wobble = (fb(u * 3, v * 2 + 7) - 0.5) * 0.35
    const band = fb(u * 1.4 + wobble, v * (kind === 1 ? 10 : 3.7) + hill * 2 + wobble)
    const air = fb(u * 2.7 + hill, v * 6 + wobble)
    const ridge = Math.max(
      0,
      Math.min(
        3.99,
        (hill * 0.8 + band * 1.3 + air * 0.55 - 1.32) * 4.2 +
          1.75 +
          (kind === 0 ? 0.9 * Math.pow(Math.abs(y), 4) : 0),
      ),
    )
    const base = Math.floor(ridge) + 1,
      f = ridge % 1
    const light = -0.66 * x - 0.59 * y + 0.36 * z
    const sunlight = Math.max(0, Math.min(1, light + 0.2)) ** 0.72
    const cloud = Math.max(0, air - 0.55) * 1.75
    const glow = Math.pow(1 - z, 3) * (0.6 + sunlight)
    const lights = light < 0 && band > 0.59 && r() > (beams ? 0.82 : 0.96) ? r() * 0.87 : 0
    const grain = (r() - 0.5) * 12
    for (let k = 0; k < 3; k++) {
      const ink = colors[base][k] * (1 - f) + colors[base + 1][k] * f
      const warm = ink * (1 - cloud) + cloud * colors[5][k]
      d[i + k] =
        warm * (0.12 + sunlight * 0.96) +
        colors[0][k] * (1 - sunlight) +
        colors[6][k] * glow +
        colors[4][k] * lights +
        grain
    }
    d[i + 3] = Math.min(255, (1 - q) * size * 190)
  }
  c.putImageData(img, 0, 0)
  if (!turn) {
    orbs.set(key, surface)
    if (orbs.size > 26) orbs.delete(orbs.keys().next().value)
  }
  return surface
}
export function planetPrint(c, info, x, y, r, opts = {}) {
  c.save()
  c.translate(x, y)
  c.scale(r, r)
  c.rotate(info.tilt)
  const { colors, rings } = info
  if (opts.aura !== false) mist(c, -0.24, -0.22, 2.16, colors[6], 0.44)
  const band = (front) => {
    if (!rings) return
    const rng = random(info.seed ^ 31)
    for (let i = 0; i < 100; i++) {
      const radius = 1.24 + i * 0.006 + (rings === 2 && i > 65 ? 0.06 : 0)
      c.beginPath()
      c.ellipse(0, 0, radius, radius * info.angle, 0, front ? 0 : Math.PI, front ? Math.PI : tau)
      c.lineWidth = 0.008
      const a = i < 12 ? 0.07 : i > 85 ? 0.14 : i === 59 ? 0.05 : 0.46
      c.strokeStyle = rgba(
        i % 3 ? colors[7] : colors[5],
        a * (0.32 + 0.68 * rng()) * (front ? 1 : 0.67),
      )
      c.stroke()
    }
  }
  band(false)
  const disk = opts.disk || sphere(info, opts.resolution || (r < 64 ? 86 : r < 148 ? 224 : 560))
  c.drawImage(disk, -1, -1, 2, 2)
  c.beginPath()
  c.arc(0, 0, 1, 0, tau)
  const rim = c.createLinearGradient(-1, -1, 0.8, 0.8)
  rim.addColorStop(0, '#fffde5')
  rim.addColorStop(0.58, rgba(colors[6], 0.7))
  rim.addColorStop(1, rgba(colors[6], 0.08))
  c.strokeStyle = rim
  c.lineWidth = 0.008
  c.stroke()
  band(true)
  if (opts.moon) {
    c.fillStyle = '#11172b'
    const grad = c.createRadialGradient(1.17, -0.81, 0, 1.2, -0.78, 0.11)
    grad.addColorStop(0, rgba(colors[5]))
    grad.addColorStop(0.46, rgba(colors[4]))
    grad.addColorStop(0.78, '#302844')
    grad.addColorStop(1, '#101530')
    c.fillStyle = grad
    c.beginPath()
    c.arc(1.24, -0.74, 0.111, 0, tau)
    c.fill()
  }
  c.restore()
}
