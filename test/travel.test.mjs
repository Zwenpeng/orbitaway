import assert from 'node:assert/strict'
import test from 'node:test'
import { dailyTrip, manifest, readInvitation, invitation, swapStop, radio } from '../src/flight.js'
import { passport, decodeTicket, encodeTicket, ticketKey } from '../src/passport.js'

test('daily flight is stable within a local date, covers all planets and handles year boundaries', () => {
  const ids = []
  for (let day = 26; day < 35; day++) {
    const flight = dailyTrip(new Date(2026, 11, day, 0, 1))
    assert.deepEqual(flight, dailyTrip(new Date(2026, 11, day, 23, 59)))
    assert.equal(readInvitation(invitation(flight)).seed, flight.seed)
    ids.push(flight.i)
  }
  assert.equal(new Set(ids).size, 9)
})

test('all itinerary edits survive invitations without changing seats or departure details', () => {
  for (let i = 0; i < 9; i++)
    for (let swap = 0; swap < 8; swap++) {
      const a = { i, seed: 0xffffffff, seat: 'A', swap }
      const b = readInvitation(invitation(a))
      for (const lang of ['en', 'zh']) {
        const original = manifest({ ...a, swap: 0 }, lang),
          pass = manifest(a, lang)
        const buddy = manifest(b, lang)
        for (const k of ['flight', 'boarding', 'gate', 'seat', 'id']) assert.equal(pass[k], original[k])
        assert.equal(buddy.seat, pass.neighbor)
        assert.deepEqual(buddy.stops, pass.stops)
        for (let n = 0; n < 3; n++) {
          assert.equal(original.stops[n] !== pass.stops[n], Boolean(swap & (1 << n)))
          assert.equal(swapStop(swapStop(a, n), n).swap, swap)
        }
      }
    }
  for (const part of ['/0', '/8', '/05', '/', '/1/2', '?q=hi'])
    assert.equal(readInvitation('#join/ZZZ/1' + part), null)
})
test('bookmarks keep the precise pass with no user-supplied strings', () => {
  const trip = {
    ...dailyTrip(),
    text: 'secret',
    sender: 'secret',
    message: 'secret',
    souvenir: 4,
    swap: 5,
  }
  const key = ticketKey(trip)
  const raw = encodeTicket(trip)
  assert.doesNotMatch(key + raw, /secret/)
  assert.deepEqual(manifest(decodeTicket(key, raw), 'zh'), manifest(trip, 'zh'))
  for (const bad of [
    'not-json',
    '{}',
    'true',
    '[8,4,false,false]',
    '[-1,4,false,false]',
    '[0,99,true,false]',
    '[1,4,"yes",false]',
  ])
    assert.equal(decodeTicket(key, bad), null)
})
test('old stamps and saved tickets work across two tabs and clear within scope', () => {
  class Store {
    setItem(k, v) {
      this[k] = v
    }
    removeItem(k) {
      delete this[k]
    }
    getItem(k) {
      return this[k] ?? null
    }
  }
  const store = new Store()
  store['orbitaway.stamps.1'] = '["MAY"]'
  store.unrelated = 'preserve'
  const a = passport(() => store),
    b = passport(() => store),
    trip = dailyTrip()
  a.visit('DAY')
  a.keep(trip)
  b.rest('DAY')
  b.keep({ ...trip, seat: 'B' })
  a.keep(swapStop(trip, 0))
  assert.equal(a.state.tickets.length, 2)
  assert.deepEqual(a.state.stamps, ['MAY', 'DAY'])
  assert.deepEqual(a.state.stars, ['DAY'])
  assert.equal(a.state.tickets.find((x) => x.seat === 'A').swap, 1)
  a.forget(trip)
  b.refresh()
  assert.equal(b.state.tickets.length, 1)
  b.clear()
  a.refresh()
  assert.equal(a.state.tickets.length + a.state.stamps.length + a.state.stars.length, 0)
  assert.equal(store.unrelated, 'preserve')
})
test('the control tower also ignores a denied theme', () => {
  const d = { radio: 'default' }
  assert.equal(radio('不是论文的问题，只是有点想家', 'zh', d), d.radio)
  assert.equal(radio('It is not about rent. I miss my cat', 'en', d), d.radio)
})
test('blocked storage falls back to the current tab', () => {
  const p = passport(() => {
    throw Error('denied')
  })
  const trip = dailyTrip()
  p.keep(trip)
  assert.equal(p.has(trip), true)
  assert.equal(p.state.persistent, false)
  p.clear()
  assert.equal(p.has(trip), false)
})
