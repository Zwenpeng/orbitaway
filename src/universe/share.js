// Strict export projection. Renderers do not receive a reference to the archive.
// Each still/animation is derived from this same public snapshot.
import { check, details, biomes, palettes } from '../voyage/world.js'
import { effectsAt, report, logOf, changes } from './journal.js'
export function sharePlan(
  rows,
  ids,
  { year = '', names = false, words = false, locale = 'zh' } = {},
) {
  check(new Set(ids).size === ids.length && ids.length > 0 && ids.length <= 12)
  const chosen = ids.map((uid) => rows.find((x) => x.uid === uid))
  check(chosen.every(Boolean))
  const stats = year ? report(chosen, year) : null
  if (stats) check(chosen.every((x) => stats.visits.some((v) => v.trip.uid === x.uid)))
  const items = chosen.map((x) => {
    const { code, seat, flight } = details(x)
    // In the yearbook, later changes must not repaint a previous year's outing.
    const stage = year
      ? logOf(x).events.filter((v) => new Date(v.at).getFullYear() <= Number(year)).length
      : undefined
    return {
      seed: x.seed,
      i: x.i,
      world: { scene: { ...x.world.scene } },
      effects: effectsAt(x, stage),
      code,
      ...(names ? { name: x.world.name } : {}),
      ...(words ? { law: x.world.law, gift: x.world.gift, flight, seat } : {}),
    }
  })
  return {
    items,
    year,
    locale,
    visits: stats?.visits.length || items.length,
    changes: stats?.events.length || 0,
    names,
    words,
  }
}

// Eight URL-safe characters per planet. Only shader inputs cross this boundary.
// A public star cannot be imported as a real boarding pass or diary entry.
export function skyCode(plan) {
  check(plan.items.length > 0 && plan.items.length <= 12)
  const bytes = new Uint8Array(plan.items.length * 6)
  const view = new DataView(bytes.buffer)
  plan.items.forEach((x, i) => {
    const { palette, biome, rings } = x.world.scene
    const paletteId = palettes.indexOf(palette),
      landId = biomes.indexOf(biome)
    check(paletteId >= 0 && landId >= 0)
    view.setUint32(i * 6, (x.seed ^ Math.imul(x.i + 3, 2654435761)) >>> 0)
    bytes[i * 6 + 4] = paletteId | (landId << 2) | (rings << 4)
    bytes[i * 6 + 5] = changes.reduce((n, v, j) => (x.effects.includes(v) ? n | (1 << j) : n), 0)
  })
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('/', '_')
    .replaceAll('+', '-')
}
export function readSky(code) {
  check(typeof code === 'string' && code.length % 8 === 0 && /^[a-zA-Z0-9_-]{8,96}$/.test(code))
  const bytes = Uint8Array.from(atob(code.replaceAll('_', '/').replaceAll('-', '+')), (v) =>
    v.charCodeAt(0),
  )
  const view = new DataView(bytes.buffer)
  return Array.from({ length: code.length / 8 }, (_, i) => {
    const form = bytes[i * 6 + 4],
      bits = bytes[i * 6 + 5]
    check(form < 48 && bits < 64)
    return {
      paintSeed: view.getUint32(i * 6),
      world: {
        scene: { biome: biomes[(form >> 2) & 3], palette: palettes[form & 3], rings: form >> 4 },
      },
      effects: changes.filter((_, k) => bits & (1 << k)),
    }
  })
}
