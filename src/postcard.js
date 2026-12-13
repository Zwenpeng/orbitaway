import { printScene } from './voyage/scene.js'
import { art, site } from './assets.js'
import { invitation } from './flight.js'
import qrcode from './qrcode.mjs'

const ink = '#142746'
const paper = '#fff8e8'
const red = '#cc4128'
const bold = 'Heavy,"Noto Sans SC Variable",sans-serif'
const mono = 'Mono,"Noto Sans SC Variable",monospace'
const sans = 'DM,"Noto Sans SC Variable",sans-serif'
// Keep personal text out of requests for character-specific web font subsets.
const handwriting = 'DM,"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif'
const segmenter =
  typeof Intl.Segmenter === 'function' && new Intl.Segmenter('en', { granularity: 'grapheme' })
const graphemes = (s) =>
  segmenter ? Array.from(segmenter.segment(s), (g) => g.segment) : Array.from(s)

function field(value, limit) {
  let text = ''
  for (const ch of graphemes(String(value ?? '').replace(/\r\n?/g, '\n'))) {
    if (text.length + ch.length > limit) break
    text += ch
  }
  return text.trim()
}

function wrap(c, value, width) {
  const lines = []
  for (const paragraph of value.split('\n')) {
    let line = ''
    // Keep words together, except for runs longer than the writing area.
    const tokens = paragraph.split(/([\p{Script=Latin}\d'’_-]+|\s+)/u)
    for (const token of tokens) {
      if (!token) continue
      const word = /^[\p{Script=Latin}\d'’_-]+$/u.test(token)
      const parts = word && c.measureText(token).width <= width ? [token] : graphemes(token)
      for (const part of parts) {
        if (
          line &&
          !/^[，。、！？”）,.!?]$/.test(part) &&
          c.measureText(line + part).width > width
        ) {
          lines.push(line.trimEnd())
          line = ''
        }
        if (line || part.trim()) line += part
      }
    }
    lines.push(line.trimEnd())
  }
  return lines
}

function messageLayout(c, value) {
  for (const text of [value, value.replace(/\s+/g, ' ')]) {
    for (let size = 37; size >= 25; size -= 2) {
      c.font = '600 ' + size + 'px ' + handwriting
      const lines = wrap(c, text, 489)
      if (lines.length <= (size > 32 ? 4 : 5)) {
        // Reflow a short last line in CJK messages instead of stranding a closing character.
        if (
          lines.length > 1 &&
          !text.includes('\n') &&
          /\p{Script=Han}/u.test(text) &&
          lines.at(-1).length < 5
        ) {
          const balanced = wrap(
            c,
            text,
            Math.max(240, Math.ceil(c.measureText(text).width / lines.length) + size * 0.8),
          )
          if (balanced.length === lines.length) return { lines: balanced, size }
        }
        return { lines, size }
      }
    }
  }
  // A final bound for unusual fallback fonts and scripts with very wide glyphs.
  const chars = graphemes(value.replace(/\s+/g, ' '))
  const lines = []
  for (let i = 0; i < chars.length; i += 14) lines.push(chars.slice(i, i + 14).join(''))
  return { lines, size: 25 }
}

async function image(url) {
  const img = new Image()
  img.src = url
  await img.decode()
  return img
}

let artwork
const pending = new WeakMap()

function envelope(c) {
  c.fillStyle = paper
  c.fillRect(0, 0, 1200, 900)
  c.lineWidth = 27
  for (let x = -920, i = 0; x < 1220; x += 60, i++) {
    c.strokeStyle = i % 2 ? red : ink
    c.beginPath()
    c.moveTo(x, 900)
    c.lineTo(x + 900, 0)
    c.stroke()
  }
  c.fillStyle = paper
  c.fillRect(19, 19, 1162, 862)
  c.strokeStyle = '#bcae91'
  c.lineWidth = 1
  c.strokeRect(29.5, 29.5, 1141, 841)
}

function postage(c, d, write) {
  // Perforated stamp with a ringed planet and the destination code.
  c.save()
  c.translate(1081, 123)
  c.rotate(0.06)
  c.fillStyle = d.color
  c.fillRect(-56, -70, 112, 140)
  for (let n = -63; n <= 63; n += 14) {
    for (const sign of [-1, 1]) {
      c.fillStyle = paper
      c.beginPath()
      c.arc(56 * sign, n, 4, 0, Math.PI * 2)
      if (Math.abs(n) < 56) {
        c.moveTo(n, 70 * sign)
        c.arc(n, 70 * sign, 4, 0, Math.PI * 2)
      }
      c.fill()
    }
  }
  c.strokeStyle = paper
  c.lineWidth = 2
  c.strokeRect(-46, -60, 92, 120)
  c.fillStyle = paper
  c.beginPath()
  c.arc(0, -11, 24, 0, Math.PI * 2)
  c.fill()
  c.strokeStyle = d.color
  c.lineWidth = 6
  c.beginPath()
  c.ellipse(0, -11, 38, 8, -0.39, 0, Math.PI * 2)
  c.stroke()
  c.strokeStyle = paper
  c.lineWidth = 2
  c.stroke()
  write(d.code, 0, 46, 25, mono, paper, 'center')
  c.restore()

  // Ink cancellation crossing the stamp.
  c.save()
  c.translate(946, 119)
  c.rotate(-0.16)
  c.globalAlpha = 0.85
  c.strokeStyle = ink
  c.lineWidth = 2.5
  for (const r of [58, 52]) {
    c.beginPath()
    c.arc(0, 0, r, 0, Math.PI * 2)
    c.stroke()
  }
  for (const y of [-17, -2, 13, 28]) {
    c.beginPath()
    c.moveTo(59, y)
    c.bezierCurveTo(82, y - 15, 87, y + 12, 114, y - 3)
    c.stroke()
  }
  write('EAR', 0, -18, 20, mono, ink, 'center')
  write(d.flight, 0, 9, 26, mono, ink, 'center')
  write('AIR MAIL', 0, 32, 15, mono, ink, 'center')
  c.restore()
}

function drawCode(c, d) {
  const qr = qrcode(0, 'M')
  qr.addData(!d.world && d.seat.endsWith('A') ? site + invitation(d) : site)
  qr.make()
  const count = qr.getModuleCount()
  const scale = Math.floor(206 / (count + 8))
  const side = (count + 8) * scale
  const x0 = 1140 - side
  const y0 = 745 - Math.floor(side / 2)
  c.fillStyle = '#fff'
  c.fillRect(x0, y0, side, side)
  c.fillStyle = ink
  for (let y = 0; y < count; y++) {
    for (let x = 0; x < count; x++) {
      if (qr.isDark(y, x)) c.fillRect(x0 + (x + 4) * scale, y0 + (y + 4) * scale, scale, scale)
    }
  }
}

export async function drawPostcard(canvas, d, lang, { to = '', from = '', message = '' } = {}) {
  const t = (zh, en) => (lang === 'zh' ? zh : en)
  const first = !d.world && d.seat.endsWith('A')
  const action = first
    ? t('扫码坐我旁边', 'Scan to sit beside me')
    : d.world
      ? t('体验请假宇宙', 'Try OrbitAway')
      : t('向地球请个假', 'Take a break from Earth')
  const heading = t('星际明信片', 'SPACE POST')
  const labels = d.name + d.tag + action + heading + '寄给来自'
  // Edits can arrive before the atlas or a font finishes loading.
  const request = {}
  pending.set(canvas, request)
  artwork ??= Promise.all([image(art.atlas), image(art.logo)]).catch((err) => {
    artwork = null
    throw err
  })
  const [[atlas, logo]] = await Promise.all([
    artwork,
    document.fonts.load('900 60px ' + bold, d.name + 'OrbitAway'),
    document.fonts.load('700 24px ' + mono, 'AIR MAIL 0123456789'),
    document.fonts.load('600 32px ' + sans, labels + 'DM'),
  ])
  if (pending.get(canvas) !== request) return

  canvas.width = 1200
  canvas.height = 900
  const c = canvas.getContext('2d')
  const write = (
    s,
    x,
    y,
    size,
    font = sans,
    color = ink,
    align = 'left',
    max = 500,
    weight = 700,
  ) => {
    c.fillStyle = color
    c.font = weight + ' ' + size + 'px ' + font
    c.textAlign = align
    c.fillText(s, x, y, max)
  }

  envelope(c)
  const w = atlas.naturalWidth / 3
  const h = atlas.naturalHeight / 3
  const crop = ((h - 8) * 548) / 480
  if (d.world) c.drawImage(printScene(d), 240, 0, 776, 680, 48, 48, 548, 480)
  else
    c.drawImage(
      atlas,
      (d.i % 3) * w + (w - crop) / 2,
      Math.floor(d.i / 3) * h + 4,
      crop,
      h - 8,
      48,
      48,
      548,
      480,
    )
  c.fillStyle = d.color
  c.fillRect(48, 528, 548, 324)
  c.fillStyle = paper
  c.fillRect(94, 593, 90, 2)
  c.fillRect(460, 593, 90, 2)
  write('G R E E T I N G S   F R O M', 322, 601, 18, mono, paper, 'center', 240)
  write(d.name, 322, 698, lang === 'zh' ? 74 : 65, bold, paper, 'center', 492, 900)
  c.font = '600 26px ' + sans
  const tag = wrap(c, d.tag, 485)
  tag.forEach((s, i) =>
    write(s, 322, 783 + (i - (tag.length - 1) / 2) * 38, 26, sans, paper, 'center', 490, 600),
  )

  c.drawImage(logo, 635, 74, 64, 48)
  c.save()
  c.transform(1, 0, -0.11, 1, 0, 0)
  write('OrbitAway', 719, 112, 33, bold, ink, 'left', 167, 900)
  c.restore()
  write(heading + '  /  OA', 644, 159, 21, mono, red)
  postage(c, d, write)

  for (const [label, value, y] of [
    [t('寄给', 'TO'), to, 245],
    [t('来自', 'FROM'), from, 590],
  ]) {
    write(label, 643, y, 22, mono, d.color)
    write(field(value, 16).replace(/\s+/g, ' '), 718, y, 34, handwriting, ink, 'left', 419)
    c.fillStyle = '#b9ae98'
    c.fillRect(642, y + 14, 496, 2)
  }
  const { lines, size } = messageLayout(c, field(message, 70))
  const rows = Math.max(4, lines.length)
  const dy = 252 / rows
  const start = 264 + dy
  for (let j = 0; j < rows; j++) {
    const y = Math.round(start + j * dy)
    c.fillStyle = '#d3c8b1'
    c.fillRect(642, y + 13, 496, 1)
    if (lines[j]) write(lines[j], 643, y, size, handwriting, ink, 'left', 489, 600)
  }

  c.fillStyle = d.color
  c.fillRect(643, 665, 18, 6)
  c.fillRect(643, 677, 32, 6)
  c.fillRect(643, 689, 46, 6)
  write(d.code + '  /  ' + d.seat, 708, 694, 30, mono, d.color)
  write(action, 642, 762, 30, sans, ink, 'left', 279, 800)
  write('ORBITAWAY • ' + d.id, 643, 811, 20, mono)
  drawCode(c, d)
}
