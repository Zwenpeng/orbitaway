import { printScene } from './voyage/scene.js'
import { art, site } from './assets.js'
import qrcode from './qrcode.mjs'
import { invitation } from './flight.js'

const ink = '#142746',
  cream = '#faf5e8',
  red = '#d84324'
const family = 'DM,"Noto Sans SC Variable",sans-serif'
const bold = 'Heavy,"Noto Sans SC Variable",sans-serif'
const mono = 'Mono,"Noto Sans SC Variable",monospace'

async function image(path) {
  const img = new Image()
  img.src = path
  await img.decode()
  return img
}

function lines(c, str, width, zh) {
  const tokens = zh ? [...str] : str.split(' ')
  const result = []
  let line = ''
  for (const token of tokens) {
    const next = line + (!line || zh ? '' : ' ') + token
    if (line && c.measureText(next).width > width && !/^[。，？！、”]/.test(token)) {
      result.push(line)
      line = token
    } else line = next
  }
  result.push(line)
  return result
}

export async function exportPass(d, lang) {
  const zh = lang === 'zh'
  const t = (z, e) => (zh ? z : e)
  const words = [
    d.name,
    ...d.stops,
    d.law,
    d.gift,
    '地球星际旅行登机牌当地规定一日旅行攻略返程纪念品航班登机口座位星际时请假宇宙扫码领取邻座登机牌向地球请个假',
  ].join('')
  const [atlas, logo] = await Promise.all([
    image(art.atlas),
    image(art.logo),
    document.fonts.load('900 50px ' + bold, words),
    document.fonts.load('700 32px ' + family, words),
    document.fonts.load('700 26px ' + mono, words),
  ])
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1840
  const c = canvas.getContext('2d')
  const rect = (x, y, w, h, color) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  const text = (
    str,
    x,
    y,
    sz,
    face = family,
    color = ink,
    align = 'left',
    max = 1000,
    weight = 700,
  ) => {
    c.fillStyle = color
    c.font = weight + ' ' + sz + 'px ' + face
    c.textAlign = align
    c.fillText(str, x, y, max)
  }
  rect(0, 0, 1080, 1840, cream)
  c.drawImage(logo, 40, 25, 96, 68)
  c.save()
  c.transform(1, 0, -0.12, 1, 0, 0)
  text('OrbitAway', 147, 77, 52, bold, ink, 'left', 440, 900)
  c.restore()
  text(
    t('星际旅行  /  BOARDING PASS', 'INTERSTELLAR BOARDING PASS'),
    1030,
    70,
    25,
    mono,
    ink,
    'right',
  )
  const sx = atlas.width / 3,
    sy = atlas.height / 3
  if (d.world) c.drawImage(printScene(d), 44, 112, 992, 560)
  else
    c.drawImage(
      atlas,
      (d.i % 3) * sx + 5,
      Math.floor(d.i / 3) * sy + 29,
      sx - 10,
      sy - 58,
      44,
      112,
      992,
      560,
    )
  // Printed postmark crossing the bottom edge of the illustration.
  c.save()
  c.translate(911, 603)
  c.rotate(-0.24)
  c.fillStyle = cream
  c.strokeStyle = d.color
  c.lineWidth = 5
  c.beginPath()
  c.arc(0, 0, 102, 0, Math.PI * 2)
  c.fill()
  c.stroke()
  c.beginPath()
  c.arc(0, 0, 91, 0, Math.PI * 2)
  c.lineWidth = 2
  c.stroke()
  text('★  OA  ★', 0, -43, 24, family, d.color, 'center')
  text(d.code, 0, 17, 61, bold, d.color, 'center', 160, 900)
  text('CLEARED', 0, 56, 23, mono, d.color, 'center')
  c.restore()
  text('EAR', 53, 794, 104, bold, ink, 'left', 400, 900)
  text(d.code, 1025, 794, 104, bold, d.color, 'right', 400, 900)
  text(t('地球', 'Earth'), 57, 850, 38, family)
  text(d.name, 1024, 850, 38, family, d.color, 'right', 530)
  c.save()
  c.translate(540, 757)
  c.fillStyle = d.color
  c.fill(
    new Path2D(
      'M-38 -20L-27 -20L-15 -6H0L-16 -40H-5L19 -6H40Q59 0 40 6H19L-5 40H-16L0 6H-15L-27 20H-38L-31 0Z',
    ),
  )
  c.restore()
  for (let x = 325; x < 750; x += 18) if (x < 470 || x > 600) rect(x, 755, 9, 3, d.color)
  rect(54, 881, 972, 2, '#bdb29e')
  const data = [
    [t('航班', 'FLIGHT'), d.flight],
    [t('登机口', 'GATE'), d.gate],
    [t('座位', 'SEAT'), d.seat],
    [t('星际时', 'LOCAL TIME'), d.boarding],
  ]
  data.forEach(([label, val], i) => {
    const x = [55, 330, 585, 846][i]
    text(label, x, 932, 24, mono, '#50565f')
    text(val, x, 993, 50, mono)
  })
  for (let x = 0; x < 1080; x += 23) rect(x, 1031, 12, 2, '#bdb29e')
  text(t('一日旅行攻略', 'YOUR DAY AWAY'), 55, 1108, 42, bold, ink, 'left', 600, 900)
  text('FIELD GUIDE   /   ' + d.code, 1025, 1105, 24, mono, d.color, 'right')
  d.stops.forEach((stop, i) => {
    const y = 1181 + i * 108
    text(['09:00', '14:00', '19:30'][i], 55, y, 31, mono, d.color)
    let size = zh ? 31 : 30
    let part
    do {
      c.font = '600 ' + size + 'px ' + family
      part = lines(c, stop, 797, zh)
      if (part.length <= 2) break
      size--
    } while (size > 15)
    part.forEach((s, j) => text(s, 210, y + j * 43, size, family, ink, 'left', 813, 600))
  })
  rect(45, 1472, 990, 125, '#efe6d2')
  text(t('当地规定', 'LOCAL LAW'), 67, 1522, 24, mono, d.color)
  text(d.law, 252, 1522, 28, family, ink, 'left', 751)
  text(t('返程纪念品', 'SOUVENIR'), 67, 1571, 24, mono, d.color)
  text(d.gift, 252, 1571, 28, family, ink, 'left', 751)
  const host = site
  const first = !d.world && d.seat.endsWith('A')
  const qr = qrcode(0, 'M')
  qr.addData(first ? host + invitation(d) : host)
  qr.make()
  const count = qr.getModuleCount()
  const scale = Math.floor(207 / (count + 8))
  const dim = scale * (count + 8)
  const x0 = 1032 - dim,
    y0 = 1614 + Math.floor((208 - dim) / 2)
  rect(x0, y0, dim, dim, '#fff')
  for (let y = 0; y < count; y++)
    for (let x = 0; x < count; x++) {
      if (qr.isDark(y, x)) rect(x0 + (x + 4) * scale, y0 + (y + 4) * scale, scale, scale, ink)
    }
  text(
    first
      ? t('扫码领取邻座登机牌', 'Scan for the seat beside me')
      : d.world
        ? t('体验请假宇宙', 'Try OrbitAway')
        : t('向地球请个假', 'Take a break from Earth'),
    55,
    1682,
    37,
    family,
  )
  text('ORBITAWAY  /  ' + d.id, 55, 1740, 23, mono, d.color)
  text('zwenpeng.github.io/orbitaway', 55, 1786, 23, mono)
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(Error('PNG encoding failed'))), 'image/png'),
  )
}
