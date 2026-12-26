import { validateTrip } from '../voyage/world.js'
import { escape as e } from '../voyage/ui.js'
import { milestones, logOf } from './journal.js'
import { I, b, btnBack, $ } from './ui.js'

const badges = [
  ['orbit', '第一束光', 'First light', '收藏第一颗星球', 'Save a first planet'],
  ['mail', '信使', 'Correspondent', '收藏一封平行宇宙来信', 'Save a parallel letter'],
  ['grow', '造景师', 'Gardener', '确认一次星球变化', 'Confirm a change'],
  ['pair', '双子星', 'Twin stars', '收藏一趟双人航线', 'Save a pair flight'],
  ['calendar', '时间旅人', 'Timekeeper', '封存一封时光信', 'Seal a time letter'],
  ['time', '故地重游', 'Homecoming', '盖一枚回访戳', 'Stamp a return'],
  [
    'globe',
    '四方领航员',
    'Four horizons',
    '收藏雪岛、云港、潮湾与夜城',
    'Save all four landscape types',
  ],
  [
    'star',
    '星尘收藏家',
    'Stardust',
    '收藏三颗星球，解锁流星雨和隐藏航线',
    'Save three planets to unlock meteors and a secret flight',
  ],
]
export function awardName(i, t) {
  return t(...badges[i].slice(1, 3))
}
function secretTrip(locale, seed, choice) {
  const zh = locale === 'zh'
  const landmarks = zh
    ? ['无名站', '倒走的桥', '末班灯塔']
    : ['Station Zero', 'Backwards Bridge', 'Last Light']
  const stops = zh
    ? [
        ['把没用完的车票折成一只鸟。', '在时刻表的空白处写一个星期。'],
        ['往回走三步，找回刚才漏听的那一声笑。', '给水里的星星扔一个救生圈。'],
        ['在归航之前，用最后一分钟看一场流星雨。', '把最后一分钟寄给下一位旅客。'],
      ]
    : [
        ['Fold your unused ticket into a bird.', 'Write a whole week in the timetable margin.'],
        [
          'Take three steps back for a laugh you missed.',
          'Throw a life ring to a star in the water.',
        ],
        ['Spend your last minute watching meteors.', 'Mail the last minute to the next traveler.'],
      ]
  return validateTrip({
    schemaVersion: 1,
    rendererVersion: 1,
    uid: crypto.randomUUID(),
    seed,
    created: Date.now(),
    locale,
    i: 8,
    mood: 0,
    choice: 2,
    source: 'secret',
    action: null,
    swap: choice === 0 ? 0 : 4,
    letters: [],
    world: {
      name: zh ? '第六十一秒' : 'Second Sixty-One',
      tagline: zh
        ? '两分钟之间，藏着一座没有时差的岛。'
        : 'Between the minutes lies an island outside time.',
      law: zh
        ? '错过末班车的人，自动拥有多一分钟。'
        : 'Miss the last train and the island gives you an extra minute.',
      resident: zh ? '给钟表放假的站长' : 'a stationmaster who gives clocks a day off',
      gift: zh
        ? ['一只不着急的秒针', '一张写着慢点走的返程票'][choice]
        : ['a second hand in no hurry', 'a ticket that says “take your time”'][choice],
      landmarks,
      stops: stops.map((pair, i) => pair.map((a) => landmarks[i] + ' · ' + a)),
      scene: {
        biome: 'snow_islands',
        palette: choice ? 'coral_evening' : 'violet_night',
        rings: 2,
        landmark: 'lighthouse',
        sky: 'stardust',
      },
    },
  })
}
export function awards(ctx) {
  const { t, desk, panel, locale } = ctx
  const eligible = () => milestones(desk.library.state.trips).at(-1)
  return {
    awards() {
      const available = milestones(desk.library.state.trips)
      panel(
        t('星际勋章', 'Travel badges'),
        `<div class="u-book-head">${btnBack(t)} <small>${available.filter(Boolean).length} / ${badges.length}</small></div>
       <div class="u-badges">${badges
         .map(
           ([icon, zh, en, a, f], i) => `<div class="${available[i] ? 'earned' : ''}">
        <i>${I(icon)}</i><strong>${t(zh, en)}</strong><span>${t(a, f)}</span><small>${available[i] ? t('已点亮', 'Earned') : t('待发现', 'To discover')}</small></div>`,
         )
         .join('')}</div>
       <p class="u-hint">${t('勋章随现有收藏点亮。没有连续打卡，也没有倒计时。', 'Based on your current collection. No streaks, no countdowns.')}</p>
       ${available.at(-1) ? b('secret', I('star') + t('收到一段神秘信号', 'An unknown signal') + ' ↗', 'u-secret') : ''}`,
        'u-wide',
      )
    },
    secret() {
      if (!eligible()) throw Error('conflict')
      const x = desk.library.state.trips.find((x) => x.source === 'secret')
      panel(
        t('隐藏航线', 'Secret route'),
        `<div class="u-form">
       <div class="u-letter-head"><div><small>00:00:61　/　OA</small><h3>${t('多出的一分钟。', 'One spare minute.')}</h3></div>${I('star')}</div>
       <strong>${t('末班车已经开走。站长把地球的时钟拨慢了一格。这一分钟，你想留给谁？', 'The last train has gone. The stationmaster has turned Earth’s clock back one notch. Who gets this minute?')}</strong>
       ${[t('给自己，去看一场流星雨', 'Keep it for a meteor shower'), t('给下一位迟到的旅客', 'Leave it for a late arrival')].map((l, i) => b('secretLand', l + I('arrow'), 'vchoice', i)).join('')}
       ${x ? b('locate', t('重访', 'Revisit') + ' ' + e(x.world.name), 'vlink', x.uid) : ''}
       ${btnBack(t, 'awards', t('勋章', 'Badges'))}</div>`,
      )
    },
    secretLand(n) {
      if (!eligible()) throw Error('conflict')
      ctx.open({ ...secretTrip(locale(), ctx.seed(), Number(n)), effects: ['comet'] }, true)
    },
  }
}
