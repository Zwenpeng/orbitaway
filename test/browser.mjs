import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import jsQR from 'jsqr'
import assert from 'node:assert/strict'

const root = process.env.SITE || 'http://127.0.0.1:4186/'
const output = 'output/playwright/'
await mkdir(output, { recursive: true })
const browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome', headless: true })
const errors = [],
  requests = []
const marker = 'PRIVATE-640357'
try {
  const context = await browser.newContext({
    viewport: { width: 1366, height: 900 },
    locale: 'zh-CN',
    reducedMotion: 'reduce',
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  context.on('request', (req) => requests.push([req.method(), req.url(), req.postData()]))
  context.on('page', (p) => p.on('pageerror', (e) => errors.push(e.message)))
  const page = await context.newPage()
  const act = (a, p = page) =>
    p
      .locator('[data-do="' + a + '"]')
      .first()
      .click()
  const size = (width) => page.setViewportSize({ width, height: 910 })
  async function shot(file) {
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: output + file + '.png', fullPage: true })
  }
  async function fit(home = false) {
    const dims = await page.evaluate((home) => {
      const rect = (s) => document.querySelector(s).getBoundingClientRect()
      return [
        innerWidth,
        document.documentElement.scrollWidth,
        home && innerWidth <= 710 ? rect('figure').bottom - rect('.subtitle').top : 0,
      ]
    }, home)
    assert.ok(dims[0] >= dims[1] && dims[2] <= 0, 'Layout overflow at ' + dims.join(','))
  }
  for (const lang of ['en', 'zh']) {
    await page.goto(root + '?lang=' + lang, { waitUntil: 'networkidle' })
    await page.locator('#worry').waitFor({ timeout: 10000 })
    for (const w of [320, 375, 390, 430, 540, 710, 711, 768, 1024, 1280, 1440]) {
      await size(w)
      await fit(true)
      if (w === 390 || w === 1280) await shot(lang + w)
    }
    await size(1280)
    await act('atlas')
    assert.equal(await page.locator('.atlas .route').count(), 9)
    await page.locator('.atlas .route').nth(2).click()
    assert.match(await page.locator('.codes').textContent(), /ZZZ/)
    await act('home')
    await act('shuffle')
    assert.ok(await page.locator('textarea').inputValue())
    await page
      .locator('textarea')
      .fill((lang === 'zh' ? '快下班了，老板说再开个会' : 'Another meeting with my boss') + ' ' + marker)
    await page.locator('[data-v="mode"][data-n="1"]').click()
    await page.locator('form .primary').click()
    assert.match(await page.locator('.codes').textContent(), /EOD/)
    await shot(lang + '-ticket')
    const seat = await page.locator('.facts b').nth(2).textContent()
    const flight = await page.locator('.facts b').first().textContent()
    await act('share')
    const url = await page.locator('#share-url').inputValue()
    assert.match(url, /#join\/EOD\/[a-z0-9]+$/)
    await act('copy')
    const copied = await page.evaluate(() => navigator.clipboard.readText())
    assert.ok(copied.endsWith(url) && !copied.includes(marker))
    const other = await context.newPage()
    await other.goto(url)
    await act('claim', other)
    if (lang === 'en') await act('lang', other)
    assert.equal(await other.locator('.facts b').first().textContent(), flight)
    assert.equal(await other.locator('.facts b').nth(2).textContent(), seat.replace('A', 'B'))
    assert.deepEqual(
      await other.locator('.stops p').allTextContents(),
      await page.locator('.stops p').allTextContents(),
    )
    // A second tab can earn a stamp while the first one's passport is open.
    await act('passport')
    await act('atlas', other)
    await other.locator('.atlas [data-flight="4"]').click()
    await page
      .locator('.collection [data-flight="4"]:enabled')
      .waitFor({ state: 'attached', timeout: 5000 })
    await act('close')
    await page.bringToFront()
    const log = await page.evaluate(() => {
      window.drawn = []
      const original = HTMLCanvasElement.prototype.toBlob
      HTMLCanvasElement.prototype.toBlob = function (...args) {
        window.code = Array.from(this.getContext('2d').getImageData(810, 1610, 240, 230).data)
        return original.apply(this, args)
      }
      const old = CanvasRenderingContext2D.prototype.fillText
      CanvasRenderingContext2D.prototype.fillText = function (s, ...args) {
        window.drawn.push(s)
        return old.call(this, s, ...args)
      }
      return JSON.stringify(localStorage)
    })
    assert.ok(!log.includes(marker))
    const awaitDownload = page.waitForEvent('download', { timeout: 12000 })
    await act('save')
    const dl = await awaitDownload
    await dl.saveAs(output + lang + '-export.png')
    const pixels = await page.evaluate(() => window.code)
    const qrText = jsQR(Uint8ClampedArray.from(pixels), 240, 230)?.data
    assert.equal(qrText, 'https://zwenpeng.github.io/orbitaway/' + new URL(url).hash)
    const printed = await page.evaluate(() => window.drawn.join(' '))
    assert.ok(!printed.includes(marker) && printed.includes(seat))
    for (const w of [320, 390, 640, 800, 900, 1200]) {
      await size(w)
      await fit()
      if (w === 390) await shot(lang + '-mobile-ticket')
    }
    await act('reroute')
    assert.doesNotMatch(await page.locator('.codes').textContent(), /EOD/)
    await act('atlas')
    await page.locator('.atlas [data-flight="3"]').click()
    await other.reload()
    await act('passport', other)
    for (const index of [0, 2, 3, 4]) {
      assert.ok(await other.locator('.collection [data-flight="' + index + '"]').isEnabled())
    }
    await other.close()
    await act('passport')
    assert.ok((await page.locator('.collection button:enabled').count()) >= 4)
    await act('clear')
    await act('erase')
    assert.equal(await page.locator('.collection button:enabled').count(), 0)
    await act('close')
    assert.equal(await page.locator('nav [data-do="passport"] b').count(), 0)
    assert.equal(await page.locator('#stamp-count').textContent(), '0')
  }
  assert.deepEqual(errors, [])
  assert.ok(
    requests.every(
      ([method, url, body]) =>
        method === 'GET' &&
        !body &&
        !url.includes(marker) &&
        new URL(url).origin === new URL(root).origin,
    ),
  )
  console.log(
    'Passed two locales, 11 home widths, 6 result widths, invite, exports, privacy and stamps:',
    root,
  )
} finally {
  await browser.close()
}
