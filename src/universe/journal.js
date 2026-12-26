// Every detail in a journal is recorded by an explicit action. A visit is a
// ticket, not a page view. The original illustrated world is never regenerated.
import { check, clean, number, one, validateTrip } from '../voyage/world.js'

export const changes = ['beacon', 'garden', 'ferry', 'aurora', 'festival', 'comet']
export const MAX_TRIPS = 500
export const MAX_EVENTS = 120
export const MAX_VISITS = 100
export const MAX_MAIL = 24
const time = (n) => number(n, 8640000000000000)
const id = (s) => {
  check(typeof s === 'string' && /^[0-9a-f-]{36}$/.test(s))
  return s
}
const flag = (x) => one(x, [true, false])
export const pad = (x) => String(x).padStart(2, '0')
export function localDay(input = new Date()) {
  const d = new Date(input)
  return [String(d.getFullYear()).padStart(4, '0'), pad(d.getMonth() + 1), pad(d.getDate())].join(
    '-',
  )
}
export function validDay(s) {
  check(
    typeof s === 'string' &&
      /^[1-9]\d{3}-\d\d-\d\d$/.test(s) &&
      Number.isFinite(Date.parse(s)) &&
      new Date(s).toISOString().slice(0, 10) === s,
  )
  return s
}
export function prose(s, max = 180) {
  check(typeof s === 'string' && s.length <= max * 2 && !/OA-[0-9a-f]{64}/i.test(s))
  const value = s.trim().replace(/\r\n?/g, '\n')
  clean(value.replace(/\n/g, ' '), max)
  return value
}
const array = (items, max, parse) => {
  check(Array.isArray(items) && items.length <= max)
  const values = items.map(parse)
  check(new Set(values.map((x) => x.id)).size === values.length)
  return values
}

export function logOf(trip) {
  return (
    trip.orbit || {
      version: 1,
      rev: 0,
      pin: false,
      initial: trip.swap,
      events: [],
      visits: [],
      mail: [],
      memories: [],
    }
  )
}
export function effectsAt(trip, index = Infinity) {
  const effects = new Set(trip.source === 'secret' ? ['comet'] : [])
  for (const event of logOf(trip).events.slice(0, index)) {
    if (event.on) effects.add(event.kind)
    else effects.delete(event.kind)
  }
  return [...effects]
}
export function checkedOrbit(o, secret = false) {
  check(o.version === 1)
  const rev = number(o.rev, Number.MAX_SAFE_INTEGER)
  const active = new Set(secret ? ['comet'] : [])
  const events = array(o.events, MAX_EVENTS, (v, i) => {
    const kind = one(v.kind, changes),
      on = flag(v.on)
    check(v.from === i + 1 && active.has(kind) !== on)
    if (on) active.add(kind)
    else active.delete(kind)
    return {
      id: id(v.id),
      from: v.from,
      at: time(v.at),
      kind,
      on,
      ...(v.note !== undefined ? { note: prose(v.note) } : {}),
    }
  })
  const visits = array(o.visits, MAX_VISITS, (v) => ({
    id: id(v.id),
    at: time(v.at),
    swap: number(v.swap, 7),
    stage: number(v.stage, events.length),
  }))
  const mail = array(o.mail, MAX_MAIL, (v) => ({
    id: id(v.id),
    at: time(v.at),
    day: validDay(v.day),
    text: prose(v.text, 600),
    opened: flag(v.opened),
  }))
  const memories = array(o.memories, 12, (v) => ({
    id: id(v.id),
    at: time(v.at),
    text: prose(v.text),
  }))
  return {
    version: 1,
    rev,
    pin: flag(o.pin),
    initial: number(o.initial, 7),
    events,
    visits,
    mail,
    memories,
  }
}

export function edition(raw) {
  const x = validateTrip(raw)
  if (raw.orbit !== undefined) x.orbit = checkedOrbit(raw.orbit, x.source === 'secret')
  return x
}
export function editLog(trip, expected, action, now = Date.now(), key = crypto.randomUUID()) {
  const o = structuredClone(logOf(trip))
  if (o.rev !== expected) throw Error('conflict')
  const entry = { id: key, at: now }
  const find = (rows) => {
    const record = rows.find((v) => v.id === action.id)
    if (!record) throw Error('conflict')
    return record
  }
  switch (action.type) {
    case 'pin':
      o.pin = !o.pin
      break
    case 'change': {
      const kind = one(action.kind, changes),
        on = !effectsAt(trip).includes(kind)
      o.events.push({
        ...entry,
        from: o.events.length + 1,
        kind,
        on,
        ...(action.note?.trim() ? { note: prose(action.note) } : {}),
      })
      break
    }
    case 'undo': {
      const event = o.events.at(-1)
      check(event)
      o.events.push({ ...entry, from: o.events.length + 1, kind: event.kind, on: !event.on })
      break
    }
    case 'editNote': {
      const v = find(o.events)
      if (action.text.trim()) v.note = prose(action.text)
      else delete v.note
      break
    }
    case 'visit':
      o.visits.push({ ...entry, swap: trip.swap, stage: o.events.length })
      break
    case 'write': {
      check(validDay(action.day) >= localDay(now))
      o.mail.push({ ...entry, day: action.day, text: prose(action.text, 600), opened: false })
      break
    }
    case 'open': {
      const m = find(o.mail)
      check(m.day <= localDay(now))
      m.opened = true
      break
    }
    case 'remember': {
      const v = action.id ? find(o.memories) : entry
      v.text = prose(action.text)
      if (!action.id) o.memories.push(v)
      break
    }
    case 'delete': {
      const k = one(action.field, ['mail', 'memories', 'visits'])
      find(o[k])
      o[k] = o[k].filter((x) => x.id !== action.id)
      break
    }
    default:
      throw Error('invalid')
  }
  o.rev++
  return { ...trip, orbit: checkedOrbit(o, trip.source === 'secret') }
}

