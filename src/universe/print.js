import { canvas, imprint, galaxy, mist, planetPrint, rgba, sparkle } from './art.js'
import { random } from '../voyage/world.js'
import { landscape } from '../voyage/scene.js'
import qrcode from '../qrcode.mjs'

const paper = '#fff4d8',
  gold = '#ffd087',
  navy = '#122441',
  hot = '#cb4428'
const heavy = 'Heavy,"Noto Sans SC Variable",sans-serif'
const sans = 'DM,"Noto Sans SC Variable",sans-serif'
const mono = 'Mono,"Noto Sans SC Variable",monospace'
const tau = 2 * Math.PI
const ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t))
const stamp = (n) => String(n).padStart(2, '0')
const family = (size, font, weight) => weight + ' ' + size + 'px ' + font
function rect(c, x, y, w, h, fill) {
  c.fillStyle = fill
  c.fillRect(x, y, w, h)
}
function line(c, x, y, w, color = paper) {
  c.strokeStyle = color
  c.lineWidth = 1.6
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(x + w, y)
  c.stroke()
}
function label(
  c,
  text,
  x,
  y,
  size,
  color = paper,
  font = sans,
  align = 'left',
  width = 936,
  weight = 700,
) {
  c.save()
  c.textAlign = align
  c.textBaseline = 'alphabetic'
  c.fillStyle = color
  c.font = family(size, font, weight)
  const actual = c.measureText(text).width
  if (actual > width) c.font = family((size * width) / actual, font, weight)
  c.fillText(text, x, y, width)
  c.restore()
}
function phrase(
  c,
  value,
  x,
  y,
  sz,
  w,
  color = paper,
  face = sans,
  weight = 700,
  lines = 2,
  center = false,
) {
  const words = value.split(/(?<=[\u3000-\u9fff，。“”？！、])|(?<=\s)|(?=[\u3000-\u9fff])/u)
  const split = () => {
    c.font = family(sz, face, weight)
    const out = []
    let row = ''
    for (const part of words) {
      if (c.measureText(row + part).width > w && row && !/^[？。！，、]/.test(part)) {
        out.push(row.trim())
        row = ''
      }
      row += part
    }
    out.push(row.trim())
    return out
  }
  let rows = split()
  while (rows.length > lines && sz > 19) {
    sz -= 2
    rows = split()
  }
  if (rows.length > lines) {
    rows = rows.slice(0, lines)
    rows[lines - 1] = rows[lines - 1].slice(0, -1) + '…'
  }
  rows.forEach((s, i) =>
    label(c, s, x, y + i * sz * 1.22, sz, color, face, center ? 'center' : 'left', w, weight),
  )
}
function qr(url) {
  const code = qrcode(0, 'M')
  code.addData(url)
  code.make()
  const n = code.getModuleCount(),
    unit = 8,
    image = canvas((n + 8) * unit)
  const c = image.getContext('2d')
  rect(c, 0, 0, image.width, image.height, paper)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++)
      if (code.isDark(y, x)) rect(c, (x + 4) * unit, (y + 4) * unit, unit, unit, navy)
  return image
}
function header(c, tag, color) {
  label(c, 'OrbitAway', 64, 93, 43, color, heavy, 'left', 338, 900)
  label(c, tag, 1016, 86, 22, color, mono, 'right', 536)
  line(c, 64, 117, 952, color)
}
function vignette(c, bottom = false) {
  const g = c.createLinearGradient(0, 0, 0, 1350)
  g.addColorStop(0, '#061027bf')
  g.addColorStop(0.37, '#06102700')
  g.addColorStop(0.51, '#06102700')
  g.addColorStop(1, bottom ? '#061027e6' : '#06102799')
  rect(c, 0, 0, 1080, 1350, g)
}
function sky(c, t) {
  const img = galaxy()
  c.drawImage(img, -520 + 22 * Math.sin(t), -80 + 20 * Math.cos(t), 2368, 1480)
  vignette(c)
  const r = random(847692)
  for (let i = 0; i < 42; i++) {
    const x = r() * 1080,
      y = 130 + r() * 1030
    const k = (1 + Math.sin(t + i)) * 0.49
    sparkle(c, x, y, k * (6 + 9 * r()), rgba([255, 243, 196], 0.32 + 0.51 * k))
  }
}
function linework(c, x, y, radius, tilt, squash, color = '#fff7df47') {
  c.save()
  c.translate(x, y)
  c.rotate(tilt)
  c.strokeStyle = color
  c.lineWidth = 1.35
  c.beginPath()
  c.ellipse(0, 0, radius, radius * squash, 0, 0, tau)
  c.stroke()
  c.restore()
}
function drawBody(c, body, x, y, r, moon = false, resolution = 620) {
  const size = resolution === 620 ? 1500 : 422
  const key = moon ? 'withMoon' : 'alone'
  if (!body[key]) {
    const sprite = canvas(size)
    const layer = sprite.getContext('2d', { willReadFrequently: true })
    planetPrint(layer, body, size / 2, size / 2, size / 4.8, { moon, resolution })
    body[key] = sprite
  }
  const w = r * 4.8
  c.drawImage(body[key], x - w / 2, y - w / 2, w, w)
}
function globe(c, bodies, t, labels = false) {
  const main = bodies[0],
    y = 687
  c.save()
  const primary = bodies.length === 1 ? 250 : bodies.length < 6 ? 187 : 148
  c.translate(540, y - (labels ? 25 : 0))
  if (labels) c.scale(0.86, 0.86)
  mist(c, 0, -64, 600, main.colors[6], 0.16)
  for (let n = 0; n < 4; n++) linework(c, 0, 0, 376 + n * 63, -0.39, 0.71)
  c.rotate(-0.39)
  for (let i = 0; i < 120; i++) {
    const a = (i * tau) / 120
    c.beginPath()
    c.strokeStyle = '#fee2b066'
    c.lineWidth = i % 10 ? 1 : 2.4
    c.moveTo(451 * Math.cos(a), 321 * Math.sin(a))
    c.lineTo((i % 10 ? 456 : 466) * Math.cos(a), (i % 10 ? 324 : 331) * Math.sin(a))
    c.stroke()
  }
  c.rotate(0.39)
  drawBody(c, main, 0, Math.sin(t) * 10, primary, bodies.length < 2)
  const satellites = bodies.slice(1)
  satellites.forEach((body, i) => {
    const a = -(i / satellites.length) * tau - 0.67 + Math.sin(t + i * 0.54) * 0.046
    const k = body.rings ? 1.81 : 1.06
    const r = (Math.min(97, 1840 / (satellites.length * 2)) * (0.76 + body.moon * 0.24)) / k
    const x = 395 * Math.cos(a),
      y = 330 * Math.sin(a)
    const u = x * 0.952 + y * 0.302,
      v = -x * 0.302 + y * 0.952
    drawBody(c, body, u, v, r, false, 182)
    label(c, stamp(i + 2), u, v + r + 26, 18, paper, mono, 'center', 68)
  })
  c.restore()
}
function monogram(c, x, y, size, angle) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(size / 78, size / 78)
  c.strokeStyle = hot
  for (const r of [76, 69, 47]) {
    c.beginPath()
    c.arc(0, 0, r, 0, tau)
    c.lineWidth = r === 69 ? 1.8 : 3
    c.stroke()
  }
  const stamp = 'ORBITAWAY • EARTH • ORBITAWAY • '
  for (let i = 0; i < stamp.length; i++) {
    c.rotate(tau / stamp.length)
    label(c, stamp[i], 0, -53, 13, hot, mono, 'center')
  }
  c.beginPath()
  c.lineWidth = 3
  c.arc(0, 0, 24, 0, tau)
  c.stroke()
  linework(c, 0, 0, 39, -0.32, 0.2, hot)
  sparkle(c, 26, -24, 10, hot)
  c.restore()
}
function title(c, plan, t, headline) {
  label(c, headline, 66, 236, plan.locale === 'zh' ? 88 : 78, paper, heavy, 'left', 950, 900)
  const note = plan.year
    ? t('年度宇宙档案', 'YEAR IN ORBIT')
    : t('向地球请个假。', 'Take a break from Earth.')
  label(c, note, 68, 293, 29, gold, sans, 'left', 939, 600)
}
function mapCard(c, plan, bodies, t, clock, code, headline) {
  const a = clock * tau
  sky(c, a)
  globe(c, bodies, a, plan.names && bodies.length > 1)
  header(
    c,
    plan.year
      ? 'YEAR IN ORBIT   /   ' + plan.year
      : 'PRIVATE ATLAS   /   ' + stamp(plan.items.length),
    gold,
  )
  title(c, plan, t, headline)
  const count = plan.items.length,
    first = plan.items[0]
  const tags = plan.names && count > 1 ? plan.items.map((x) => x.name).join('  ·  ') : ''
  const summary = plan.year
    ? t(
        plan.visits + ' 张票　/　' + count + ' 颗星球　/　' + plan.changes + ' 次变化',
        plan.visits + ' passes   /   ' + count + ' planets   /   ' + plan.changes + ' changes',
      )
    : count > 1
      ? t(count + ' 颗星球，' + count + ' 次出发。', count + ' planets. ' + count + ' departures.')
      : plan.words
        ? first.law
        : t('每一次出发，都是一颗星球的诞生。', 'Every departure is the birth of a planet.')
  rect(c, 0, 1112, 1080, 238, paper)
  rect(c, 0, 1112, 1080, 5, gold)
  const max = code ? 723 : 800
  if (tags) {
    phrase(c, tags, 64, 1051, 26, 949, paper, mono, 700, 2)
  }
  phrase(c, summary, 64, 1204, 43, max, navy, heavy, 900, 2)
  label(
    c,
    code
      ? t('扫描星图  /  OPEN THE MAP', 'SCAN TO OPEN THE MAP')
      : t('请假宇宙   /   ORBITAWAY', 'ORBITAWAY   /   SPACE TRAVEL'),
    65,
    1301,
    22,
    hot,
    mono,
  )
  if (code) {
    c.imageSmoothingEnabled = false
    c.drawImage(code, 821, 1126, 208, 208)
    c.imageSmoothingEnabled = true
  } else monogram(c, 919, 1233, 81, -0.2 + 0.09 * Math.sin(a))
}
export async function prepare(plan, link) {
  const zh = plan.locale === 'zh',
    t = (a, b) => (zh ? a : b)
  const bodies = plan.items.map((x) => imprint(x)),
    first = plan.items[0]
  const headline = plan.year
    ? t(plan.year + '，我的宇宙', plan.year + ' in orbit')
    : plan.items.length === 1 && plan.names
      ? first.name
      : t('我的宇宙', 'My universe')
  const words = [
    headline,
    '出发我的宇宙每一次都是一颗星球的诞生向地球请个假请假宇宙星际登机牌地球年度档案航线张票次变化次同行当地规定纪念品扫码打开星图扫描星图返航纪念品下一站旅行星际漫游收藏的风景飞抵地球把这一刻带回这是你的航线旅行特写入境须知来自下一站收藏的风景我从带回了光愿你有空再来旅途寄存所选的场景月在路上留一盏灯有空再来造星星球收到一封来自远方的信',
    ...plan.items.flatMap((x) => [x.name, x.law, x.gift]),
  ].join(' ')
  await Promise.all(
    [heavy, sans, mono].map((f) =>
      document.fonts.load(family(52, f, f === heavy ? 900 : 700), words).catch(() => {}),
    ),
  )
  const code = link ? qr(link) : null
  const pictures = new Map()
  const scene = (i) => {
    if (pictures.has(i)) return pictures.get(i)
    const x = plan.items[i]
    const image = canvas(1120, 680)
    landscape(image, x)
    pictures.set(i, image)
    return image
  }
  function draw(node, mode = 'print', position = 0) {
    const c = node.getContext('2d', { willReadFrequently: node.width < 550 })
    c.save()
    c.setTransform(node.width / 1080, 0, 0, node.height / 1350, 0, 0)
    if (mode === 'film') movie(c, plan, bodies, t, position, scene, code, headline)
    else mapCard(c, plan, bodies, t, position, code, headline)
    c.restore()
  }
  return {
    draw,
    warm: () => {
      for (let i = 0; i < plan.items.length; i++) scene(i)
    },
  }
}
// Native 4:5 motion design. No screen capture and no access to private notes.
function streaks(c, time, amount) {
  if (amount <= 0) return
  const r = random(701)
  c.save()
  c.translate(520, 610)
  for (let i = 0; i < 122; i++) {
    const a = r() * tau,
      d = ((r() + time * 0.54) % 1) ** 2
    const u = Math.cos(a),
      v = Math.sin(a),
      l = 76 + d * 860
    c.strokeStyle = rgba([255, 230, 194], (0.1 + r() * 0.71) * amount * d)
    c.beginPath()
    c.lineWidth = 0.95 + r() * 2
    c.moveTo(u * l, v * l)
    c.lineTo(u * (l + d * 164), v * (l + d * 164))
    c.stroke()
  }
  c.restore()
}
function offset(c, alpha, y, fn) {
  if (alpha <= 0) return
  c.save()
  c.globalAlpha *= Math.min(1, alpha)
  c.translate(0, y)
  fn()
  c.restore()
}
function ticket(c, plan, first, t, progress) {
  const h = 205,
    x = 58,
    w = 964,
    y = 1060
  c.save()
  c.translate(x, y)
  c.beginPath()
  c.roundRect(0, 0, w, h, 21)
  c.fillStyle = paper
  c.fill()
  label(c, t('星际登机牌', 'BOARDING PASS'), 42, 59, 26, hot, mono)
  label(
    c,
    plan.words ? first.flight + '   /   ' + first.seat : 'ORBITAWAY',
    w - 38,
    59,
    24,
    navy,
    mono,
    'right',
  )
  label(c, t('地球', 'EARTH'), 40, 156, 62, navy, heavy, 'left', 280, 900)
  label(c, plan.names ? first.name : first.code, w - 44, 155, 64, navy, heavy, 'right', 458, 900)
  const a = 241,
    b = 432
  c.strokeStyle = hot
  c.lineWidth = 2.7
  c.setLineDash([9, 7])
  line(c, a, 132, b - a, hot)
  c.setLineDash([])
  c.translate(a + (b - a) * progress, 132)
  c.fillStyle = hot
  c.beginPath()
  c.moveTo(-19, -15)
  c.lineTo(22, 0)
  c.lineTo(-19, 15)
  c.lineTo(-10, 0)
  c.closePath()
  c.fill()
  c.restore()
}
function flyIn(c, plan, bodies, t, time, headline) {
  const step = ease(time / 4),
    leap = ease((time - 3.12) / 1.1)
  sky(c, time * 0.38)
  const r = (bodies[0].rings ? 213 : 253) * (1 + 0.18 * step + leap * 2.7)
  c.save()
  c.translate(540, 680 + 26 * (1 - step))
  for (let i = 0; i < 3; i++) {
    c.save()
    c.rotate(-0.3)
    const scale = 1 + leap * 0.8
    linework(c, 0, 0, scale * (472 + 137 * i), 0, 0.71)
    const a = 2.5 * i + time * 0.24
    sparkle(
      c,
      Math.cos(a) * (472 + 137 * i) * scale,
      Math.sin(a) * 0.71 * (472 + 137 * i) * scale,
      16,
    )
    c.restore()
  }
  drawBody(c, bodies[0], 0, 0, r, true)
  c.restore()
  streaks(c, time, leap)
  const f = ease((time - 0.1) / 0.72) * (1 - ease((time - 3.11) / 0.7))
  offset(c, f, (1 - f) * 34, () => {
    header(c, '01     /     DEPARTURE', gold)
    title(c, plan, t, headline)
  })
  const k = ease((time - 0.52) / 0.68) * (1 - ease((time - 3.06) / 0.65))
  offset(c, k, (1 - k) * 88, () => ticket(c, plan, plan.items[0], t, ease((time - 1.34) / 1.53)))
}
function flyOver(c, plan, t, time, scene) {
  const n = plan.items.length
  const views = Math.min(n, 4),
    clock = Math.min(views - 0.000001, Math.max(0, ((time - 4) / 4.18) * views))
  const i = Math.floor(clock),
    dt = clock - i
  const frame = (j) => Math.round((j * (n - 1)) / Math.max(1, views - 1))
  function paint(j, k) {
    const a = frame(j)
    const scale = 1.16 + 0.15 * k
    const W = 1120 * scale,
      H = 680 * scale
    c.save()
    rect(c, 0, 0, 1080, 1350, navy)
    c.drawImage(scene(a), (1080 - W) * (0.37 + k * 0.24), 225 - k * 40, W, H)
    const fade = c.createLinearGradient(0, 0, 0, 1350)
    for (const [p, color] of [
      [0, '#061027'],
      [0.16, navy],
      [0.33, '#12244100'],
      [0.57, '#12244100'],
      [0.84, navy],
      [1, '#061027'],
    ])
      fade.addColorStop(p, color)
    rect(c, 0, 0, 1080, 1350, fade)
    const x = plan.items[a]
    const name = plan.names ? x.name : t('收藏的风景', 'The view from here')
    label(c, name, 64, 247, 79, paper, heavy, 'left', 943, 900)
    label(c, x.code + '   /   ' + stamp(a + 1), 65, 314, 28, gold, mono)
    c.restore()
  }
  paint(i, dt)
  if (i + 1 < views && dt > 0.79) offset(c, ease((dt - 0.79) / 0.21), 0, () => paint(i + 1, 0))
  header(c, '02     /     ARRIVAL', gold)
  const r = random(97614)
  for (let k = 0; k < 42; k++) {
    const y = 1350 - ((time * 42 * r() + r() * 1350) % 1350)
    sparkle(
      c,
      r() * 1080,
      y,
      3 + r() * 8,
      rgba([255, 238, 196], 0.26 + 0.32 * Math.sin(k + time) ** 2),
    )
  }
  const alpha = ease((time - 4.13) / 0.42)
  offset(c, alpha, (1 - alpha) * 42, () => {
    label(
      c,
      plan.words ? t('入境须知', 'LOCAL RULE') : t('旅行特写', 'FLIGHT NOTES'),
      68,
      1102,
      27,
      gold,
      mono,
    )
    line(c, 68, 1132, 944, gold)
    phrase(
      c,
      plan.words
        ? plan.items[0].law
        : t('在这里，时间只用来慢慢走。', 'Here, the clock takes the scenic route.'),
      68,
      1216,
      53,
      930,
      paper,
      heavy,
      900,
      2,
    )
  })
}
function movie(c, plan, bodies, t, position, scene, code, headline) {
  const time = position * 12
  if (time < 4) flyIn(c, plan, bodies, t, time, headline)
  else if (time < 8.27) flyOver(c, plan, t, time, scene)
  else {
    const step = ease((time - 8.27) / 3.2)
    c.save()
    c.translate(540, 655)
    c.scale(0.92 + 0.08 * step, 0.92 + 0.08 * step)
    c.translate(-540, -655)
    sky(c, time * 0.55)
    globe(c, bodies, time * 0.86)
    c.restore()
    const f = ease((time - 8.26) / 0.62)
    offset(c, f, (1 - f) * 32, () => {
      header(c, '03     /     HOMEBOUND', gold)
      label(c, headline, 64, 238, 85, paper, heavy, 'left', 951, 900)
      label(
        c,
        plan.year
          ? t(
              plan.visits +
                ' 张票　/　' +
                bodies.length +
                ' 颗星球　/　' +
                plan.changes +
                ' 次变化',
              plan.visits +
                ' passes  /  ' +
                bodies.length +
                ' planets  /  ' +
                plan.changes +
                ' changes',
            )
          : t('向地球请个假。', 'Take a break from Earth.'),
        67,
        304,
        30,
        gold,
      )
    })
    const settle = ease((time - 8.45) / 0.72)
    offset(c, settle, (1 - settle) * 86, () => {
      rect(c, 0, 1091, 1080, 259, paper)
      rect(c, 0, 1090, 1080, 6, gold)
      label(
        c,
        plan.words ? t('返航纪念品', 'SOUVENIR') : t('请假宇宙', 'ORBITAWAY'),
        64,
        1166,
        28,
        hot,
        mono,
      )
      phrase(
        c,
        plan.words ? plan.items[0].gift : t('把这一刻，带回地球。', 'Take this moment home.'),
        64,
        1245,
        54,
        734,
        navy,
        heavy,
        900,
        2,
      )
      if (code) c.drawImage(code, 800, 1108, 226, 226)
      else monogram(c, 906, 1222, 86, -0.36 + 0.19 * step)
    })
  }
  for (const seam of [4, 8.27]) {
    const alpha = 1 - Math.abs(time - seam) / 0.24
    if (alpha > 0) rect(c, 0, 0, 1080, 1350, rgba([255, 234, 205], ease(alpha)))
  }
  const shade = Math.max(1 - ease(time / 0.18), ease((time - 11.55) / 0.45))
  if (shade > 0) rect(c, 0, 0, 1080, 1350, rgba([6, 13, 29], shade))
}
