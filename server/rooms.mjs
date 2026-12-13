import { createHash, randomBytes, randomUUID, randomInt } from 'node:crypto'
import { number, one } from '../src/voyage/world.js'
import { makePlanet } from '../src/duo/planet.js'

export const token = () => randomBytes(32).toString('base64url')
export const hash = (x) => createHash('sha256').update(x).digest('base64url')
export function requireThat(condition, message = 'invalid') {
  if (!condition) throw Error(message)
}
export function rooms(db, now = Date.now) {
  db.exec('CREATE TABLE IF NOT EXISTS rooms (id TEXT PRIMARY KEY, expires INTEGER, data TEXT)')
  const purge = () => db.prepare('DELETE FROM rooms WHERE expires<=?').run(now())
  const load = db.prepare('SELECT data FROM rooms WHERE id=? AND expires>?')
  const write = db.prepare('UPDATE rooms SET data=? WHERE id=?')
  const remove = db.prepare('DELETE FROM rooms WHERE id=?')
  function view(r, seat) {
    const { id, expires, revision, confirmed, a, b, planet, locale } = r
    return { id, expires, revision, confirmed, a, b, planet, locale, seat, joined: !!r.keys.B }
  }
  function run(op, body, key) {
    if (op === 'create') {
      purge()
      requireThat(db.prepare('SELECT count(*) AS n FROM rooms').get().n < 2000, 'busy')
      const secret = token(),
        invite = token()
      const r = {
        id: randomUUID(),
        expires: now() + 86400000,
        locale: one(body.locale, ['zh', 'en']),
        a: number(body.value, 3),
        b: null,
        revision: 1,
        confirmed: [],
        keys: { A: hash(secret) },
        invite: hash(invite),
      }
      db.prepare('INSERT INTO rooms VALUES(?,?,?)').run(r.id, r.expires, JSON.stringify(r))
      return { ...view(r, 'A'), secret, invite }
    }
    requireThat(typeof body.id === 'string' && typeof key === 'string')
    const row = load.get(body.id, now())
    requireThat(row, 'gone')
    const r = JSON.parse(row.data),
      digest = hash(key)
    if (op === 'claim') {
      requireThat(r.invite === digest && !r.keys.B, 'taken')
      const secret = token()
      delete r.invite
      r.keys.B = hash(secret)
      write.run(JSON.stringify(r), r.id)
      return { ...view(r, 'B'), secret }
    }
    const seat = r.keys.A === digest ? 'A' : r.keys.B === digest ? 'B' : null
    requireThat(seat, 'denied')
    if (op === 'read') return view(r, seat)
    if (op === 'revoke') {
      remove.run(r.id)
      return { closed: true }
    }
    requireThat(body.revision === r.revision, 'stale')
    if (op === 'confirm' && r.planet) return view(r, seat)
    requireThat(!r.planet, 'locked')
    if (op === 'choose') {
      const field = seat.toLowerCase()
      if (r[field] !== number(body.value, 3)) {
        r[field] = body.value
        r.revision++
        r.confirmed = []
      }
    } else {
      requireThat(op === 'confirm' && r.b !== null)
      if (!r.confirmed.includes(seat)) r.confirmed.push(seat)
      // The generator is synchronous and free. A transaction commits both votes and exactly one snapshot.
      if (r.confirmed.length === 2)
        r.planet = makePlanet({ ...r, id: randomUUID(), seed: randomInt(2 ** 32), created: now() })
    }
    write.run(JSON.stringify(r), r.id)
    return view(r, seat)
  }
  return {
    purge,
    run(op, body, key) {
      db.exec('BEGIN IMMEDIATE')
      try {
        const result = run(op, body, key)
        db.exec('COMMIT')
        return result
      } catch (e) {
        db.exec('ROLLBACK')
        throw e
      }
    },
  }
}
