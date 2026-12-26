// The saved world is a self-contained edition. Neither a random seed nor a second
// model request can reproduce generated prose. Keep the traveler's input out of it.
export const biomes = ['snow_islands', 'cloud_harbor', 'tide_bay', 'night_cafe']
export const palettes = ['apricot_dusk', 'violet_night', 'mint_morning', 'coral_evening']
export const props = ['lighthouse', 'balloon', 'sailboat', 'coffee_house']
export const skies = ['paper_planes', 'stardust', 'gulls', 'lanterns']
export const colors = ['#b83922', '#58479f', '#006b70', '#97385a']
export function check(condition) {
  if (!condition) throw new Error('invalid')
}
export function clean(value, max = 100) {
  check(
    typeof value === 'string' &&
      value.trim().length > 0 &&
      [...value].length <= max &&
      !/[<>\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(value) &&
      !/(https?:\/\/|data:|javascript:|sk-[\w-]{12}|OA-[a-f0-9]{64})/i.test(value),
  )
  return value.trim()
}
export function one(v, list) {
  check(list.includes(v))
  return v
}
export function number(v, limit = 4294967295) {
  check(Number.isInteger(v) && v >= 0 && v <= limit)
  return v
}
export function validateWorld(w, locale) {
  const zh = locale === 'zh'
  const clip = (x, a, b) => clean(x, zh ? a : b)
  check(
    Array.isArray(w.landmarks) &&
      w.landmarks.length === 3 &&
      Array.isArray(w.stops) &&
      w.stops.length === 3,
  )
  const landmarks = w.landmarks.map((n) => clip(n, 12, 30))
  check(new Set(landmarks).size === 3)
  const stops = w.stops.map((pair, i) => {
    check(Array.isArray(pair) && pair.length === 2)
    const options = pair.map((x) => clip(x, 44, 100))
    check(
      options[0] !== options[1] &&
        options.every((x) => x.toLowerCase().includes(landmarks[i].toLowerCase())),
    )
    return options
  })
  const { biome, palette, landmark, sky, rings } = w.scene
  return {
    name: clip(w.name, 12, 32),
    tagline: clip(w.tagline, 34, 75),
    law: clip(w.law, 34, 65),
    gift: clip(w.gift, 30, 57),
    resident: clip(w.resident, 24, 48),
    landmarks,
    stops,
    scene: {
      biome: one(biome, biomes),
      palette: one(palette, palettes),
      landmark: one(landmark, props),
      sky: one(sky, skies),
      rings: number(rings, 2),
    },
  }
}
export function validateTrip(row) {
  const locale = one(row.locale, ['zh', 'en'])
  check(
    row.schemaVersion === 1 &&
      row.rendererVersion === 1 &&
      typeof row.uid === 'string' &&
      /^[0-9a-f-]{36}$/.test(row.uid),
  )
  const letters = row.letters.map((l) => ({
    text: clean(l.text, 600),
    role: number(l.role, 2),
    swap: number(l.swap, 7),
    source: clean(l.source, 128),
  }))
  check(letters.length <= 12)
  return {
    schemaVersion: 1,
    rendererVersion: 1,
    uid: row.uid,
    locale,
    seed: number(row.seed),
    swap: number(row.swap, 7),
    i: number(row.i, 8),
    mood: number(row.mood, 2),
    choice: number(row.choice, 2),
    created: number(row.created, 8640000000000000),
    action: row.action ? clean(row.action, 120) : null,
    source: clean(row.source, 128),
    ...(row.pair
      ? {
          pair: {
            a: number(row.pair.a, 3),
            b: number(row.pair.b, 3),
            seat: one(row.pair.seat, ['A', 'B']),
          },
        }
      : {}),
    world: validateWorld(row.world, locale),
    letters,
  }
}
export function details(trip) {
  const { world: w, seed, swap } = trip
  const row = String(1 + ((seed >>> 12) % 32)).padStart(2, '0')
  const k = biomes.indexOf(w.scene.biome)
  return {
    ...trip,
    code: ['SNW', 'NIM', 'SEA', 'LUX'][k],
    name: w.name,
    tag: w.tagline,
    law: w.law,
    gift: w.gift,
    radio: w.tagline,
    color: colors[palettes.indexOf(w.scene.palette)],
    stops: w.stops.map((pair, i) => pair[(swap >> i) & 1]),
    seat: row + (trip.pair?.seat || 'A'),
    id: seed.toString(36).toUpperCase().padStart(7, '0'),
    gate: 'S' + String(k + 1).padStart(2, '0'),
    boarding:
      String(6 + ((seed >>> 8) % 16)).padStart(2, '0') +
      ':' +
      String((seed % 12) * 5).padStart(2, '0'),
    flight: 'OA' + (100 + ((seed >>> 4) % 900)),
  }
}
export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
