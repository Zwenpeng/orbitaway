import { predict, focusText } from './router.js'
import { worlds, details } from './worlds.js'

export function plan(text, model, seed, excluded = []) {
  const { ranking, best } = predict(text, model)
  const pool = ranking.filter((x) => !excluded.includes(x.i))
  const confident = best === null ? [] : pool.filter((x) => x.score >= 0.32)
  const chosen = confident[0] || pool[seed % pool.length] || ranking[0]
  const other =
    best === null
      ? null
      : ranking.find((x) => x.i !== chosen.i && x.score > Math.max(0.65, chosen.score * 0.32))
  return {
    i: chosen.i,
    seed,
    seat: 'A',
    souvenir: other?.i ?? chosen.i,
    surprise: best === null || !confident.length,
  }
}

export function manifest(trip, lang) {
  const { i, seed, seat, souvenir = i } = trip
  // The itinerary is editable without renumbering the flight, gate or seat.
  const swap = trip.swap ?? 0
  const dst = details(i, lang, seed ^ swap)
  const two = (n) => String(n).padStart(2, '0')
  const flight = 'OA' + (100 + ((seed >>> 4) % 900))
  const row = two(1 + ((seed >>> 12) % 32))
  const gate = String.fromCharCode(65 + i) + two(1 + (seed % 12))
  const id = seed.toString(36).toUpperCase().padStart(7, '0')
  const gift = details(souvenir, lang, seed).gift
  return {
    ...dst,
    swap,
    flight,
    gate,
    row,
    seat: row + seat,
    id,
    seed,
    gift,
    boarding: two(6 + ((seed >>> 8) % 16)) + ':' + two((seed % 12) * 5),
    neighbor: row + (seat === 'A' ? 'B' : 'A'),
  }
}

// Link payload deliberately excludes the text, its hash, and secondary themes.
export function invitation({ i, seed, swap = 0 }) {
  return '#join/' + worlds[i].code + '/' + seed.toString(36) + (swap ? '/' + swap : '')
}
export function readInvitation(hash) {
  const m = /^#join\/([A-Z]{3})\/([0-9a-z]{1,7})(?:\/([1-7]))?$/.exec(hash)
  if (!m) return null
  const i = worlds.findIndex((w) => w.code === m[1])
  const seed = parseInt(m[2], 36)
  if (i < 0 || seed > 0xffffffff || seed.toString(36) !== m[2]) return null
  return { i, seed, seat: 'B', ...(m[3] ? { swap: Number(m[3]) } : {}) }
}

export function swapStop(trip, index) {
  if (!Number.isInteger(index) || index < 0 || index > 2) throw new RangeError('Unknown stop')
  return { ...trip, swap: (trip.swap ?? 0) ^ (1 << index) }
}

// Use the viewer's calendar date, even across daylight saving changes.
// The step of five covers all nine destinations before repeating.
export function dailyTrip(date = new Date()) {
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
  const i = (((day * 5) % worlds.length) + worlds.length) % worlds.length
  let seed = Math.imul(day ^ 0xa71f, 0x45d9f3b)
  seed = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b)
  return { i, seed: (seed ^ (seed >>> 16)) >>> 0, seat: 'A', daily: true }
}

const dispatches = [
  [
    /ppt|slides?|presentation/i,
    '你的演示文稿已转交给天空放映。每翻一页，就换一片云。',
    'Your slide deck is now playing in the sky. Each slide brings a different cloud.',
  ],
  [
    /会议|开会|个会|meeting|standup/i,
    '一只鹦鹉会替你参会。它只会说一句“今天先到这儿”。',
    'A parrot took your meeting. Its only line is “Let’s wrap this up.”',
  ],
  [
    /论文|答辩|导师|thesis|paper|dissertation/i,
    '你的论文已交由三只猫评审。它们一致认为，纸张很适合晒太阳。',
    'Three cats reviewed your paper. They unanimously recommend it as a sunbed.',
  ],
  [
    /消息|微信|未读|message|inbox|unread/i,
    '所有未读消息都被折成了小船。顺水漂走的，算已读。',
    'Every unread message is now a paper boat. Anything that floats away counts as read.',
  ],
  [
    /考试|期末|exam|finals/i,
    '今天只考一道题。窗外那朵云像什么？所有答案都给满分。',
    'One question on today’s exam. What does that cloud look like? All answers get full marks.',
  ],
  [
    /房租|rent\b/i,
    '这趟旅行的房租已由一只蜗牛垫付。它自带房产。',
    'Your rent is covered by a snail. It owns its home.',
  ],
  [
    /通勤|地铁|堵车|subway|commut|traffic/i,
    '本次列车跳过所有换乘站，给你留了一个看风景的靠窗座。',
    'This train skips every transfer. There is a window seat with your name on it.',
  ],
  [
    /加班|overtime|working late/i,
    '加班申请已被宇宙驳回。理由是今晚的天空缺少一名观众。',
    'Overtime denied. Tonight’s sky is short one spectator.',
  ],
  [
    /代码|bug|coding|debug/i,
    '程序还在运行。等你回来，萤火虫会把最后一个 bug 领走。',
    'Leave it running. A firefly will collect the last bug before you return.',
  ],
  [
    /闹钟|alarm/i,
    '闹钟申请了一天假，今天由阳光负责叫早。它答应晚点来。',
    'Your alarm took the day off. Sunlight has the morning shift and promised to be late.',
  ],
]
export function radio(text, lang, destination) {
  const focus = focusText(text)
  return dispatches.find(([r]) => r.test(focus))?.[lang === 'zh' ? 1 : 2] || destination.radio
}
