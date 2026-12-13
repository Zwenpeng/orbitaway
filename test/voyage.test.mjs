import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gateway } from '../server/models.mjs'
import { localWorld, localLetter } from '../src/voyage/local.js'
import { validateTrip, validateWorld, details } from '../src/voyage/world.js'
import { inspectBackup } from '../src/voyage/archive.js'
import { manifest, readInvitation } from '../src/flight.js'
const draft = {
  i: 3,
  seed: 1234560,
  choice: 0,
  mood: 0,
  locale: 'zh',
  swap: 0,
  letters: [],
  source: 'local',
  created: 1,
  schemaVersion: 1,
  rendererVersion: 1,
  uid: crypto.randomUUID(),
}
const world = localWorld(draft)
test('The movie boarding pass remains valid', () => {
  const d = manifest(readInvitation('#join/ZZZ/qglc/2'), 'zh')
  assert.deepEqual([d.flight, d.seat, d.swap], ['OA760', '14B', 2])
})
test('All 162 topic / voice / customs / language combinations yield coherent route edits and mail', () => {
  const art = new Set()
  for (const locale of ['en', 'zh'])
    for (let i = 0; i < 9; i++)
      for (let mood = 0; mood < 3; mood++)
        for (let choice = 0; choice < 3; choice++) {
          const d = { ...draft, locale, i, mood, choice, seed: i * 129830 + choice }
          const trip = validateTrip({ ...d, world: localWorld(d) })
          art.add(trip.world.scene.biome)
          for (let swap = 0; swap < 8; swap++) {
            const row = { ...trip, swap },
              stops = details(row).stops
            for (let role = 0; role < 3; role++)
              assert.ok(localLetter(row, role).includes(stops[1]))
          }
        }
  assert.equal(art.size, 4)
  assert.match(localLetter({ ...draft, world }, 0), /红笔/)
  assert.notEqual(localWorld({ ...draft, choice: 1 }).tagline, world.tagline)
  assert.equal(world.name, '第十九稿星')
})
test('Invalid worlds and backups fail before import, private notes and extra fields are omitted', () => {
  for (const patch of [
    { name: '' },
    { name: '<b>' },
    { law: 'x'.repeat(60) },
    { scene: { ...world.scene, rings: 10 } },
    { scene: { ...world.scene, sky: 'html' } },
    { stops: [...world.stops, []] },
    { stops: world.stops.map(([s]) => [s, s]) },
    { landmarks: [1, 2, 3] },
  ])
    assert.throws(() => validateWorld({ ...world, ...patch }, 'zh'))
  const row = { ...draft, world, note: 'PRIVATE' }
  const data = {
    format: 'orbitaway.v2',
    classic: { stars: [], stamps: [], tickets: [] },
    profile: { id: 'AB12345', name: 'Cat', galaxy: 'Moon', avatar: 0 },
    trips: [row],
  }
  assert.ok(!JSON.stringify(inspectBackup(data)).includes('PRIVATE'))
  assert.throws(() => inspectBackup({ ...data, trips: [row, row] }))
  assert.throws(() => inspectBackup({ ...data, profile: { ...data.profile, name: '<img>' } }))
})
const key = 'fake-test-only'
function fake(env = {}, handler) {
  const seen = []
  const request = async (url, init) => {
    const b = init.body ? JSON.parse(init.body) : null
    seen.push({ url, b })
    if (handler) {
      const res = handler(url, b)
      if (res) return res
    }
    if (!b) return Response.json({ data: [{ id: 'flash' }] })
    return Response.json({
      choices: [{ message: { content: '{"reply":"Hello"}' } }],
      usage: { prompt_tokens: 55, completion_tokens: 4 },
    })
  }
  const run = gateway({ request, env })
  return { seen, call: (task, b, token) => run(task, b, token, new AbortController().signal) }
}
const req = () => ({
  id: crypto.randomUUID(),
  version: 1,
  model: 'flash',
  input: { locale: 'zh', secret: 'PRIVATE' },
})
test('Explicit model, minimized input, no silent retries, budget, deduplication and revocation', async () => {
  const { seen, call } = fake({ ORBITAWAY_LIMIT: '1' })
  const { token } = await call('connect', { provider: 'deepseek', key })
  const b = req()
  await assert.rejects(call('test', { ...b, model: 'other' }, token), /invalid/)
  assert.equal((await call('test', b, token)).value.reply, 'Hello')
  assert.ok(!JSON.stringify(seen).includes('PRIVATE'))
  await assert.rejects(call('test', b, token), /duplicate/)
  await assert.rejects(call('test', req(), token), /quota/)
  assert.equal(seen.length, 2)
  await call('disconnect', {}, token)
  await assert.rejects(call('test', req(), token), /expired/)
})
test('Provider errors do not leak raw responses or trigger a model switch', async () => {
  for (const [status, reason] of [
    [401, 'auth'],
    [402, 'funds'],
    [403, 'denied'],
    [429, 'quota'],
    [503, 'service'],
  ]) {
    const { call, seen } = fake({}, () => new Response('private upstream message', { status }))
    await assert.rejects(call('connect', { provider: 'deepseek', key }), { message: reason })
    assert.equal(seen.length, 1)
  }
  const { call, seen } = fake({}, (url, b) =>
    b ? Response.json({ choices: [{ message: { content: '{}' } }] }) : null,
  )
  const { token } = await call('connect', { provider: 'deepseek', key })
  assert.equal((await call('test', req(), token)).error, 'format')
  assert.equal(seen.length, 2)
})
test('Three provider visits become a validated scene and six activities', async () => {
  const x = { ...world, ...world.scene }
  for (const [i, k] of ['morning', 'afternoon', 'evening'].entries())
    x[k] = {
      place: world.landmarks[i],
      activity: world.stops[i][0],
      alternative: world.stops[i][1],
    }
  const { call } = fake({}, (url, b) =>
    b ? Response.json({ choices: [{ message: { content: JSON.stringify(x) } }] }) : null,
  )
  const { token } = await call('connect', { provider: 'deepseek', key })
  const item = await call(
    'worlds',
    {
      ...req(),
      input: { locale: 'zh', mood: '安静', item: '红笔', choice: '寄存', theme: '论文' },
    },
    token,
  )
  assert.deepEqual(item.value.stops, world.stops)
})
