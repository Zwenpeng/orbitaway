import { biomes, palettes, props, skies, random, validateWorld, details } from './world.js'

// Each desk item has a second life abroad. No fragment of the input goes into the saved edition.
const items = [
  [
    '工牌',
    'work badge',
    '腾出双手看落日',
    'watch the sunset hands-free',
    '用它刷开一扇日落门',
    'unlock a sunset',
    '一张日落通行证',
    'a sunset pass',
  ],
  [
    '手机',
    'phone',
    '让贝壳替我接听',
    'let the shells take calls',
    '把它调成海浪模式',
    'tune it to the tide',
    '一枚会接电话的贝壳',
    'a seashell receiver',
  ],
  [
    '闹钟',
    'alarm clock',
    '请猫替我叫早',
    'let the cat wake me',
    '把指针拨到自然醒',
    'set it to “whenever”',
    '一只无指针闹钟',
    'a clock without hands',
  ],
  [
    '红笔',
    'red pen',
    '借给书店的孩子',
    'lend it to a young reader',
    '用它画一座桥',
    'draw a bridge with it',
    '一张永远留白的书签',
    'a blank bookmark',
  ],
  [
    '旧照片',
    'old photograph',
    '让邮差替我保管',
    'leave it with the postcat',
    '把照片装进漂流瓶',
    'send it out to sea',
    '一枚会回声的邮票',
    'an echo stamp',
  ],
  [
    '账单',
    'bill',
    '交给面包店抵面粉',
    'trade it for flour',
    '折一只纸船去兜风',
    'fold it into a boat',
    '一张免费早餐券',
    'a breakfast token',
  ],
  [
    '指南针',
    'compass',
    '让它先休个假',
    'give it the day off',
    '把北方改成好奇心',
    'let it point to curiosity',
    '一枚任性指南针',
    'a curious compass',
  ],
  [
    '气压表',
    'barometer',
    '把坏天气存在这里',
    'leave the storm here',
    '用它测量泡泡的脾气',
    'test a bubble’s temper',
    '一瓶放晴的空气',
    'a bottle of clear skies',
  ],
  [
    '日历',
    'calendar',
    '把星期一留在地球',
    'leave Monday behind',
    '在里面画个星期八',
    'add an eighth day',
    '一张没有日期的车票',
    'an undated ticket',
  ],
]
export function baggage(i, lang) {
  const a = items[i].filter((_, j) => j % 2 === (lang === 'zh' ? 0 : 1))
  return { item: a[0], actions: a.slice(1, 3), gift: a[3] }
}
export const moods = { zh: ['安静', '荒诞', '冒险'], en: ['Quiet', 'Whimsical', 'Adventure'] }
export const roles = {
  zh: ['另一种人生的我', '十年后的我', '当地居民'],
  en: ['Another me', 'Me in ten years', 'A local'],
}
const map = [3, 2, 1, 0, 2, 3, 0, 1, 3]
const books = [
  [
    ['第十九稿星', '修改意见只能写在雪上。', '冰川边的灯塔猫', '雪稿广场', '页码群岛', '留白灯塔'],
    [
      'Draft Nineteen',
      'Every revision must be written in snow.',
      'the lighthouse cat',
      'Draft Square',
      'Page Isles',
      'Margin Light',
    ],
    [
      '在@写一个句号，看太阳把它擦掉。',
      '到@找一片从未被改过的雪花。',
      '乘纸飞机俯瞰@，找找遗漏的页码。',
      '把@的第一座雪山折成书角。',
      '到@看积雪融化，流进空白页。',
      '替@的猫点一盏不催稿的灯。',
    ],
    [
      'Draw a full stop in @. Let the sun erase it.',
      'Catch one unedited snowflake in @.',
      'Fly over @ on a paper plane.',
      'Fold the first hill of @ into a bookmark.',
      'Watch snow melt into a blank page at @.',
      'Light the lamp for the cat at @.',
    ],
  ],
  [
    [
      '明早再响岛',
      '最后一位旅客醒来，太阳才能升起。',
      '爱打瞌睡的云朵裁缝',
      '云床码头',
      '梦境食堂',
      '月牙站台',
    ],
    [
      'Snooze Island',
      'Dawn waits for the very last sleeper.',
      'the sleepy cloud tailor',
      'Pillow Pier',
      'Dream Diner',
      'Crescent Stop',
    ],
    [
      '在@挑一朵会打呼噜的枕头。',
      '让@的裁缝量一量你打哈欠的长度。',
      '到@吃星星馄饨，最后一颗藏着好梦。',
      '去@帮厨，把月光搅进一杯热牛奶。',
      '在@等一班永远不催人的车。',
      '替@值班的猫数完最后三颗星。',
    ],
    [
      'Find a snoring pillow at @.',
      'Let the tailor measure your yawn at @.',
      'Order star dumplings at @. Save the last dream.',
      'Stir moonlight into warm milk at @.',
      'Wait at @ for a train that never hurries.',
      'Count the final three stars for the cat at @.',
    ],
  ],
  [
    [
      '失联潮汐湾',
      '消息只能由退潮的海水送达。',
      '替人守信的白色海鸥',
      '静音沙滩',
      '退潮信局',
      '回声礁',
    ],
    [
      'Low Tide Bay',
      'Only the ebb tide can deliver messages.',
      'the gull who keeps secrets',
      'Silent Beach',
      'Tide Post',
      'Echo Reef',
    ],
    [
      '把未读的红点埋进@，等它们长成珊瑚。',
      '在@捡起一枚只会说晚安的贝壳。',
      '把一句没说完的话寄存到@。',
      '去@挑一张永远不会过期的邮票。',
      '在@把想念喊给一头路过的鲸。',
      '等@把你的声音轻轻还给你。',
    ],
    [
      'Plant unread dots at @. They grow into coral.',
      'Collect a shell that says goodnight on @.',
      'Leave an unfinished thought at @.',
      'Ask @ for a stamp that never expires.',
      'Call out to a passing whale at @.',
      'Let @ return your voice a little softer.',
    ],
  ],
  [
    [
      '暂时不营业星',
      '只招待没有预约的客人。',
      '不看时间的咖啡师',
      '晚开小巷',
      '放空咖啡馆',
      '末班天台',
    ],
    [
      'Off Duty',
      'Only guests without plans may enter.',
      'the clockless barista',
      'Late Lane',
      'Idle Café',
      'Last Roof',
    ],
    [
      '在@挑一家还没有开门的店，陪它发呆。',
      '跟着@的橘猫走到第一片阳光里。',
      '向@点一杯不赶时间的拿铁。',
      '去@尝一口刚烤好的月亮。',
      '在@和店长一起关掉整条街的钟。',
      '到@把最后一份待办折成星星。',
    ],
    [
      'Keep a closed shop company in @.',
      'Follow a cat through @ to the first sunbeam.',
      'Order a slow latte at @.',
      'Taste a freshly baked moon at @.',
      'Switch off all the clocks from @.',
      'Fold the last task into a star on @.',
    ],
  ],
]
const extras = [
  ['乘纸飞机去@，听一场雪。', '在@跟雪人交换一段白日梦。', '从@借一双雪橇，追一颗流星。'],
  ['在@坐上一会儿，让呼吸跟着云走。', '在@报名参加全岛哈欠比赛。', '搭乘@的气球去月亮背面。'],
  ['在@听海浪数到十。', '到@请章鱼给你盖八个邮戳。', '从@扬帆，跟着白鲸去远方。'],
  ['在@等一杯咖啡慢慢变凉。', '去@和一张听得懂话的椅子聊天。', '沿着@的灯串走到屋顶尽头。'],
]
const alt = [
  [
    'Listen to snow settle at @.',
    'Trade daydreams with a snowman at @.',
    'Borrow a sled at @ and chase a star.',
  ],
  [
    'Breathe with the clouds at @.',
    'Enter a yawning contest at @.',
    'Ride a balloon to the moon from @.',
  ],
  [
    'Count ten waves at @.',
    'Ask an octopus for eight stamps at @.',
    'Set sail with a whale from @.',
  ],
  ['Let your coffee cool at @.', 'Chat with a very good chair at @.', 'Follow the lights above @.'],
]
const names = [
  [
    '准点落日街',
    '回音请假湾',
    '明早再响岛',
    '第十九稿星',
    '想念回声海',
    '面包月台',
    '岔路雪国',
    '云朵泄气站',
    '暂时不营业星',
  ],
  [
    'Sunset Street',
    'Away Bay',
    'Snooze Island',
    'Draft Nineteen',
    'Echo Sea',
    'Bread Terminal',
    'Snow Crossroads',
    'Cloud Vent',
    'Off Duty',
  ],
]
const prefix = [
  ['雾蓝', '奶油', '风铃', '橘子', '银沙', '晚风', '柠檬', '薄荷', '极光', '琥珀', '桃色', '星屑'],
  [
    'Misty',
    'Ivory',
    'Chime',
    'Citrus',
    'Silver',
    'Dusk',
    'Lemon',
    'Mint',
    'Aurora',
    'Amber',
    'Peach',
    'Starry',
  ],
]
const endings = [
  ['雪页岛', '梦游屿', '低潮湾', '夜市星'],
  ['Snowfall', 'Daydream', 'Low Tide', 'Night Fair'],
]
export function localWorld({ seed, i, locale, mood, choice }, recent = []) {
  const en = locale === 'en' ? 1 : 0,
    r = random(seed),
    k = recent.includes(names[en][i]) ? (map[i] + 1 + (seed % 3)) % 4 : map[i],
    b = books[k]
  const [, law, resident, ...landmarks] = b[en]
  const { item, actions, gift } = baggage(i, locale)
  const picked = actions[choice]
  let name = names[en][i]
  if (recent.includes(name) || mood !== 0) {
    const start = Math.floor(r() * 12)
    for (let a = 0; a < 12; a++) {
      name = prefix[en][(start + a) % 12] + (en ? ' ' : '') + endings[en][k]
      if (!recent.includes(name)) break
    }
  }
  const stops = landmarks.map((land, j) => {
    let pair = b[2 + en].slice(2 * j, 2 * j + 2)
    if (r() > 0.5) pair.reverse()
    if (j === 1) pair[0] = (en ? alt : extras)[k][mood]
    if (j === 2 && choice === 1) pair[0] = en ? 'At @, ' + picked + '.' : '在@，' + picked + '。'
    return pair.map((x) => x.replace('@', land))
  })
  const tagline =
    choice === 2
      ? law
      : en
        ? (choice ? 'Bring your ' : 'Leave your ') +
          item +
          '. ' +
          picked[0].toUpperCase() +
          picked.slice(1) +
          '.'
        : (choice ? '带上' : '寄存') + item + '，' + picked + '。'
  return validateWorld(
    {
      name,
      tagline,
      law,
      resident,
      landmarks,
      stops,
      gift:
        choice === 0
          ? gift
          : choice === 1
            ? en
              ? 'a souvenir ' + item
              : '一件刻着星图的' + item
            : en
              ? 'a first-class cloud'
              : '一朵头等舱的云',
      scene: {
        biome: biomes[k],
        palette: palettes[(k + mood) % 4],
        landmark: props[k],
        sky: skies[k],
        rings: Math.floor(r() * 3),
      },
    },
    locale,
  )
}
export function localLetter(trip, role) {
  const { world: w, locale, choice } = trip
  const { item, actions } = baggage(trip.i, locale)
  const stop = details(trip).stops[1]
  if (locale === 'zh') {
    const opening = [
      '我在这里开了一家小书店。今早刚把门推开，风就翻到了你来过的那一页。',
      '十年过去了，我还是会想起这一天。那张票的折痕里，竟然还藏着一线金色的光。',
      '我是' + w.resident + '。你走后，我把那张靠窗的椅子又擦了一遍。',
    ][role]
    const echo =
      trip.action && !actions.some((a) => trip.action.endsWith(a)) && choice !== 2
        ? '那天在出境处，你做了这个选择：“' + trip.action + '”。'
        : choice === 2
          ? '那天你轻装出发，风把空行李箱吹得像一面帆。'
          : trip.i === 3 && choice === 0
            ? '你寄存的红笔，书店里的孩子用它给每一页画了太阳。'
            : '你为' + item + '做的那个决定，我一直记得。你说，' + actions[choice] + '。'
    return (
      opening +
      ' 还记得下午那一站吗？“' +
      stop +
      '” ' +
      echo +
      ' 如果再来' +
      w.name +
      '，到' +
      w.landmarks[2] +
      '找我。我们还坐老位置。'
    )
  }
  const opening = [
    'I run a tiny bookshop here. This morning the wind opened a book to the page you once folded.',
    'Ten years on, your boarding pass still holds a line of sunlight in its crease.',
    'It’s me, ' + w.resident + '. I kept your chair by the window.',
  ][role]
  return (
    opening +
    ' Your afternoon plan is still on the wall. “' +
    stop +
    '” ' +
    (trip.action && !actions.some((a) => trip.action.endsWith(a)) && choice !== 2
      ? 'At customs you chose “' + trip.action + '”.'
      : choice === 2
        ? 'You flew light that day.'
        : trip.i === 3 && choice === 0
          ? 'A child used the red pen you left behind to draw a sun on every page.'
          : 'I remember your decision about the ' + item + ' — ' + actions[choice] + '.') +
    ' Next time you visit ' +
    w.name +
    ', meet me at ' +
    w.landmarks[2] +
    '.'
  )
}
