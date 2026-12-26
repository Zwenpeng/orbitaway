import {
  checkedOrbit,
  checkedReports,
  editLog,
  edition,
  logOf,
  MAX_TRIPS,
  selectEdition,
} from '../universe/journal.js'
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
  check(
    ['orbitaway.v2', 'orbitaway.v3'].includes(data.format) &&
      Array.isArray(data.trips) &&
      data.trips.length <= MAX_TRIPS,
  )
  const trips = data.trips.map(data.format === 'orbitaway.v3' ? edition : validateTrip)
  check(new Set(trips.map((x) => x.uid)).size === trips.length)
  return {
    trips,
    classic: classic(data.classic),
    profile: readProfile(data.profile),
    reports: data.format === 'orbitaway.v3' ? checkedReports(data.reports, trips) : [],
  }
}
export function archive() {
  let db, channel, raw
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
  const state = {
    trips: [],
    profile: null,
    reports: [],
    memory: false,
    persistent: true,
    locked: false,
  }
  function decode(base, extra) {
    // Two entries in the existing store so V2 clients never discard the journal
    // when updating a V2 ticket. Both entries commit in a single IDB transaction.
    if (base !== undefined)
      check(base && Array.isArray(base.trips) && base.trips.length <= MAX_TRIPS)
    if (extra !== undefined)
      check(
        extra?.version === 1 &&
          Array.isArray(extra.orbits) &&
          Array.isArray(extra.reports) &&
          typeof extra.memory === 'boolean',
      )
    const map = new Map(extra?.orbits || [])
    if (extra) check(map.size === extra.orbits.length)
    const trips = (base?.trips ?? []).map((x) => edition({ ...x, orbit: map.get(x.uid) }))
    const ids = new Set(trips.map((x) => x.uid))
    check(ids.size === trips.length)
    const reports = checkedReports(
      extra?.reports?.filter((r) => r.ids.every((uid) => ids.has(uid))),
      trips,
    )
    return {
      trips,
      reports,
      memory: extra?.memory === true,
      profile: base?.profile ? readProfile(base.profile) : null,
    }
  }
  const subscribers = new Set()
  try {
    if (location.protocol !== 'file:') channel = new BroadcastChannel('orbitaway.v2')
  } catch {}
  let chain = Promise.resolve()
  function transact(edit) {
    const work = async () => {
      await boot
      if (state.locked && edit) throw Error('locked')
      if (!db) state.persistent = false
      let next, validation, invalid
      if (state.persistent) {
        try {
          await new Promise((resolve, reject) => {
            const tx = db.transaction('library', edit ? 'readwrite' : 'readonly')
            tx.oncomplete = resolve
            tx.onabort = reject
            const store = tx.objectStore('library')
            const base = store.get('v2'),
              extra = store.get('v3')
            extra.onsuccess = () => {
              try {
                next = decode(base.result, extra.result)
              } catch (err) {
                raw = { base: base.result, journal: extra.result }
                invalid = true
                tx.abort()
                return
              }
              if (!edit) return
              try {
                edit(next)
              } catch (err) {
                validation = err
                tx.abort()
                return
              }
              try {
                store.put(
                  { profile: next.profile, trips: next.trips.map(({ orbit, ...x }) => x) },
                  'v2',
                )
                store.put(
                  {
                    version: 1,
                    memory: next.memory,
                    reports: next.reports,
                    orbits: next.trips.filter((x) => x.orbit).map((x) => [x.uid, x.orbit]),
                  },
                  'v3',
                )
              } catch {
                tx.abort()
              }
            }
          })
        } catch {
          if (validation) throw validation
          state.persistent = false
          if (invalid) state.locked = true
        }
      }
      if (!next && !state.locked && edit) {
        next = structuredClone({
          trips: state.trips,
          reports: state.reports,
          memory: state.memory,
          profile: state.profile,
        })
        edit(next)
      }
      if (next) Object.assign(state, next)
      if (edit && state.persistent) channel?.postMessage('refresh')
      for (const fn of subscribers) fn()
      if (state.locked && edit) throw Error('locked')
      return state.persistent
    }
    chain = chain.then(work, work)
    return chain
  }
  if (channel) channel.onmessage = () => transact()
  const ready = transact()
  function target(s, uid) {
    const x = s.trips.find((x) => x.uid === uid)
    if (!x) throw Error('conflict')
    return x
  }
  function insert(s, x, profile) {
    if (s.trips.length >= MAX_TRIPS) throw Error('full')
    if (!s.profile && profile) s.profile = readProfile(profile)
    s.trips.unshift(x)
  }
  return {
    state,
    ready,
    refresh: () => transact(),
    recovery: () => (raw ? JSON.stringify(raw) : null),
    subscribe: (fn) => {
      subscribers.add(fn)
      return () => subscribers.delete(fn)
    },
    save(trip, existing = false, profile, expectedSwap) {
      const value = validateTrip(trip)
      return transact((s) => {
        const x = s.trips.find((x) => x.uid === value.uid)
        if (x) {
          if (expectedSwap !== undefined && x.swap !== expectedSwap) throw Error('conflict')
          if (value.swap !== x.swap) {
            x.orbit = logOf(x)
            x.orbit.rev++
            x.swap = value.swap
          }
        } else if (!existing) insert(s, value, profile)
        else throw Error('conflict')
      })
    },
    letter(trip, message, profile, removeIndex) {
      const value = validateTrip(trip)
      return transact((s) => {
        let x = s.trips.find((x) => x.uid === value.uid)
        if (!x) {
          if (removeIndex !== undefined || trip.wasSaved) throw Error('conflict')
          insert(s, value, profile)
          x = value
        }
        if (removeIndex !== undefined) {
          if (
            !x.letters[removeIndex] ||
            JSON.stringify(x.letters[removeIndex]) !== JSON.stringify(message)
          )
            throw Error('conflict')
          x.letters.splice(removeIndex, 1)
        } else {
          if (x.letters.length >= 12) throw Error('full')
          x.letters = validateTrip({ ...x, letters: [...x.letters, message] }).letters
        }
        if (x.orbit) x.orbit.rev++
      })
    },
    edit(uid, rev, action) {
      return transact((s) => {
        const x = target(s, uid)
        if (action.type === 'remember' && !s.memory) throw Error('disabled')
        const changed = editLog(x, rev, action)
        x.orbit = changed.orbit
      })
    },
    memory(on) {
      return transact((s) => {
        s.memory = !!on
      })
    },
    saveReport(r) {
      return transact((s) => {
        s.reports = checkedReports([r, ...s.reports.filter((v) => v.id !== r.id)], s.trips)
      })
    },
    removeReport(id) {
      return transact((s) => {
        s.reports = s.reports.filter((r) => r.id !== id)
      })
    },
    remove(uid) {
      return transact((s) => {
        s.trips = s.trips.filter((x) => x.uid !== uid)
        s.reports = s.reports.filter((r) => !r.ids.includes(uid))
      })
    },
    clear(all = false) {
      return transact((s) => {
        s.trips = []
        s.reports = []
        s.memory = false
        if (all) s.profile = null
      })
    },
    profile(p) {
      const v = readProfile(p)
      return transact((s) => {
        s.profile = v
      })
    },
    backup(profile, saved, privateData = true) {
      if (state.locked) return JSON.stringify(raw)
      return JSON.stringify({
        format: 'orbitaway.v3',
        profile: readProfile(profile),
        trips: privateData ? state.trips : state.trips.map((x) => selectEdition(x, {})),
        reports: privateData ? state.reports : [],
        classic: classic(saved),
      })
    },
    merge(data, wallet, replace, expected) {
      const unchanged = (value, previous) => JSON.stringify(value) === JSON.stringify(previous)
      return transact((s) => {
        if (expected) {
          if (
            !unchanged(s.trips, expected.trips) ||
            !unchanged(s.reports, expected.reports) ||
            !unchanged(wallet.state, expected.classic) ||
            (replace && !unchanged(s.profile, expected.profile))
          )
            throw Error('conflict')
          const updated = data.trips.map(edition)
          check(
            s.trips.every((prev) => updated.some((x) => x.uid === prev.uid)) &&
              updated.length <= MAX_TRIPS,
          )
          s.trips = updated
          s.reports = checkedReports(data.reports, updated)
        }
        if (replace && data.profile) s.profile = readProfile(data.profile)
        const ids = new Set(s.trips.map((x) => x.uid))
        for (const trip of data.trips)
          if (!ids.has(trip.uid)) {
            s.trips.push(edition(trip))
            ids.add(trip.uid)
          }
        if (s.trips.length > MAX_TRIPS) throw Error('full')
        const known = new Set(s.reports.map((r) => r.id))
        s.reports = checkedReports(
          [...s.reports, ...(data.reports || []).filter((r) => !known.has(r.id))],
          s.trips,
        )
      }).then((ok) => {
        for (const code of data.classic.stamps) wallet.visit(code)
        for (const code of data.classic.stars) wallet.rest(code)
        for (const trip of data.classic.tickets) if (!wallet.has(trip)) wallet.keep(trip)
        return ok && wallet.state.persistent
      })
    },
  }
}