export function lettersDue(trips, day = localDay()) {
  return trips.flatMap((x) =>
    logOf(x)
      .mail.filter((m) => !m.opened && m.day <= day)
      .map((m) => ({ x, m })),
  )
}
export const lastTrip = (x) => logOf(x).visits.reduce((at, v) => Math.max(at, v.at), x.created)
export function catalogue(trips, query = '', group = '', order = 'recent') {
  const term = query.toLowerCase().trim()
  return trips
    .filter((x) => {
      if (
        (group === 'pin' && !x.orbit?.pin) ||
        (group === 'pair' && !x.pair) ||
        (group === 'grown' && !x.orbit?.events.length) ||
        (group === 'solo' && x.pair)
      )
        return false
      if (
        group.length === 4 &&
        ![x.created, ...logOf(x).visits.map((v) => v.at)].some(
          (at) => localDay(at).slice(0, 4) === group,
        ) &&
        /^\d+$/.test(group)
      )
        return false
      return (
        !term ||
        [x.world.name, ...x.world.landmarks, 'OA' + (100 + ((x.seed >>> 4) % 900)), x.world.gift]
          .join(' ')
          .toLowerCase()
          .includes(term)
      )
    })
    .sort((a, b) =>
      order === 'first'
        ? a.created - b.created
        : order === 'name'
          ? a.world.name.localeCompare(b.world.name)
          : lastTrip(b) - lastTrip(a),
    )
}

export function records(trips) {
  return trips
    .flatMap((trip) => {
      const o = logOf(trip)
      return [
        { trip, at: trip.created, swap: o.initial, stage: 0, id: trip.uid },
        ...o.visits.map((v) => ({ ...v, trip })),
      ]
    })
    .sort((a, b) => a.at - b.at)
}
export function years(trips) {
  return [
    ...new Set(
      records(trips)
        .map((x) => localDay(x.at).slice(0, 4))
        .concat(trips.flatMap((x) => logOf(x).events.map((v) => localDay(v.at).slice(0, 4)))),
    ),
  ]
    .sort()
    .reverse()
}
export function report(trips, year) {
  const within = (x) => localDay(x.at).slice(0, 4) === String(year)
  const visits = records(trips).filter(within)
  const months = Array.from({ length: 12 }, () => []),
    counts = new Map()
  for (const v of visits) {
    months[new Date(v.at).getMonth()].push(v)
    counts.set(v.trip, (counts.get(v.trip) || 0) + 1)
  }
  const events = trips
    .flatMap((trip) =>
      logOf(trip).events.map((event, i) => ({ trip, at: event.at, stage: i + 1, event })),
    )
    .filter(within)
    .sort((a, b) => a.at - b.at)
  const ranking = [...counts].sort((a, b) => b[1] - a[1])
  return {
    year,
    visits,
    months,
    events,
    ranking,
    first: visits[0],
    duo: visits.filter((v) => v.trip.pair).length,
    planets: counts.size,
  }
}

export function milestones(trips) {
  return [
    trips.length > 0,
    trips.some((x) => x.letters.length),
    trips.some((x) => logOf(x).events.length),
    trips.some((x) => x.pair),
    trips.some((x) => logOf(x).mail.length),
    trips.some((x) => logOf(x).visits.length),
    new Set(trips.map((x) => x.world.scene.biome)).size === 4,
    trips.length >= 3,
  ]
}

// Explicit filters for private fields. The account copy cannot enable access to cat memories.
export function selectEdition(x, flags) {
  const v = edition(x)
  if (!flags.letters) v.letters = []
  const o = v.orbit
  if (o) {
    if (!flags.notes) for (const event of o.events) delete event.note
    if (!flags.memories) o.memories = []
    if (!flags.mail) o.mail = []
  }
  return v
}
export function checkedReports(rows, trips) {
  const known = new Set(trips.map((x) => x.uid))
  return array(rows ?? [], 100, (r) => {
    const ids = r.ids
    check(
      Array.isArray(ids) &&
        ids.length > 0 &&
        ids.every((v) => known.has(v)) &&
        new Set(ids).size === ids.length,
    )
    return {
      id: id(r.id),
      year: number(r.year, 9999),
      ids: [...ids],
      text: prose(r.text, 480),
      at: time(r.at),
    }
  })
}
