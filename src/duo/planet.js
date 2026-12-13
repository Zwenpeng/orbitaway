import { validateTrip, number, one, biomes, palettes, props, skies } from '../voyage/world.js'

// Pick one landscape and one ritual. The same two tags have the same meaning on both seats.
export const terrains = [
  ['初雪群岛', 'Snow islands', '雪', 'Snow', '捧起一片没有脚印的雪', 'Catch untouched snow'],
  ['浮云港口', 'Cloud harbor', '云', 'Cloud', '挑一朵云当作坐垫', 'Pick a cloud cushion'],
  ['月光海岸', 'Moonlit coast', '潮', 'Tide', '听一只贝壳唱歌', 'Hear a shell sing'],
  ['不眠小城', 'Night town', '灯', 'Lamp', '推开一家只在夜里开门的小店', 'Find a midnight shop'],
]
export const rituals = [
  [
    '寄一封信',
    'Send a letter',
    '邮局',
    'Post',
    '把明天的烦恼寄给风',
    'Mail tomorrow’s worries to the wind',
    '风捎来的双人邮戳',
    'twin postmarks',
    '信封必须留一角给风写回信。',
    'Leave a corner of every envelope for the wind.',
  ],
  [
    '去看流星',
    'Catch a star',
    '星台',
    'Stars',
    '等一颗拐弯的流星',
    'Wait for a star to turn',
    '一对装着星光的玻璃瓶',
    'two jars of starlight',
    '流星必须等两个人都抬头才能划过。',
    'Stars wait for two people to look up.',
  ],
  [
    '喝杯热茶',
    'Brew tea',
    '茶室',
    'Tea',
    '泡一壶慢半拍的茶',
    'Brew tea that runs late',
    '一对永远温热的杯子',
    'a pair of warm cups',
    '茶没有凉，时间就不能向前走。',
    'Time stands still until the tea cools.',
  ],
  [
    '听场音乐',
    'Play music',
    '乐团',
    'Music',
    '合奏一首只有两个音的歌',
    'Play a two-note duet',
    '两枚能合奏的音符',
    'two notes in harmony',
    '每一段沉默都算作合奏的一部分。',
    'Silence counts as part of the duet.',
  ],
]
export function makePlanet({ id, seed, created, locale, a, b }) {
  const left = terrains[number(a, 3)],
    right = rituals[number(b, 3)],
    en = one(locale, ['zh', 'en']) === 'en' ? 1 : 0
  const name = en
    ? left[3] + ' ' + right[3] + ' Isle'
    : ['初雪', '浮云', '潮汐', '晚灯'][a] + ['邮局星', '观星岛', '茶室星', '奏鸣湾'][b]
  const places = [
    left[en],
    en ? 'Twin Bridge' : '双子桥',
    en ? 'Little ' + right[3] : '口袋' + right[2],
  ]
  const options = en
    ? [
        [left[5], 'Draw a map for your friend'],
        ['Meet halfway across the bridge', 'Trade the view from each end'],
        [right[5], 'Hide two wishes for your next visit'],
      ]
    : [
        [left[4], '画一张只有朋友看得懂的地图'],
        ['在桥心碰面，交换彼此看到的风景', '一人从一端出发，数数相遇要走几步'],
        [right[4], '把两个心愿藏好，等下次来拆'],
      ]
  return validateTrip({
    schemaVersion: 1,
    rendererVersion: 1,
    uid: id,
    seed,
    created,
    locale,
    i: [3, 2, 1, 0][a],
    swap: 0,
    mood: 0,
    choice: 2,
    action: left[en] + ' · ' + right[en],
    source: 'duo',
    letters: [],
    pair: { a, b, seat: 'A' },
    world: {
      name,
      tagline: en
        ? 'You brought a place and a plan. Meet on Twin Bridge.'
        : '你带来了风景，我带来了心愿。双子桥上见。',
      law: right[8 + en],
      gift: right[6 + en],
      resident: en ? 'the keeper of Twin Bridge' : '替两人保管日落的守桥人',
      landmarks: places,
      stops: options.map((pair, i) => pair.map((s) => places[i] + ' · ' + s)),
      scene: {
        biome: biomes[a],
        landmark: props[a],
        sky: skies[b],
        palette: palettes[(a + b) % 4],
        rings: 2,
      },
    },
  })
}
export function withSeat(trip, seat) {
  const swap = trip.pair.seat !== seat
  const uid = swap ? (parseInt(trip.uid[0], 16) ^ 8).toString(16) + trip.uid.slice(1) : trip.uid
  return validateTrip({
    ...trip,
    uid,
    letters: swap ? [] : trip.letters,
    pair: { ...trip.pair, seat },
  })
}
