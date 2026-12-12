import { worlds } from './worlds.js'

const legacy = 'orbitaway.stamps.1'
const stamp = 'orbitaway.stamp.2.'
const star = 'orbitaway.rest.1.'
const ticket = 'orbitaway.saved.1.'
const codes = worlds.map((w) => w.code)

export const isPassportKey = (key) =>
  key === null || key === legacy || [stamp, star, ticket].some((prefix) => key.startsWith(prefix))
export const ticketKey = (trip) =>
  ticket + codes[trip.i] + '.' + trip.seed.toString(36) + '.' + trip.seat

// An explicit allowlist keeps text, names and postcard messages out of the passport.
export function encodeTicket(trip) {
  return JSON.stringify([trip.swap ?? 0, trip.souvenir ?? trip.i, !!trip.daily, !!trip.surprise])
}

export function decodeTicket(key, value) {
  try {
    if (!key.startsWith(ticket)) return null
    const m = /^([A-Z]{3})\.([a-z0-9]{1,7})\.([AB])$/.exec(key.slice(ticket.length))
    if (!m) return null
    const i = codes.indexOf(m[1]),
      seed = parseInt(m[2], 36)
    if (i < 0 || seed > 0xffffffff || seed.toString(36) !== m[2]) return null
    const a = JSON.parse(value)
    if (!Array.isArray(a) || a.length !== 4) return null
    const [swap, souvenir, daily, surprise] = a
    if (
      !Number.isInteger(swap) ||
      swap < 0 ||
      swap > 7 ||
      !Number.isInteger(souvenir) ||
      !codes[souvenir] ||
      typeof daily !== 'boolean' ||
      typeof surprise !== 'boolean'
    )
      return null
    return { i, seed, seat: m[3], swap, souvenir, daily, surprise }
  } catch {
    return null
  }
}

export function passport(getStorage = () => window.localStorage) {
  // Private mode and file viewers can deny reads or writes. Keep this tab usable.
  const cache = new Map()
  const state = { stamps: [], stars: [], tickets: [], persistent: true }
  function refresh() {
    if (state.persistent) {
      try {
        const storage = getStorage()
        const keys = Object.keys(storage).filter(isPassportKey)
        const values = keys.map((k) => [k, storage.getItem(k)])
        cache.clear()
        for (const [k, v] of values) cache.set(k, v)
      } catch {
        state.persistent = false
      }
    }
    let old
    try {
      old = JSON.parse(cache.get(legacy) || '[]')
    } catch {}
    state.stamps = codes.filter(
      (c) => (Array.isArray(old) && old.includes(c)) || cache.get(stamp + c) === '1',
    )
    state.stars = codes.filter((c) => cache.get(star + c) === '1')
    state.tickets = [...cache]
      .filter(([k]) => k.startsWith(ticket))
      .map(([k, v]) => decodeTicket(k, v))
      .filter(Boolean)
  }
  function write(k, v) {
    if (v === null) cache.delete(k)
    else cache.set(k, v)
    try {
      if (v === null) getStorage().removeItem(k)
      else getStorage().setItem(k, v)
    } catch {
      state.persistent = false
    }
  }
  function commit(k, v) {
    write(k, v)
    refresh()
  }
  refresh()
  return {
    state,
    refresh,
    visit: (code) => commit(stamp + code, '1'),
    rest: (code) => commit(star + code, '1'),
    has: (trip) => !!trip && state.tickets.some((s) => ticketKey(s) === ticketKey(trip)),
    keep: (trip) => commit(ticketKey(trip), encodeTicket(trip)),
    forget: (trip) => commit(ticketKey(trip), null),
    clear() {
      refresh()
      for (const k of [...cache.keys()]) write(k, null)
      refresh()
    },
  }
}
