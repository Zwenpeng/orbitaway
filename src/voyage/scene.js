import { embellish } from '../universe/growth.js'
import { random, biomes, palettes, props, skies } from './world.js'
const inks = [
  ['#152644', '#485e9a', '#ff9566', '#ffdf99', '#f35023', '#a12b20', '#342f58'],
  ['#120f43', '#694196', '#e487ac', '#ffd390', '#ffc571', '#d06072', '#302452'],
  ['#0c4360', '#24a1ac', '#a2dfc3', '#fff2b9', '#ff8763', '#db4a46', '#1c4055'],
  ['#351940', '#b34864', '#fa8464', '#ffda89', '#ffb840', '#c0442a', '#49224a'],
]
const cream = '#fff3cd',
  navy = '#142344',
  gold = '#ffce66'
export function landscape(canvas, d, lit = false) {
  const effects = d.effects || []
  if (effects.includes('beacon')) lit = !lit
  const {
      seed,
      world: { scene },
    } = d,
    k = biomes.indexOf(scene.biome),
    p = palettes.indexOf(scene.palette)
  const [night, blue, pink, dawn, hot, shade, rock] = inks[p]
  let r = random(seed ^ 0x984ca)
  const c = canvas.getContext('2d', { willReadFrequently: true }),
    W = 1120,
    H = 680
  c.save()
  c.scale(canvas.width / W, canvas.height / H)
  const grad = (y, b, ...colors) => {
    let g = c.createLinearGradient(0, y, 0, b)
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v))
    return g
  }
  const path = (s, f, l = 0) => {
    let t = new Path2D(s)
    if (l) {
      c.strokeStyle = f
      c.lineWidth = l
      c.stroke(t)
    } else {
      c.fillStyle = f
      c.fill(t)
    }
  }
  const local = (x, y, rot, scale, f) => {
    c.save()
    c.translate(x, y)
    c.rotate(rot)
    c.scale(scale, scale)
    f()
    c.restore()
  }
  const rect = (x, y, w, h, f) => {
    c.fillStyle = f
    c.fillRect(x, y, w, h)
  }
  const oval = (x, y, w, h, f) => {
    c.beginPath()
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    c.fillStyle = f
    c.fill()
  }
  const glow = (x, y, radius, col) => {
    let g = c.createRadialGradient(x, y, 0, x, y, radius)
    g.addColorStop(0, col + 'cd')
    g.addColorStop(1, col + '00')
    oval(x, y, radius, radius, g)
  }
  function star(x, y, s) {
    local(x, y, 0, s, () => path('M0 -1Q.04 0 .77 0Q0 .03 0 1Q-.075 0 -.77 0Q0 -.03 0 -1', cream))
  }
  rect(0, 0, W, H, grad(0, 476, night, blue, pink, dawn))
  glow(286, 307, 330, dawn)
  for (let i = 0; i < 1230; i++) {
    let x = r() * W,
      y = r() * 345
    if (i % 62 === 0) star(x, y, 4 + r() * 12)
    else oval(x, y, r() * 2, 0.35 + r(), cream + (i % 3 ? '99' : 'ee'))
  }
  // Print a striated gas giant through a circular mask between the two ring arcs.
  const orb = 106 + r() * 32,
    ox = 329 + r() * 68,
    oy = 190 + r() * 36
  local(ox, oy, -0.23 - r() * 0.17, orb / 133, () => {
    const rings = (front) => {
      for (let i = 0; i < scene.rings * 2 + 1; i++) {
        c.beginPath()
        c.ellipse(
          0,
          0,
          187 + i * 21,
          22 + i * 3.7,
          0,
          front ? 0 : Math.PI,
          front ? Math.PI : 2 * Math.PI,
        )
        c.lineWidth = i === 1 ? 14 : i === 0 ? 5 : 2
        c.strokeStyle = i === 1 ? gold : cream
        c.stroke()
      }
    }
    if (scene.rings) rings(false)
    glow(0, 0, 209, hot)
    oval(0, 0, 135, 135, cream)
    c.save()
    c.clip()
    rect(-140, -140, 280, 280, grad(-135, 134, dawn, hot, shade, hot))
    for (let i = 0; i < 170; i++) {
      const y = r() * 280 - 140,
        v = r() * 15 - 7
      path(`M-154 ${y}q160 ${v + 26} 310 0`, i % 4 ? cream + '2d' : shade + '47', 1 + r() * 6)
    }
    let g = c.createLinearGradient(-100, -120, 90, 57)
    g.addColorStop(0, '#fffbd399')
    g.addColorStop(0.4, '#fff0bc00')
    g.addColorStop(1, night + '54')
    rect(-140, -140, 280, 280, g)
    c.restore()
    if (scene.rings) rings(true)
  })
  function cloud(x, y, w, deep) {
    local(x, y, 0, w, () => {
      let a = Array.from({ length: 33 }, () => {
        let dx = r() * 300
        return [
          dx,
          -Math.sin((dx / 300) * Math.PI) * r() * 46,
          9 + Math.sin((dx / 300) * Math.PI) * r() * 50,
        ]
      })
      for (let [dx, dy, h] of a) oval(dx, dy, h * 1.5, h, cream)
      for (let [dx, dy, h] of a) oval(dx, dy + 5, h * 1.52, h, grad(-104, 32, dawn, deep))
      for (let i = 0; i < 16; i++)
        rect(-34 + r() * 220, 11 + r() * 23, 100 + r() * 140, 0.5 + r() * 2, dawn + '84')
    })
  }
  r = random(seed ^ 892)
  for (let i = 0; i < 8; i++) cloud(r() * 1250 - 190, 281 + r() * 118, 0.45 + r() * 0.7, pink)
  for (let i = 0; i < 4; i++)
    cloud((i % 2 ? 845 : -97) + r() * 68, 205 + r() * 175, 0.67 + r() * 0.6, blue)
  const horizon = 452
  function ridge(y, size, col, snow = false) {
    let a = []
    for (let x = -40; x <= W + 50; x += 10) {
      const n = Math.sin(x * 0.015 + size) * 0.16 + Math.sin(x * 0.036) * 0.09 + r() * 0.14
      const h = y - (0.44 + 0.48 * Math.cos(x / 184) + n) * size
      a.push([x, h])
    }
    path('M-40 680' + a.map(([x, y]) => 'L' + x + ' ' + y).join('') + 'L1180 680Z', col)
    if (snow)
      for (let i = 0; i < a.length - 1; i++) {
        let [x, m] = a[i],
          [x2, n] = a[i + 1]
        path(`M${x} ${m}L${x2} ${n}l-14 ${12 + r() * 40}Z`, m < n ? '#fff7d4de' : '#f1e5f563')
      }
  }
  ridge(434, 174, blue, k === 0)
  ridge(469, 126, rock, k === 0)
  if (k === 1) {
    for (let i = 0; i < 10; i++) cloud(r() * 1400 - 300, 436 + r() * 114, 0.95 + r() * 0.69, blue)
  } else {
    rect(0, 452, W, 240, grad(452, 673, dawn, pink, blue, rock))
    for (let i = 0; i < 1500; i++) {
      let x = r() * W,
        y = 452 + r() * 224
      rect(
        x,
        y,
        (3 + r() * 65) * (y / 600),
        0.6 + r() * 2.9,
        Math.abs(x - ox) < r() * 158 ? cream : [blue, rock, cream, pink][i % 4] + '60',
      )
    }
  }
  function island(x, y, z) {
    local(x, y, 0, z, () => {
      path(
        'M-181 0L-140 -22L-113 -21L-93 -48L-59 -43L-35 -66L66 -64L105 -44L129 -47L167 -15L202 -5L214 8L-195 9Z',
        rock,
      )
      for (let i = 0; i < 55; i++) {
        const a = r() * 250 - 128,
          b = -52 + Math.abs(a) * 0.26 + r() * 32
        path(`M${a} ${b}l14 -16l22 28Z`, i % 3 ? navy + 'bc' : shade + 'a2')
      }
      if (k === 0) path('M-130 -25L-80 -52L-36 -70L69 -69L112 -46L144 -43L78 -38L-4 -57Z', cream)
      rect(-207, 8, 433, 3, gold)
    })
  }
  function house(x, y, z) {
    local(x, y, 0, z, () => {
      rect(-72, -99, 145, 99, shade)
      rect(-72, -84, 90, 84, hot)
      rect(-62, -66, 72, 66, rock)
      for (let i = 0; i < 3; i++) rect(-59 + 22 * i, -60, 17, 49, lit ? cream : gold)
      rect(38, -63, 27, 63, navy)
      rect(42, -58, 18, 31, gold)
      path('M-96 -86L-24 -154L57 -140L90 -84Z', navy)
      path('M-95 -86L-24 -154L34 -86Z', cream)
      path('M-91 -84L-24 -144L28 -84Z', hot)
      oval(-26, -111, 12, 12, rock)
      oval(-26, -111, 8, 8, cream)
      for (let i = 0; i < 8; i++) rect(-81 + i * 14, -81, 14, 13, i % 2 ? cream : '#ca3c29')
      rect(39, -173, 14, 44, rock)
      for (let i = 0; i < 9; i++) oval(45 + i * 4, -182 - i * 8, 6 + i, 7 + i, '#ffebbc42')
      if (lit) glow(-19, -42, 127, gold)
    })
  }
  const landmark = props.indexOf(scene.landmark)
  r = random(seed ^ 18974)
  const cx = 736 + r() * 84
  if (landmark === 0) {
    island(cx, 498, 1)
    local(cx, 433, 0, 1, () => {
      path('M-44 0L-24 -189L24 -189L44 0Z', cream)
      path('M-38 -57L31 -109L27 -146L-33 -99Z M-43 -8L36 -57L39 -23L2 0H-44Z', '#e64a26')
      path('M7 0L7 -186L23 -182L44 0', rock + '65')
      rect(-36, -199, 72, 14, navy)
      rect(-22, -242, 44, 43, navy)
      rect(-15, -237, 30, 35, gold)
      path('M-36 -239L0 -275L36 -239Z', '#dc382b')
      rect(-2, -288, 4, 20, navy)
      rect(-7, -44, 14, 19, navy)
      rect(-5, -163, 10, 18, navy)
      if (lit) {
        path('M0 -220L-768 -120L-768 -311Z', '#fff9bc88')
        glow(0, -222, 115, gold)
      }
      glow(0, -220, 42, cream)
    })
    house(cx - 93, 445, 0.56)
  } else if (landmark === 1) {
    local(cx, 251, -0.055, 1, () => {
      for (let i = -1; i <= 1; i++) path(`M${45 * i} 49L${13 * i} 148`, rock, 3)
      for (let i = 0; i < 5; i++) {
        const w = 92 - i * 18
        path(
          `M0 116C${-w * 0.45} 68 ${-w} 35 ${-w} -28C${-w} -142 ${w} -142 ${w} -28C${w} 35 ${w * 0.45} 68 0 116Z`,
          i % 2 ? cream : '#ed5137',
        )
      }
      rect(-23, 145, 46, 32, shade)
      rect(-25, 144, 50, 8, navy)
      if (lit) glow(0, 112, 101, gold)
    })
    for (let i = 0; i < 7; i++) cloud(r() * 1080 - 169, 535 + r() * 114, 0.85 + r() * 0.46, blue)
  } else if (landmark === 2) {
    local(cx, 521, 0, 1, () => {
      rect(-3, -231, 6, 227, navy)
      path('M2 -212Q124 -117 98 -34L7 -45Z', cream)
      path('M-6 -202L-13 -38L-139 -11Q-50 -94 -6 -202Z', '#ed4126')
      path('M0 -233L49 -225L0 -215Z', gold)
      path('M-150 -7L136 -17L97 20L-98 20Z', navy)
      path('M-144 -6L124 -14L111 -6L-129 3Z', gold)
      for (let i = 0; i < 24; i++) rect(-123 + r() * 226, r() * 42 + 17, 49 * r(), 2, cream)
      if (lit) for (let i = 0; i < 13; i++) glow(-101 + i * 17, -12, 25, gold)
    })
    island(1084, 470, 0.72)
  } else {
    island(cx, 525, 1.36)
    house(cx, 442, 1.47)
    for (let i = 0; i < 2; i++) house(cx - 177 + 324 * i, 466, 0.54)
  }

  r = random(seed ^ 314159)
  // Wind-bent pines and flowered headlands frame the print.
  for (const side of [0, 1]) {
    c.save()
    if (side) {
      c.translate(W, 0)
      c.scale(-1, 1)
    }
    path('M0 437L96 528L138 531L211 579L245 576L401 664L540 680H0Z', navy)
    for (let i = 0; i < 27; i++) {
      const x = r() * 355,
        y = 486 + x * 0.48,
        h = (1.16 - x / 406) * (62 + 145 * r())
      if (k === 0 || k === 1 || k === 3) {
        rect(x, y - h, 3, h, rock)
        for (let j = 0; j < 13; j++) {
          let w = (j + 2) * 0.021 * h
          path(
            `M${x} ${y - h + j * h * 0.05}l${w} ${0.23 * h}l${-w * 2} 0Z`,
            i % 4 === 1 ? rock : navy,
          )
        }
      }
    }
    for (let i = 0; i < 270; i++) {
      let x = r() * 416,
        y = 491 + x * 0.44 + r() * 140
      local(x, y, r() * 2 - 1, 0.5 + r(), () => {
        oval(0, 0, 3, 16, i % 3 ? '#47736b' : blue)
        if (i % 3 === 0) {
          for (let j = 0; j < 5; j++)
            local(0, -14, j * Math.PI * 0.4, 1, () => oval(0, 4, 3, 7, i % 2 ? '#ff6538' : pink))
          oval(0, -14, 3, 3, gold)
        }
      })
    }
    c.restore()
  }
  r = random(seed ^ 77)
  for (let i = 0; i < (lit ? 15 : 6); i++) {
    let x = r() * 1030 + 42,
      y = r() * 292 + 47,
      s = 0.24 + r() * 0.48
    local(x, y, -0.16, s, () => {
      if (scene.sky === skies[0]) {
        path('M-45 -20L79 -42L-18 24L-12 -2Z', cream)
        path('M-12 -2L79 -42L-4 28Z', gold)
      }
      if (scene.sky === skies[1]) star(0, 0, 35)
      if (scene.sky === skies[2]) path('M-38 -12Q-12 -11 0 0Q13 -16 36 -17Q12 -9 2 8Z', navy)
      if (scene.sky === skies[3]) {
        glow(0, 0, 78, gold)
        rect(-14, -23, 28, 39, '#ffac44')
        rect(-10, 16, 20, 5, shade)
      }
    })
  }
  c.restore()
  embellish(c, d, effects)
  // Fine two-colour grain. Bake once, then animate only the sky overlay.
  const im = c.getImageData(0, 0, canvas.width, canvas.height),
    pixels = im.data
  for (let i = 0; i < pixels.length; i += 4) {
    let v = (r() - 0.5) * 24 + (r() > 0.982 ? 42 : 0)
    pixels[i] += v
    pixels[i + 1] += v
    pixels[i + 2] += v
  }
  c.putImageData(im, 0, 0)
  return canvas
}
let last
export function printScene(d) {
  const key = d.uid + ':' + d.seed + ':' + (d.effects || []).join(',')
  if (last?.uid !== key) {
    const canvas = document.createElement('canvas')
    canvas.width = 1120
    canvas.height = 680
    last = { uid: key, image: landscape(canvas, d) }
  }
  return last.image
}
export const interaction = [
  [
    '点亮灯塔',
    'Light the beacon',
    '灯光扫过雪面，纸飞机找到了回家的航线。',
    'The beam guides the paper planes home.',
  ],
  [
    '放飞星光',
    'Release starlight',
    '月光顺着吊篮流进梦境。',
    'A little moonlight spills into a dream.',
  ],
  [
    '点亮风帆',
    'Light the sail',
    '一串小灯亮了，白鲸正向这里游来。',
    'A whale follows the lights across the water.',
  ],
  [
    '点亮小店',
    'Light the café',
    '店主为你多留了一盏灯。',
    'The barista keeps the light on for you.',
  ],
]
