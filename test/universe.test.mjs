import { sharePlan, skyCode, readSky } from '../src/universe/share.js'
import { imprint } from '../src/universe/art.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  editLog,
  edition,
  logOf,
  report,
  lettersDue,
  localDay,
  years,
  catalogue,
  effectsAt,
  milestones,
  selectEdition,
  validDay,
  checkedReports,
} from '../src/universe/journal.js'
import { makePlanet } from '../src/duo/planet.js'
import { inspectBackup } from '../src/voyage/archive.js'

const at = (y, m = 1, d = 10) => +new Date(y, m - 1, d, 9)
const planet = (n = 1) =>
  makePlanet({
    id: crypto.randomUUID(),
    seed: n * 32187,
    created: at(2025, 1, n),
    locale: n % 2 ? 'en' : 'zh',
    a: n % 4,
    b: (n + 1) % 4,
  })
const edit = (x, type, extra = {}, when = at(2026)) =>
  editLog(x, logOf(x).rev, { type, ...extra }, when)
const backup = (x) => ({
  format: 'orbitaway.v3',
  trips: [x],
  classic: { stamps: [], stars: [], tickets: [] },
  profile: { name: 'Test', id: 'TEST100', galaxy: 'Orion', avatar: 0 },
})
test('100 worlds stay searchable and filterable, original tickets do not change', () => {
  const rows = Array.from({ length: 100 }, (_, n) => planet(n + 1))
  rows[7] = edit(rows[7], 'pin')
  assert.deepEqual(catalogue(rows, '', 'pin'), [rows[7]])
  assert.equal(catalogue(rows, '', 'pair').length, 100)
  assert.equal(catalogue(rows, '', '2025').length, 100)
  assert.equal(catalogue(rows, 'twin bridge').length, 50)
  assert.equal(catalogue(rows, '', '', 'first')[0].uid, rows[0].uid)
  assert.equal(milestones(rows).filter(Boolean).length, 4)
  assert.deepEqual(inspectBackup({ ...backup(rows[0]), trips: rows }).trips, rows)
})
test('Immutable event history, explicit visits, inverse actions and stale revisions', () => {
  const x = planet(),
    y = edit(x, 'change', { kind: 'beacon', note: 'Wait for me' }),
    z = edit(y, 'change', { kind: 'garden' })
  assert.deepEqual(effectsAt(z, 0), [])
  assert.deepEqual(effectsAt(z, 1), ['beacon'])
  assert.deepEqual(effectsAt(z), ['beacon', 'garden'])
  assert.deepEqual(effectsAt(edit(z, 'undo')), ['beacon'])
  assert.throws(() => editLog(z, 1, { type: 'undo' }), /conflict/)
  const redacted = edit(z, 'editNote', { id: z.orbit.events[0].id, text: '' })
  assert.ok(!JSON.stringify(redacted).includes('Wait for me'))
  assert.equal(logOf(x).events.length, 0)
  assert.deepEqual(edition(redacted).world, x.world)
  const bad = structuredClone(z)
  bad.orbit.events[1].from = 1
  assert.throws(() => inspectBackup(backup(bad)))
  assert.throws(() =>
    edition({
      ...x,
      orbit: { ...z.orbit, visits: [{ id: crypto.randomUUID(), swap: 1, at: 0, stage: 3 }] },
    }),
  )
})
test('Yearly numbers use only dated tickets and user-stamped visits in local calendar', () => {
  const x = planet(),
    y = edit(x, 'change', { kind: 'garden' }),
    z = edit({ ...y, swap: 2 }, 'visit', {}, at(2026, 11))
  const v = edit(z, 'visit', {}, at(2026, 12))
  assert.equal(report([y], 2026).visits.length, 0)
  assert.equal(report([y], 2026).events.length, 1)
  assert.equal(report([v], 2025).visits[0].swap, x.swap)
  const r = report([v], 2026)
  assert.equal(r.months[10][0].swap, 2)
  assert.equal(r.ranking[0][1], 2)
  assert.equal(r.planets, 1)
  assert.equal(r.first.at, at(2026, 11))
  assert.deepEqual(years([v]), ['2026', '2025'])
  assert.deepEqual(years([]), [])
  assert.throws(() =>
    checkedReports([{ id: x.uid, year: 2025, ids: ['unknown'], text: 'hello', at: 20 }], [x]),
  )
})
test('Sealed local calendar mail, private opt-ins and legacy editions', () => {
  assert.throws(() => validDay('2026-02-29'))
  assert.equal(validDay('2028-02-29'), '2028-02-29')
  const x = edit(planet(), 'remember', { text: 'Can I stay?' })
  const y = edit(x, 'write', { text: 'PRIVATE\nFIRST', day: '2026-01-11' })
  assert.equal(lettersDue([y], localDay(at(2026))).length, 0)
  const box = lettersDue([y], '2026-01-11')
  assert.equal(box.length, 1)
  assert.throws(() => edit(y, 'open', { id: box[0].m.id }))
  const opened = edit(y, 'open', { id: box[0].m.id }, at(2026, 1, 11))
  assert.equal(lettersDue([opened], '2027-01-11').length, 0)
  const v = edit(opened, 'change', { kind: 'beacon', note: 'my private note' })
  const publicPart = JSON.stringify(selectEdition(v, {}))
  assert.doesNotMatch(publicPart, /private|can i stay/i)
  assert.deepEqual(inspectBackup(backup(v)).trips[0], v)
  assert.equal(inspectBackup({ ...backup(v), format: 'orbitaway.v2' }).trips[0].orbit, undefined)
  assert.throws(() => edit(y, 'write', { text: '<html>', day: '2027-01-11' }))
  assert.throws(() => edit(y, 'remember', { text: 'OA-' + 'f'.repeat(64) }))
  assert.throws(() => edit(y, 'write', { text: 'a', day: '2020-01-11' }))
})
test('Map links include only verified visual data, never private fields, messages or account IDs', () => {
  const x = edit(
    edit(edit(planet(), 'change', { kind: 'garden', note: 'TOP SECRET' }), 'remember', {
      text: 'my cat knows this',
    }),
    'write',
    { text: 'for later', day: '2026-02-12' },
  )
  x.letters.push({ text: 'private', role: 2, swap: 0, source: 'local' })
  const view = sharePlan([x], [x.uid])
  assert.equal(view.items[0].name, undefined)
  assert.equal(view.items[0].law, undefined)
  const card = sharePlan([x], [x.uid], { names: true, words: true })
  assert.equal(card.items[0].name, x.world.name)
  assert.equal(card.items[0].gift, x.world.gift)
  assert.ok(!JSON.stringify(card).includes(x.uid))
  assert.doesNotMatch(JSON.stringify(card), /SECRET|private|for later|cat knows/)
  assert.deepEqual(sharePlan([x], [x.uid], { year: '2025' }).items[0].effects, [])
  assert.throws(() => sharePlan([x], [x.uid], { year: '2026' }))
  const code = skyCode(view)
  assert.equal(skyCode(card), code)
  assert.equal(code.length, 8)
  assert.deepEqual(imprint(readSky(code)[0]), imprint(x))
  const trips = Array.from({ length: 12 }, (_, n) =>
    edit(planet(n + 9), 'change', { kind: ['festival', 'comet', 'aurora'][n % 3] }),
  )
  const multi = sharePlan(
    trips,
    trips.map((x) => x.uid),
  )
  assert.deepEqual(
    readSky(skyCode(multi)).map((x) => imprint(x)),
    trips.map((x) => imprint(x)),
  )
  for (const bad of ['', '1', 'Z'.repeat(104), '@@@@@@@a', 'AIABBBBB/', '________', 'AAAAAAAAAA'])
    assert.throws(() => readSky(bad))
  assert.throws(() => sharePlan([x], [x.uid, x.uid]))
  assert.throws(() => sharePlan([x], []))
  assert.throws(() => sharePlan([x], ['unknown']))
})
