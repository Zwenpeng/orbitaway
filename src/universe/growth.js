import { random, props } from '../voyage/world.js'
import { mist, sparkle } from './art.js'

// The original landscape remains intact. Each botanical or sky layer has its
// own stream of randomness so adding a ferry cannot move a field of flowers.
export function embellish(c, x, effects) {
  if (!effects.length) return
  c.save()
  c.scale(c.canvas.width / 1120, c.canvas.height / 680)
  const has = (k) => effects.includes(k)
  const paper = '#fff5cc',
    red = '#ee6238',
    ink = '#142344',
    gold = '#ffce68'
  function shape(d, color) {
    c.fillStyle = color
    c.fill(new Path2D(d))
  }
  function box(x, y, w, h, color) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  if (has('aurora')) {
    c.save()
    c.globalCompositeOperation = 'screen'
    for (let i = 0; i < 1140; i += 2) {
      const y = 139 + 56 * Math.sin(i * 0.0055) + 11 * Math.sin(i * 0.018)
      const gradient = c.createLinearGradient(i, y - 192, i, y + 72)
      gradient.addColorStop(0, '#ab7bff00')
      gradient.addColorStop(0.54, '#61bde645')
      gradient.addColorStop(0.71, '#57ffc794')
      gradient.addColorStop(0.8, '#56ffe437')
      gradient.addColorStop(1, '#ff85e600')
      c.globalAlpha = 0.61 + 0.16 * Math.sin(i * 0.65) + 0.16 * Math.sin(i * 0.15)
      box(i, y - 192, 2, 264, gradient)
    }
    c.restore()
  }
  if (has('comet')) {
    const r = random(x.seed ^ 88319)
    for (let i = 0; i < 17; i++) {
      const a = 88 + r() * 980,
        b = 41 + r() * 239,
        l = 37 + r() * 185

      c.save()
      c.translate(a, b)
      c.rotate(-0.48)
      const trail = c.createLinearGradient(0, 0, l, 0)
      trail.addColorStop(0, paper)
      trail.addColorStop(1, '#ffdab000')
      shape(`M0 -2 L${l} 0 0 2Z`, trail)
      sparkle(c, 0, 0, i === 0 ? 15 : 5, paper)
      mist(c, 0, 0, 16, [255, 180, 80], 0.83)
      c.restore()
    }
  }
  if (has('beacon') && x.world.scene.landmark !== props[0]) {
    c.save()
    c.translate(838, 428)
    shape('M-40 14L-19 -7H22L47 15Z', ink)
    shape('M-17 0L-12 -96H12L17 0Z', paper)
    shape('M-15 -31L14 -48 15 -28 -16 -11ZM-13 -65L12 -80V-60L-14 -45Z', red)
    box(-19, -102, 38, 8, ink)
    box(-12, -122, 24, 20, gold)
    shape('M-18 -122L0 -142 18 -122Z', red)
    const g = c.createLinearGradient(0, 0, -380, 0)
    g.addColorStop(0, '#ffffcbc9')
    g.addColorStop(1, '#ffefa900')
    shape('M0 -115L-390 -211V-61Z', g)
    mist(c, 0, -112, 50, [255, 234, 134])
    c.restore()
  }
  if (has('ferry')) {
    c.save()
    c.translate(432, 567)
    c.rotate(0.035)
    shape('M-110 -12H92L61 14H-74Z', ink)
    shape('M-88 -2H77L67 4H-82Z', red)
    box(-51, -47, 106, 35, paper)
    box(-61, -49, 122, 6, red)
    box(-32, -72, 15, 23, ink)
    for (let i = 0; i < 7; i++) box(-44 + i * 14, -36, 10, 12, ink)
    for (let i = 0; i < 6; i++) {
      mist(c, -36 - i * 11, -76 - i * 5, 12 + i * 2, [255, 248, 214], 0.82)
      box(-190 + i * 31, 6 + i * 4, 75, 2, paper)
    }
    c.restore()
  }
  if (has('garden')) {
    const r = random(x.seed ^ 56)
    for (let i = 0; i < 300; i++) {
      const a = r() * 1120,
        b = 615 + Math.sin(a * 0.011) * 22 + r() * 106,
        k = 4 + r() * 11
      c.save()
      c.translate(a, b)
      c.rotate(r() * 0.6 - 0.3)
      box(-1, 0, 2, k * 4, '#619986')
      const shade = [paper, '#ffa5a7', '#f66d35', gold, '#e4abff'][i % 5]
      for (let j = 0; j < 5; j++) {
        c.rotate(Math.PI * 0.4)
        c.fillStyle = shade
        c.beginPath()
        c.ellipse(0, k * 0.69, k * 0.48, k * 0.73, 0, 0, Math.PI * 2)
        c.fill()
      }
      c.fillStyle = i % 2 ? ink : gold
      c.beginPath()
      c.arc(0, 0, k * 0.42, 0, Math.PI * 2)
      c.fill()
      c.restore()
    }
  }
  if (has('festival')) {
    const r = random(x.seed ^ 675)
    for (let i = 0; i < 18; i++) {
      c.save()
      c.translate(32 + r() * 1050, 74 + 315 * r())
      const k = 0.29 + r() * 0.58
      c.scale(k, k)
      mist(c, 0, 0, 101, [255, 171, 62], 0.92)
      shape('M-15 12L-19 -14Q0 -32 19 -14L15 12 9 19H-9Z', red)
      box(-7, -15, 14, 29, gold)
      box(-8, 15, 16, 4, paper)
      mist(c, 0, 16, 16, [255, 249, 184])
      c.restore()
    }
  }
  c.restore()
}
