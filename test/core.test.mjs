import test from 'node:test'
import assert from 'node:assert/strict'
import { train } from '../scripts/train.mjs'
import { samples } from '../models/examples.mjs'
import { predict } from '../src/router.js'
import { invitation, readInvitation, manifest, plan, radio } from '../src/flight.js'
import { tags } from '../src/ui.js'
import { worlds } from '../src/worlds.js'

const model = train()
test('build is reproducible', () => {
  assert.deepEqual(model, train())
  assert.equal(model.rows, samples.flat().length)
})
test('each example button has a flight in both languages', () => {
  for (const lines of Object.values(tags)) {
    lines.forEach((s, i) => assert.equal(predict(s, model).best, i, s))
  }
})
test('18 additional author-selected routing checks', () => {
  const rows = [
    ['老板临时约了个会', 'This meeting could have been an email'],
    ['群聊跳出了上百条消息', 'Too many notifications from friends'],
    ['我的眼睛都要睁不开了好困啊', 'Last night I only slept three hours'],
    ['我还没写完明天要交的毕业论文', 'Tomorrow is my last exam'],
    ['今天突然很想念我的家人', 'I really miss my sister'],
    ['每个月的钱都拿去交房租了', 'My card bill ate my paycheck'],
    ['未来到底要走哪条路', 'So many options I cannot decide'],
    ['有人插队我快气疯了', 'I am furious about the mess'],
    ['上班路上又堵车了', 'My commute takes two hours'],
  ]
  rows.forEach((row, i) =>
    row.forEach((s) => {
      assert.ok(!samples.flat().includes(s))
      assert.equal(predict(s, model).best, i, s)
    }),
  )
})
test('mystery flights, mixed concerns and a specific dispatch', () => {
  for (const s of ['🪐', '123456', '吃葡萄不吐葡萄皮']) assert.equal(plan(s, model, 6).surprise, true)
  const trip = plan('烦死了，论文还没写完', model, 42)
  assert.equal(trip.souvenir, 3)
  assert.match(radio('再开个会', 'zh', {}), /鹦鹉/)
})
test('no duplicate planets across nine reroutes', () => {
  const visited = []
  for (let i = 0; i < 9; i++) visited.push(plan('太累了', model, 8, visited).i)
  assert.equal(new Set(visited).size, 9)
})
test('each pair gets the same itinerary, random id and adjoining seats', () => {
  for (const { i } of worlds)
    for (const lang of ['en', 'zh'])
      for (const seed of [0, 1, 7, 321546, 0xffffffff]) {
        const a = { i, seed, seat: 'A', text: 'SECRET', souvenir: (i + 1) % 9 }
        const href = invitation(a)
        assert.equal(href, invitation({ i, seed }))
        const b = readInvitation(href)
        assert.deepEqual(b, { i, seed, seat: 'B' })
        const p = manifest(a, lang),
          q = manifest(b, lang)
        assert.equal(p.neighbor, q.seat)
        assert.equal(p.flight, q.flight)
        assert.equal(p.gate, q.gate)
        assert.equal(q.id, p.id)
        assert.deepEqual(p.stops, q.stops)
        assert.ok(q.stops.every(Boolean) && p.gift && p.law)
      }
})
test('invalid invites stay at check-in', () => {
  for (const hash of [
    '#join/EOD/zzzzzzz',
    '#join/XXX/1',
    '#join/EOD/00',
    '#join/BAY/-1',
    '#join/EOD/1+secret',
    '<script>',
    '#join/DND/abc?x',
  ])
    assert.equal(readInvitation(hash), null)
})
