import test from 'node:test'
import assert from 'node:assert/strict'
import { train } from '../scripts/train.mjs'
import { plan, manifest } from '../src/flight.js'
import { localWorld, localLetter } from '../src/voyage/local.js'

// Synthetic cases for structural checks. These do not grade relevance or emotional tone.
const sets = {
  zh: [
    ['好想睡觉', '又开会', '明天交论文', '工资花完了', '想家了'],
    ['写论文忘记回消息', '想回家又得加班', '刚失恋还要考试', '好困但是要上班', '房租涨了还想旅行'],
    ['不用加班真稀奇', '我才不困呢', '工资越花越多才怪', '可太喜欢改论文了', '没有不开心'],
    ['嗯', '。', '哦哦', '随便', '不知道'],
    ['不想讲话', '想坐一会儿', '希望没人打扰', '告别很难', '想一个人待着'],
    ['叹'.repeat(160), '🪐'.repeat(80), '<script>星星</script>', '空行\n下一句', '你好…☆\u200b'],
  ],
  en: [
    ['Need a nap', 'Work again', 'Thesis due', 'Rent is up', 'I miss home'],
    [
      'Late at work and broke',
      'Exams and a breakup',
      'Miss home at work',
      'Too tired to reply',
      'Lost sleep over rent',
    ],
    [
      'Love another deadline',
      'Definitely not tired',
      'Great, more bills',
      'No more meetings',
      'Fine, just perfect',
    ],
    ['ok', '?', 'yeah', 'anything', 'idk'],
    ['Need quiet', 'A long goodbye', 'I need a minute', 'No talking today', 'Let me rest'],
    ['x'.repeat(160), '★'.repeat(160), '<b>tired</b>', 'new\nline', 'dots…\u200b'],
  ],
}
test('60 synthetic check-ins yield printable classic and local stories without private markers', () => {
  const model = train(),
    times = []
  for (const [locale, groups] of Object.entries(sets))
    for (const [seed, line] of groups.flat().entries()) {
      const input = line.slice(0, 147) + ' TEST_PRIVATE'
      const start = performance.now()
      const classic = plan(input, model, seed)
      const row = { ...classic, locale, mood: seed % 3, choice: seed % 2, swap: seed % 8 }
      const world = localWorld(row)
      times.push(performance.now() - start)
      const output = [manifest(classic, locale), world, localLetter({ ...row, world }, seed % 3)]
      assert.ok(!JSON.stringify(output).includes('TEST_PRIVATE'))
    }
  assert.equal(times.length, 60)
  console.log(
    'Warm local routing + world assembly p95 (ms)',
    times.sort((a, b) => a - b)[56].toFixed(2),
  )
})
