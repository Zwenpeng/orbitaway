import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { sample, restore } from './sky-sample.mjs'
const base = process.env.SITE || 'http://127.0.0.1:4186/'
const out = 'output/playwright/v35'
await mkdir(out, { recursive: true })
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'chrome',
  args: ['--enable-precise-memory-info'],
})
const readings = []
try {
  for (const width of [1440, 390]) {
    const viewport = { width, height: width === 390 ? 844 : 900 }
    const ctx = await browser.newContext({
      viewport,
      locale: 'zh-CN',
      deviceScaleFactor: width === 390 ? 2 : 1,
    })
    const errors = []
    const p = await ctx.newPage(),
      u = (k) =>
        p
          .locator('[data-u="' + k + '"]')
          .first()
          .click()
    p.on('pageerror', (e) => errors.push(e.message))
    p.setDefaultTimeout(25000)
    await p.addInitScript(() => {
      const timing = (window.performanceLog = { points: [], retired: 0 })
      const proto = window.WebGL2RenderingContext?.prototype
      if (!proto) return
      const draw = proto.drawArrays
      proto.drawArrays = function (...args) {
        if (args[0] === this.POINTS && this.canvas.id === 'u-scene')
          timing.points.push(performance.now())
        return draw.apply(this, args)
      }
    })
    const start = Date.now()
    await p.goto(base + '?lang=zh')
    await p.waitForSelector('#worry')
    const first = Date.now() - start
    await restore(p, sample(100))
    const at = Date.now()
    await u('launch')
    const area = p.locator('#u-scene[data-view]')
    await area.waitFor()
    const renderer = await area.getAttribute('data-view')
    const opened = Date.now() - at
    await p.waitForTimeout(1850)
    await p.screenshot({ path: out + '/performance-' + width + '.png' })
    const reading = { browser: browser.version(), width, renderer, first, opened }
    if (renderer === '3D') {
      reading.device = await area.evaluate((c) => {
        const gl = c.getContext('webgl2')
        const info = gl.getExtension('WEBGL_debug_renderer_info')
        return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'WebGL2'
      })
      for (const view of ['near', 'all']) {
        if (view === 'all') {
          await u('scope')
          await p.waitForTimeout(1900)
          await p.screenshot({ path: out + '/performance-all-' + width + '.png' })
        }
        const box = await area.boundingBox()
        const [x, y] = await area.evaluate((canvas) => {
          const rect = canvas.getBoundingClientRect()
          for (const a of [0.73, 0.52, 0.45, 0.65, 0.34]) {
            const x = rect.x + rect.width * a,
              y = rect.y + rect.height * 0.55
            if (document.elementFromPoint(x, y) === canvas) return [x, y]
          }
          throw Error('No unobstructed drag origin')
        })
        await p.mouse.move(x, y)
        await p.mouse.down()
        assert.ok(await area.evaluate((n) => n.classList.contains('grabbing')))
        await p.evaluate(() => {
          window.performanceLog.points.length = 0
        })
        const time = Date.now()
        let i = 0
        while (Date.now() - time < 3400) {
          await p.mouse.move(x + Math.sin(i / 21) * box.width * 0.14, y + Math.cos(i / 19) * 42)
          i++
        }
        await p.mouse.up()
        const data = await area.evaluate((n) => ({
          points: window.performanceLog.points,
          width: n.width,
          height: n.height,
        }))
        const frames = data.points.length
        assert.ok(frames > 2)
        const duration = data.points.at(-1) - data.points[0]
        const intervals = data.points
          .slice(1)
          .map((v, i) => v - data.points[i])
          .sort((a, b) => a - b)
        reading[view] = {
          frames,
          fps: +((1000 * (frames - 1)) / duration).toFixed(1),
          p95ms: Math.round(intervals[Math.floor(intervals.length * 0.95)]),
          buffer: [data.width, data.height],
        }
      }
      await area.evaluate((c) =>
        c.getContext('webgl2').getExtension('WEBGL_lose_context')?.loseContext(),
      )
      await p.locator('#u-scene[data-view="2D"]').waitFor()
      reading.recovered = true
    }
    await u('library')
    const t = Date.now()
    await p.fill('#u-query', '冰川眠谷星')
    assert.equal(await p.locator('#u-results button').count(), 1)
    reading.search = Date.now() - t
    await u('locate')
    await u('land')
    assert.equal(await p.locator('.vstub h1').textContent(), '冰川眠谷星')
    assert.deepEqual(errors, [])
    console.log(JSON.stringify(reading))
    readings.push(reading)
    await ctx.close()
  }
  await writeFile(out + '/measurements.json', JSON.stringify(readings, null, 2))
} finally {
  await browser.close()
}
