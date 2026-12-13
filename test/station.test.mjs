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
