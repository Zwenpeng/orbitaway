import test from 'node:test'
import assert from 'node:assert/strict'
import { loungeClock } from '../src/lounge.js'

test('each break steps through three prompts and catches up after a background tab wakes', () => {
  for (const minutes of [1, 3, 5]) {
    let now = 1000
    const clock = loungeClock(minutes, () => now)
    assert.equal(clock().state, 'ready')
    assert.equal(clock('start').seconds, minutes * 60)
    for (const step of [0, 1, 2]) {
      assert.equal(clock().step, step)
      now += minutes * 20000
    }
    now += 50000
    assert.deepEqual(clock(), { state: 'done', seconds: 0, progress: 1, step: 2, completed: true })
    assert.equal(clock().completed, false)
    assert.equal(clock('start').state, 'running')
    assert.equal(clock().seconds, minutes * 60)
  }
})

test('pause preserves fractional seconds, resume uses a new deadline and reset cancels', () => {
  let now = 0
  const clock = loungeClock(1, () => now)
  clock('start')
  now += 19999
  assert.equal(clock('pause').state, 'paused')
  now += 800000
  assert.equal(clock().step, 0)
  assert.equal(clock('resume').seconds, 41)
  now++
  assert.equal(clock().step, 1)
  assert.equal(clock('reset').state, 'ready')
  now += 60000
  assert.equal(clock().seconds, 60)
  assert.equal(clock().completed, false)
})
