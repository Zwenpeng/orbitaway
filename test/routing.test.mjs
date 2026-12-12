import test from 'node:test'
import assert from 'node:assert/strict'
import { train } from '../scripts/train.mjs'
import { samples } from '../models/examples.mjs'
import { predict } from '../src/router.js'
import { plan } from '../src/flight.js'

const model = train()
const trainingLines = new Set(samples.flat())

// Handwritten regression cases, not an independent accuracy benchmark.
function checkRoutes(cases) {
  for (const [text, wanted] of cases) {
    assert.ok(!trainingLines.has(text), 'Unexpected training example: ' + text)
    assert.equal(predict(text, model).best, wanted, text)
  }
}

test('everyday complaints in each language', () => {
  checkRoutes([
    ['周六凭什么还要我去值班啊', 0],
    ['Yet another pointless Monday meeting', 0],
    ['好想把手机调成飞行模式', 1],
    ['Why is my phone always buzzing?', 1],
    ['只想找个地方躺一会儿', 2],
    ['I barely slept yesterday', 2],
    ['开题报告写了三小时还没动笔', 3],
    ['My coursework is due this afternoon', 3],
    ['突然特别想念我爸妈', 4],
    ['My best friend just moved away', 4],
    ['房东又来催租了', 5],
    ['Will I ever be able to afford groceries?', 5],
    ['两份offer到底该怎么选啊', 6],
    ['I keep second guessing my choices', 6],
    ['我今天真的被惹毛了', 7],
    ['Absolutely fuming right now', 7],
    ['日子过得像复制粘贴一样', 8],
    ['My train has another delay', 8],
  ])
})

test('rejecting one topic does not give it back as a souvenir', () => {
  for (const [text, wanted] of [
    ['不想加班只想睡觉', 2],
    ['不是工作的问题，我只是有点想家', 4],
    ['不是没钱，而是想躺平', 2],
    ['我不焦虑，我就是困', 2],
    ['我没失恋，只是单纯想睡觉', 2],
    ['I am not tired, I just miss home', 4],
    ['It’s not about work. I am homesick', 4],
    ['Not angry, just tired', 2],
    ['I don’t want to work, I just want to sleep', 2],
  ]) {
    const trip = plan(text, model, 2)
    assert.equal(trip.surprise, false, text)
    assert.equal(trip.i, wanted, text)
    assert.equal(trip.souvenir, wanted, text)
  }
})

test('negative wording often expresses the complaint itself', () => {
  checkRoutes([
    ['我真不想上班了', 0],
    ['I do not want to work today', 0],
    ['今晚谁也不想见', 1],
    ['I can’t sleep at all', 2],
    ['最近晚上都没睡好', 2],
    ['Not enough sleep this week', 2],
    ['卡里真的没钱了', 5],
    ['No money until Friday', 5],
    ['一直不知道该选哪条路', 6],
    ['So bored, nothing to do', 8],
  ])
})

test('no topic from greetings, filler or an unrelated character sequence', () => {
  for (const text of [
    '积累',
    '早上好',
    '今天阳光真好',
    '我喜欢吃苹果',
    '没什么',
    '世界和平',
    '今天有点',
    '随便写点什么',
    '苹果和香蕉',
    'Good morning!',
    'A day',
    'I love cats',
    'go',
    'How are you?',
    'apples and oranges',
    'something nice',
    '1234',
    '🎈',
  ]) {
    assert.equal(predict(text, model).best, null, text)
    assert.ok(plan(text, model, 4).surprise, text)
  }
})
test('two independent concerns can still lead to two different themes', () => {
  for (const [text, pair] of [
    ['烦死了，论文还没写完', [7, 3]],
    ['overtime and rent', [0, 5]],
  ]) {
    const trip = plan(text, model, 7)
    assert.deepEqual([trip.i, trip.souvenir].sort(), pair.sort(), text)
  }
})
