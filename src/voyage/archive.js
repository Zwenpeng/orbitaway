import { check, number, clean, validateTrip } from './world.js'
import { worlds } from '../worlds.js'
import { decodeTicket, encodeTicket, ticketKey } from '../passport.js'
const codes = worlds.map((w) => w.code)
export function readProfile(p) {
  check(/^[A-Z0-9]{7}$/.test(p.id) && typeof p.id === 'string')
  return {
    id: p.id,
    name: clean(p.name, 22),
    galaxy: clean(p.galaxy, 28),
    avatar: number(p.avatar, 3),
  }
}
function classic(c) {
  const valid = (ids) => {
    check(Array.isArray(ids) && ids.every((id) => codes.includes(id)))
    return [...new Set(ids)]
  }
  check(Array.isArray(c.tickets) && c.tickets.length <= 3000)
  const tickets = c.tickets.map((x) => {
    number(x.i, 8)
    number(x.seed)
    check(['A', 'B'].includes(x.seat))
    const decoded = decodeTicket(ticketKey(x), encodeTicket(x))
    check(decoded)
    return decoded
  })
  return { tickets, stars: valid(c.stars), stamps: valid(c.stamps) }
}
export function inspectBackup(data) {
  check(data.format === 'orbitaway.v2' && Array.isArray(data.trips) && data.trips.length <= 500)
  const trips = data.trips.map(validateTrip)
  check(new Set(trips.map((x) => x.uid)).size === trips.length)
  return { trips, classic: classic(data.classic), profile: readProfile(data.profile) }
}
export function archive() {
  let db
  const boot = new Promise((resolve) => {
    try {
      const req = indexedDB.open('orbitaway-voyages', 1)
      req.onupgradeneeded = () => req.result.createObjectStore('library')
      req.onsuccess = () => {
        db = req.result
        db.onversionchange = () => {
          db.close()
          db = null
        }
        resolve()
      }
      req.onerror = req.onblocked = () => resolve()
    } catch {
      resolve()
    }
  })
  const state = { trips: [], profile: null, persistent: true }
  const snapshot = () => ({ trips: state.trips, profile: state.profile })
  const hydrate = (data) => {
    state.trips = data?.trips?.map(validateTrip) ?? []
    state.profile = data?.profile ? readProfile(data.profile) : null
  }
  const subscribers = new Set()
  let channel
  try {
    if (location.protocol !== 'file:') channel = new BroadcastChannel('orbitaway.v2')
  } catch {}
  // One read/write transaction per mutation keeps concurrent tabs from overwriting unrelated saves.
  let chain = Promise.resolve()
  function transact(edit) {
    const work = async () => {
      await boot
      if (!db) state.persistent = false
      let applied = false
      if (state.persistent)
        try {
          await new Promise((resolve, reject) => {
            const tx = db.transaction('library', edit ? 'readwrite' : 'readonly')
            tx.oncomplete = resolve
            tx.onerror = tx.onabort = reject
            const library = tx.objectStore('library')
            const read = library.get('v2')
            read.onsuccess = () => {
              try {
                hydrate(read.result)
                if (edit) {
                  edit(state)
                  applied = true
                  library.put(snapshot(), 'v2')
                }
              } catch {
                tx.abort()
              }
            }
          })
        } catch {
          state.persistent = false
        }
      if (edit && !applied) edit(state)
      if (edit && state.persistent) channel?.postMessage('refresh')
      subscribers.forEach((fn) => fn())
      return state.persistent
    }
    chain = chain.then(work, work)
    return chain
  }
  if (channel) channel.onmessage = () => transact()
  const ready = transact()
  return {
    state,
    ready,
    subscribe: (fn) => subscribers.add(fn),
    save(trip, existing = false, profile) {
      const value = validateTrip(trip)
      return transact((s) => {
        if (!s.profile && profile) s.profile = readProfile(profile)
        const at = s.trips.findIndex((x) => x.uid === value.uid)
        if (at >= 0) s.trips[at] = value
        else if (!existing) s.trips.unshift(value)
      })
    },
    remove(uid) {
      return transact((s) => {
        s.trips = s.trips.filter((x) => x.uid !== uid)
      })
    },
    clear(all = false) {
      return transact((s) => {
        s.trips = []
        if (all) s.profile = null
      })
    },
    profile(p) {
      const v = readProfile(p)
      return transact((s) => (s.profile = v))
    },
    backup(profile, saved) {
      return JSON.stringify(
        {
          format: 'orbitaway.v2',
          profile: readProfile(profile),
          trips: state.trips,
          classic: classic(saved),
        },
        null,
        2,
      )
    },
    merge(data, wallet, replace) {
      return transact((s) => {
        if (replace) s.profile = data.profile
        const ids = new Set(s.trips.map((x) => x.uid))
        for (const trip of data.trips) if (!ids.has(trip.uid)) s.trips.push(trip)
      }).then((ok) => {
        for (const code of data.classic.stamps) wallet.visit(code)
        for (const code of data.classic.stars) wallet.rest(code)
        for (const trip of data.classic.tickets) if (!wallet.has(trip)) wallet.keep(trip)
        return ok && wallet.state.persistent
      })
    },
  }
}
