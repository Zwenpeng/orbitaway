import { landscape } from '../voyage/scene.js'
import { details } from '../voyage/world.js'
import { makePlanet } from './planet.js'
const cream = '#fff3ce',
  ink = '#152644'
function astronaut(c, x, y, s, flip) {
  c.save()
  c.translate(x, y)
  c.scale(flip ? -s : s, s)
  c.rotate(0.09)
  const suit = flip ? '#56bbbe' : '#ff7841'
  const oval = (x, y, w, h, color, border = 0) => {
    c.beginPath()
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    c.fillStyle = color
    c.fill()
    if (border) {
      c.lineWidth = border
      c.strokeStyle = ink
      c.stroke()
    }
  }
  const path = (d, color, width = 0) => {
    const p = new Path2D(d)
    c.fillStyle = color
    c.fill(p)
    if (width) {
      c.lineWidth = width
      c.strokeStyle = ink
      c.stroke(p)
    }
  }
  c.lineJoin = 'round'
  path('M-82 8 Q-123 20 -112 125 H65 Q85 26 48 14Z', suit, 5)
  oval(0, 109, 92, 78, cream, 5)
  path('M51 85Q80 111 111 60 Q132 40 147 59 Q154 91 83 123Z', cream, 5)
  oval(133, 53, 20, 23, suit, 4)
  oval(0, 60, 74, 20, suit, 5)
  oval(0, -9, 96, 86, cream, 5)
  oval(0, -9, 83, 73, ink)
  oval(10, -3, 74, 61, '#273d65')
  oval(-91, -6, 12, 24, suit, 5)
  const fur = flip ? '#bcc8da' : '#ffb860'
  path(
    'M-45 -7L-48 -46 Q-48 -58 -17 -31 Q6 -37 33 -32 Q60 -59 62 -47 L68 -3 Q81 49 12 51 Q-53 47 -45 -7Z',
    fur,
    4,
  )
  path('M-43 -38 L-27 -28 L-40 -21 M57 -39 L57 -23 L45 -29', '#d97969')
  path('M-36 22 Q-5 8 13 9 Q40 7 65 23 Q22 68 -36 22', cream)
  for (const i of [-14, 42]) {
    oval(i, 0, 4, 7, ink)
    oval(i, 13, 9, 4, '#e08069')
  }
  path('M9 10L19 10L14 15Z', ink, 2)
  c.strokeStyle = ink
  c.lineWidth = 3
  c.stroke(
    new Path2D('M2 17Q9 25 14 16Q18 25 26 17M-28 15L-50 12M-27 20L-51 23M52 15L73 11M53 20L74 23'),
  )
  c.strokeStyle = '#ffffffaa'
  c.lineWidth = 7
  c.lineCap = 'round'
  c.stroke(new Path2D('M-59 -40Q-42 -68 -10 -67'))
  oval(5, 99, 16, 16, suit, 4)
  path('M5 88L8 96L16 99L8 102L5 110L2 102L-6 99L2 96Z', cream)
  c.restore()
}
export function portrait(canvas, trip, square = false) {
  const c = canvas.getContext('2d'),
    W = canvas.width,
    H = canvas.height
  c.save()
  c.scale(W / 1120, H / (square ? 1120 : 680))
  const bg = document.createElement('canvas')
  bg.width = 1120
  bg.height = 680
  landscape(bg, trip, true)
  const y = square ? 160 : 0
  c.fillStyle = ink
  c.fillRect(0, 0, 1120, 1120)
  c.save()
  c.beginPath()
  c.rect(0, y, 1120, 680)
  c.clip()
  c.drawImage(bg, 0, y)
  astronaut(c, 354, y + 574, 1.26, false)
  astronaut(c, 724, y + 578, 1.22, true)
  c.restore()
  if (square) {
    const d = details(trip),
      en = d.locale === 'en'
    function text(value, x, y, font, color, align = 'left', w = 1000) {
      c.fillStyle = color
      c.font = font
      c.textAlign = align
      c.fillText(value, x, y, w)
    }
    text('OrbitAway', 48, 103, '900 62px Heavy', cream)
    text('PAIR  /  ' + d.flight, 1070, 98, '700 34px Mono', '#ffbc76', 'right')
    c.fillStyle = cream
    c.fillRect(0, 840, 1120, 280)
    text(d.name, 48, 951, '900 74px varSans, "Noto Sans SC Variable", sans-serif', ink, 'left', 719)
    const row = d.seat.slice(0, -1)
    text(row + 'A + ' + row + 'B', 1072, 941, '700 47px Mono', '#bb3c25', 'right', 280)
    text(d.action, 52, 1024, '700 38px DM,"Noto Sans SC Variable",sans-serif', ink)
    text(
      en ? 'Two seats. One little planet.' : '两张登机牌，一颗只属于我们的星球。',
      52,
      1080,
      '700 28px DM,"Noto Sans SC Variable",sans-serif',
      '#9a462b',
    )
    text('OA / ' + d.id, 1068, 1080, '700 25px Mono', ink, 'right')
  }
  c.restore()
}
export function preview(canvas, a, b, locale) {
  const x = makePlanet({
    id: '00000000-0000-4000-8000-000000000000',
    created: 0,
    seed: 938481,
    a,
    b,
    locale,
  })
  portrait(canvas, x)
}
export async function snapshot(x) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1120
  await Promise.all([
    document.fonts.load('900 62px Heavy'),
    document.fonts.load('700 38px Mono'),
    document.fonts.load(
      '900 74px "Noto Sans SC Variable"',
      x.world.name + x.action + '两张登机牌，一颗只属于我们的星球。',
    ),
  ])
  portrait(canvas, x, true)
  return new Promise((done, fail) =>
    canvas.toBlob((b) => (b ? done(b) : fail(Error('photo'))), 'image/png'),
  )
}
