import { editLog, logOf } from '../src/universe/journal.js'
import { mediaStore } from '../server/media.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { rooms } from '../server/rooms.mjs'
import { accounts } from '../server/accounts.mjs'
import { makePlanet, withSeat } from '../src/duo/planet.js'
import { details } from '../src/voyage/world.js'
import { empty, mergePlan } from '../src/duo/sync.js'
import { randomUUID, randomBytes } from 'node:crypto'

const db = () => new DatabaseSync(':memory:')
function trip(a = 0, b = 0, locale = 'zh') {
  return makePlanet({ id: randomUUID(), seed: 12345, created: 101, a, b, locale })
}
test('All 32 shared itineraries and independent boarding passes have a shared souvenir', () => {
  for (const locale of ['zh', 'en'])
    for (let a = 0; a < 4; a++)
      for (let b = 0; b < 4; b++) {
        const x = trip(a, b, locale),
          y = withSeat(x, 'B')
        assert.equal(details(x).seat.replace('A', 'B'), details(y).seat)
        assert.equal(details(x).gift, details(y).gift)
        assert.deepEqual(x.world, y.world)
        y.letters.push(1)
        assert.equal(x.letters.length, 0)
      }
})
test('Exactly one claim succeeds, room identities stay separate and both votes apply to one revision', async () => {
  const database = db(),
    service = rooms(database)
  const first = service.run('create', { locale: 'zh', value: 2, note: 'private' })
  const { id } = first
  const op = (name, key, more = {}) => service.run(name, { id, ...more }, key)
  const claims = await Promise.allSettled(
    Array.from({ length: 12 }, async () => op('claim', first.invite)),
  )
  assert.equal(claims.filter((x) => x.status === 'fulfilled').length, 1)
  const second = claims.find((x) => x.status === 'fulfilled').value
  for (const key of [first.invite, id, 'fake']) assert.throws(() => op('read', key), /denied/)
  const raw = database.prepare('SELECT data FROM rooms').get().data
  for (const key of [first.secret, first.invite, second.secret, 'private'])
    assert.ok(!raw.includes(key))
  op('choose', second.secret, { revision: 1, value: 3 })
  op('confirm', first.secret, { revision: 2 })
  const changed = op('choose', first.secret, { revision: 2, value: 1 })
  assert.deepEqual(changed.confirmed, [])
  assert.throws(() => op('confirm', second.secret, { revision: 2 }), /stale/)
  op('confirm', second.secret, { revision: 3 })
  const x = op('confirm', first.secret, { revision: 3 })
  assert.ok(x.planet)
  assert.deepEqual(x.planet, op('confirm', second.secret, { revision: 3 }).planet)
  assert.throws(() => op('choose', first.secret, { revision: 3, value: 0 }), /locked/)
  op('revoke', second.secret)
  assert.throws(() => op('read', first.secret), /gone/)
  database.close()
})
test('Expiration is enforced at access time and during cleanup', () => {
  let t = 0
  const database = db(),
    s = rooms(database, () => t)
  const x = s.run('create', { value: 0, locale: 'en' })
  t = 86400000
  assert.throws(() => s.run('claim', { id: x.id }, x.invite), /gone/)
  s.purge()
  assert.equal(database.prepare('SELECT count(*) AS n FROM rooms').get().n, 0)
})
test('A/B plus B/C merge leaves C intact, branches conflicts once and honors deleted IDs', () => {
  const [a, b, c] = [trip(), trip(), trip()]
  const local = { ...empty(), trips: [a, b] },
    remote = { ...empty(), trips: [b, c] },
    flags = { trips: true, both: true }
  const merged = mergePlan(remote, local, flags)
  assert.equal(merged.added, 1)
  assert.equal(merged.skipped, 1)
  assert.equal(merged.data.trips.length, 3)
  assert.equal(mergePlan(merged.data, local, flags).added, 0)
  assert.equal(mergePlan(remote, local, flags, [a.uid]).blocked.length, 1)
  const edits = { ...empty(), trips: [{ ...b, swap: 5 }] }
  const split = mergePlan(merged.data, edits, flags)
  assert.equal(split.conflicts.length, 1)
  assert.equal(mergePlan(split.data, edits, flags).added, 0)
})
test('Verified identity controls vault version, deletion and other sessions', async () => {
  const database = db(),
    { run } = accounts(database, { env: {} })
  const login = () => ({
    agreed: true,
    method: 'key',
    key: 'OA-' + randomBytes(32).toString('hex'),
    create: true,
  })
  const data = login(),
    other = login()
  const a = await run('login', data),
    b = await run('login', data),
    c = await run('login', other)
  const item = trip(),
    req = { owner: a.id, rev: 0, data: { ...empty(), trips: [item] } }
  await assert.rejects(run('write', req, c.secret), /invalid/)
  await run('write', req, b.secret)
  await assert.rejects(run('write', req, a.secret), /stale/)
  assert.equal((await run('read', {}, a.secret)).data.trips.length, 1)
  await run('write', { owner: a.id, rev: 1, data: empty() }, b.secret)
  await assert.rejects(run('write', { ...req, rev: 2 }, a.secret), /stale/)
  await run('revoke', {}, a.secret)
  await assert.rejects(run('read', {}, b.secret), /expired/)
  await assert.rejects(run('erase', other, a.secret), /denied/)
  await run('erase', data, a.secret)
  await assert.rejects(run('read', {}, a.secret), /expired/)
  assert.equal((await run('read', {}, c.secret)).id, c.id)
})
test('Simulated email delivery, single use, expiration and GitHub state checks', async () => {
  let now = 100,
    code
  const env = {
    RESEND_API_KEY: 'mock',
    ORBITAWAY_MAIL_FROM: 'test@example.org',
    ORBITAWAY_GITHUB_ID: 'mock',
    ORBITAWAY_GITHUB_SECRET: 'mock',
  }
  const request = async (url, options) => {
    if (url.includes('resend')) code = JSON.parse(options.body).text.match(/\d{8}/)[0]
    if (url.includes('access_token')) return Response.json({ access_token: 'test-token' })
    return Response.json({ id: 32 })
  }
  const { run } = accounts(db(), { env, now: () => now, request })
  const start = { method: 'email', address: 'nobody@example.org' }
  const first = await run('start', start)
  const login = { agreed: true, id: first.id, method: 'email', code }
  const account = await run('login', login)
  await assert.rejects(run('login', login), /expired/)
  now += 70000
  const second = await run('start', start)
  now += 600001
  await assert.rejects(run('login', { ...login, id: second.id, code }), /expired/)
  const x = await run('start', { method: 'github' }, null, 'http://localhost')
  const git = { agreed: true, method: 'github', id: x.id, code: 'mock', state: 'wrong' }
  await assert.rejects(run('login', git), /denied/)
  git.state = new URL(x.url).searchParams.get('state')
  assert.notEqual((await run('login', git)).id, account.id)
})
const change = (x, type, data = {}) => editLog(x, logOf(x).rev, { type, ...data })
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+i3uoAAAAASUVORK5CYII=',
  'base64',
)
test('Private data has independent switches, repeat merges retain versions and map year notes to the correct branch', () => {
  const a = trip(),
    b = trip()
  const result = (x) => ({ ...empty(), trips: [x, b] })
  const garden = change(a, 'change', { kind: 'garden', note: 'PRIVATE-FIELD' })
  const text = 'PRIVATE-FIELD'
  const v = change(change(garden, 'remember', { text }), 'write', { text, day: '2099-01-01' })
  v.letters.push({ role: 0, swap: 0, text, source: 'local' })
  const note = { id: randomUUID(), year: 2025, ids: [a.uid, b.uid], text, at: 1352 }
  const all = {
    trips: true,
    letters: true,
    memories: true,
    mail: true,
    notes: true,
    reports: true,
    both: true,
  }
  const local = { ...result(v), reports: [note] },
    publicCopy = mergePlan(empty(), local, { trips: true }).data
  assert.doesNotMatch(JSON.stringify(publicCopy), /PRIVATE-FIELD/)
  assert.equal(publicCopy.trips[0].orbit.events.length, 1)
  assert.equal(mergePlan(empty(), local, { ...all, ids: [a.uid] }).data.reports.length, 0)
  const step = mergePlan(publicCopy, local, all)
  assert.equal(step.updated, 1)
  assert.equal(step.data.reports.length, 1)
  assert.equal(step.data.trips[0].orbit.memories[0].text, text)
  const ferry = change(v, 'change', { kind: 'ferry', note: 'local only' })
  const second = mergePlan(step.data, result(ferry), { trips: true }).data
  assert.equal(second.trips[0].orbit.events[0].note, text)
  assert.equal(second.trips[0].orbit.events[1].note, undefined)
  assert.equal(second.trips[0].letters.length, 1)
  assert.equal(second.trips[0].orbit.mail[0].text, text)
  assert.equal(mergePlan(second, local, all).added, 0)
  const split = mergePlan(result(change(a, 'change', { kind: 'beacon' })), local, all)
  assert.equal(split.conflicts.length, 1)
  assert.equal(split.data.trips.length, 3)
  assert.equal(split.data.reports[0].ids[0], split.data.trips[2].uid)
  assert.equal(mergePlan(split.data, local, all).added, 0)
  assert.equal(mergePlan(empty(), local, all, ['report:' + note.id]).data.reports.length, 0)
  assert.equal(mergePlan(empty(), local, all, [a.uid]).data.reports.length, 0)
})
test('Media authorization, type limits, deduplication, account removal and per-owner outbox keys', async () => {
  const db1 = db(),
    { run } = accounts(db1, { env: {}, media: true })
  const login = () => ({
    agreed: true,
    method: 'key',
    key: 'OA-' + randomBytes(32).toString('hex'),
    create: true,
  })
  const first = login(),
    a = await run('login', first),
    b = await run('login', login()),
    c = await run('login', first)
  assert.notEqual(a.queue, b.queue)
  assert.equal(a.queue, c.queue)
  assert.notEqual(a.secret, c.secret)
  const request = { mime: 'image/png', file: png }
  await assert.rejects(run('upload', { ...request, mime: 'image/gif' }, a.secret), /invalid/)
  await assert.rejects(run('upload', { ...request, file: Buffer.from('bad') }, a.secret), /invalid/)
  const { id } = await run('upload', request, a.secret)
  assert.deepEqual(await run('upload', request, c.secret), { id, duplicate: true })
  assert.equal((await run('read', {}, a.secret)).media.used, png.byteLength)
  assert.equal((await run('read', {}, b.secret)).media.items.length, 0)
  assert.deepEqual(Buffer.from((await run('download', { id }, c.secret)).body), png)
  for (const op of ['unfile', 'download']) await assert.rejects(run(op, { id }, b.secret), /gone/)
  await run('unfile', { id }, a.secret)
  await assert.rejects(run('download', { id }, c.secret), /gone/)
  const { id: second } = await run('upload', request, c.secret)
  await run('erase', first, a.secret)
  assert.equal(db1.prepare('SELECT count(*) AS n FROM souvenirs WHERE id=?').get(second).n, 0)
  assert.equal(db1.prepare('SELECT count(*) AS n FROM delivery_keys WHERE owner=?').get(a.id).n, 0)
  assert.throws(() => mediaStore(db1).save(b.id, 'image/png', png), /denied/)
  assert.throws(
    () => mediaStore(db1, { enabled: true, allowance: 15 }).save(b.id, 'image/png', png),
    /large/,
  )
  db1.close()
})
