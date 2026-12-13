import { inspectBackup, readProfile } from '../voyage/archive.js'
import { check, validateTrip } from '../voyage/world.js'
import { ticketKey } from '../passport.js'
export const empty = () => ({
  profile: null,
  trips: [],
  classic: { tickets: [], stamps: [], stars: [] },
})
export const fallback = { id: 'VISITOR', name: 'Traveler', galaxy: 'OrbitAway', avatar: 0 }
export function checked(data) {
  const x = inspectBackup({ ...data, format: 'orbitaway.v2', profile: data.profile ?? fallback })
  return {
    profile: data.profile ? readProfile(data.profile) : null,
    trips: x.trips,
    classic: x.classic,
  }
}
export function mergePlan(remote, local, flags, deleted = []) {
  const out = checked(remote)
  const conflicts = [],
    blocked = []
  let added = 0,
    skipped = 0
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
  function add(x, y) {
    if (!x.includes(y)) {
      x.push(y)
      added++
    } else skipped++
  }
  if (flags.profile && local.profile) out.profile = readProfile(local.profile)
  if (flags.classic) {
    const c = out.classic
    for (const key of ['stars', 'stamps']) for (const id of local.classic[key]) add(c[key], id)
    for (const ticket of local.classic.tickets) {
      if (c.tickets.some((t) => ticketKey(t) === ticketKey(ticket))) skipped++
      else {
        c.tickets.push(ticket)
        added++
      }
    }
  }
  if (flags.trips)
    for (const value of local.trips) {
      const x = validateTrip({ ...value, letters: flags.letters ? value.letters : [] })
      if (deleted.includes(x.uid)) {
        blocked.push(x.uid)
        continue
      }
      const prev = out.trips.find((y) => y.uid === x.uid)
      if (!prev) {
        out.trips.push(x)
        added++
        continue
      }
      if (!flags.letters) x.letters = prev.letters
      if (same(prev, x)) {
        skipped++
        continue
      }
      // Stable branch id makes retries idempotent and keeps both editions.
      conflicts.push({ previous: prev, incoming: x })
      if (flags.both) {
        const copy = { ...x, uid: branchId(x) }
        if (out.trips.some((y) => y.uid === copy.uid) || deleted.includes(copy.uid)) skipped++
        else {
          out.trips.push(copy)
          added++
        }
      } else skipped++
    }
  check(out.trips.length <= 500)
  return { data: checked(out), added, skipped, conflicts, blocked }
}
function branchId(x) {
  const raw = JSON.stringify(x)
  return [1, 2, 3, 4]
    .map((i) => {
      let n = i
      for (let j = 0; j < raw.length; j++) n = Math.imul(n ^ raw.charCodeAt(j), 16777619)
      return (n >>> 0).toString(16).padStart(8, '0')
    })
    .join('')
    .replace(/^(.{8})(.{4})(.{4})(.{4})(.+)$/, '$1-$2-$3-$4-$5')
}
