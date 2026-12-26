import { inspectBackup, readProfile } from '../voyage/archive.js'
import { logOf, selectEdition, MAX_TRIPS } from '../universe/journal.js'
import { ticketKey } from '../passport.js'
export const empty = () => ({
  profile: null,
  trips: [],
  reports: [],
  classic: { tickets: [], stamps: [], stars: [] },
})
export const fallback = { id: 'VISITOR', name: 'Traveler', galaxy: 'OrbitAway', avatar: 0 }
export function checked(data) {
  const x = inspectBackup({ ...data, format: 'orbitaway.v3', profile: data.profile ?? fallback })
  return {
    profile: data.profile ? readProfile(data.profile) : null,
    trips: x.trips,
    reports: x.reports,
    classic: x.classic,
  }
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const prefix = (a, b) => a.length <= b.length && a.every((v, i) => same(v, b[i]))

// A private opt-out cannot erase an earlier account copy and must not turn
// unselected local data into a second, "conflicting" planet.
function visible(row, flags) {
  const x = selectEdition(row, flags)
  x.orbit = { ...logOf(x), rev: 0 }
  return x
}
function extendsEdition(old, next) {
  const { orbit: a, letters: A, ...baseA } = old
  const { orbit: b, letters: B, ...baseB } = next
  if (!same(baseA, baseB) || !prefix(A, B) || a.initial !== b.initial || (a.pin && !b.pin))
    return false
  if (!['memories', 'visits', 'mail'].every((key) => prefix(a[key], b[key]))) return false
  return a.events.every((x, i) => {
    const y = b.events[i]
    return y && (same(x, y) || (!x.note && same({ ...x, note: y.note }, y)))
  })
}
function retain(existing, next, flags) {
  const prev = logOf(existing),
    o = structuredClone(logOf(next))
  if (!flags.letters) next.letters = existing.letters
  if (!flags.memories) o.memories = prev.memories
  if (!flags.mail) o.mail = prev.mail
  if (!flags.notes)
    for (const x of o.events) {
      const note = prev.events.find((v) => v.id === x.id)?.note
      if (note) x.note = note
    }
  o.rev = Math.max(o.rev, prev.rev + 1)
  next.orbit = o
  return next
}
export function mergePlan(destination, source, flags, deleted = []) {
  const out = checked(destination),
    local = checked(source)
  const conflicts = [],
    reportConflicts = [],
    blocked = [],
    links = new Map()
  const removed = new Set(deleted)
  let added = 0,
    skipped = 0,
    updated = 0
  const add = (xs, y) => {
    if (!xs.includes(y)) {
      xs.push(y)
      added++
    } else skipped++
  }
  if (flags.profile && local.profile) out.profile = local.profile
  if (flags.classic) {
    const c = out.classic
    for (const key of ['stars', 'stamps']) for (const id of local.classic[key]) add(c[key], id)
    const keys = new Set(c.tickets.map(ticketKey))
    for (const ticket of local.classic.tickets) {
      const id = ticketKey(ticket)
      if (keys.has(id)) skipped++
      else {
        c.tickets.push(ticket)
        keys.add(id)
        added++
      }
    }
  }
  if (flags.trips)
    for (const value of local.trips) {
      if (flags.ids && !flags.ids.includes(value.uid)) continue
      const x = selectEdition(value, flags)
      if (removed.has(x.uid)) {
        blocked.push(x.uid)
        continue
      }
      const i = out.trips.findIndex((y) => y.uid === x.uid)
      links.set(x.uid, x.uid)
      if (i < 0) {
        out.trips.push(x)
        added++
        continue
      }
      const prev = out.trips[i],
        left = visible(prev, flags),
        right = visible(x, flags)
      if (same(left, right) || extendsEdition(right, left)) {
        skipped++
        continue
      }
      if (extendsEdition(left, right)) {
        out.trips[i] = retain(prev, x, flags)
        updated++
        continue
      }
      conflicts.push({ previous: prev, incoming: x })
      if (!flags.both) {
        links.delete(x.uid)
        skipped++
        continue
      }
      const copy = { ...x, uid: branchId(right) }
      if (removed.has(copy.uid)) {
        links.delete(x.uid)
        blocked.push(copy.uid)
        continue
      }
      links.set(x.uid, copy.uid)
      if (out.trips.some((y) => y.uid === copy.uid)) skipped++
      else {
        out.trips.push(copy)
        added++
      }
    }
  if (flags.trips && flags.reports)
    for (const report of local.reports) {
      if (removed.has('report:' + report.id)) {
        blocked.push(report.id)
        continue
      }
      if (report.ids.some((uid) => !links.has(uid))) {
        skipped++
        continue
      }
      const next = { ...report, ids: report.ids.map((uid) => links.get(uid)) }
      const prev = out.reports.find((r) => r.id === next.id)
      if (prev) {
        if (same(prev, next)) {
          skipped++
          continue
        }
        reportConflicts.push({ previous: prev, incoming: next })
        if (!flags.both) {
          skipped++
          continue
        }
        next.id = branchId(next)
        if (removed.has('report:' + next.id)) {
          blocked.push(next.id)
          continue
        }
        if (out.reports.some((r) => r.id === next.id)) {
          skipped++
          continue
        }
      }
      out.reports.push(next)
      added++
    }
  if (out.trips.length > MAX_TRIPS || out.reports.length > 100) throw Error('full')
  return { data: checked(out), added, updated, skipped, conflicts, reportConflicts, blocked }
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
