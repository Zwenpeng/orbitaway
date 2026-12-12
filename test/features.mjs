import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import jsQR from 'jsqr'
import assert from 'node:assert/strict'

const site = process.env.SITE || 'http://127.0.0.1:4186/'
const out = 'output/playwright/'
await mkdir(out, { recursive: true })
const browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome' })
const marker = 'DRAFT-663225'
const errors = [],
  urls = []
try {
  const context = await browser.newContext({ locale: 'zh-CN', reducedMotion: 'reduce' })
  const p = await context.newPage()
  p.setDefaultTimeout(10000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (r) => urls.push(r.url()))
  const get = (sel) => p.locator(sel)
  const click = (sel) => get(sel).first().click()
  const act = (a) => click('[data-do="' + a + '"]')
  const cabin = (a) => click('[data-lounge="' + a + '"]')
  const width = (width) => p.setViewportSize({ width, height: width < 700 ? 844 : 940 })
  const fit = async () => {
    const overflow = await p.evaluate(() => {
      const modal = document.querySelector('dialog')
      return [
        document.documentElement.scrollWidth - innerWidth,
        modal.open ? modal.scrollWidth - modal.clientWidth : 0,
      ]
    })
    assert.ok(
      overflow.every((v) => v <= 1),
      'Overflow ' + overflow.join(','),
    )
  }
  const shot = async (name) => {
    await p.evaluate(() => document.fonts.ready)
    await fit()
    await p.screenshot({ path: out + name + '.png' })
  }
  // Drive the real lounge using a virtual clock, including a background-sized jump.
  await p.clock.install()
  for (const lang of ['zh', 'en']) {
    await width(1280)
    await p.goto(site + '?lang=' + lang + '#daily', { waitUntil: 'networkidle' })
    const facts = await get('.facts').textContent()
    await act('home')
    await act('daily')
    assert.equal(await get('.facts').textContent(), facts)
    await act('home')
    if (lang === 'zh') await p.goto(site + '?lang=zh#lounge')
    else await act('lounge')
    await click('[data-place="2"]')
    await shot(lang + '-lounge')
    await click('[data-minutes="5"]')
    assert.equal(await get('[data-time]').textContent(), '05:00')
    await click('[data-minutes="3"]')
    await cabin('start')
    await p.clock.fastForward(20000)
    await cabin('pause')
    const time = await get('[data-time]').textContent()
    await p.clock.fastForward(50000)
    assert.equal(await get('[data-time]').textContent(), time)
    await cabin('reset')
    await click('[data-minutes="1"]')
    await width(320)
    await fit()
    await cabin('sound')
    assert.equal(await get('[data-lounge="sound"]').getAttribute('aria-pressed'), 'true')
    await cabin('start')
    await p.clock.fastForward(23200)
    await cabin('pause')
    await width(390)
    await shot(lang + '-lounge-phone')
    await cabin('resume')
    await p.clock.fastForward(42000)
    assert.equal(await get('.lounge-session').getAttribute('data-state'), 'done')
    assert.equal(await get('[data-lounge="sound"]').getAttribute('aria-pressed'), 'false')
    await click('#modal [data-do="postcard"]')
    await get('#mail-save:enabled').waitFor()
    await shot(lang + '-mail-phone')
    await act('close')
    await act('passport')
    assert.equal(await get('.collection [data-flight="2"] i').count(), 1)
    await act('close')
    await width(1280)
    await act('keep')
    const stops = await get('.stops p').allTextContents()
    const seat = await get('.facts').textContent()
    await click('[data-swap="1"]')
    const edited = await get('.stops p').allTextContents()
    assert.equal(stops[0], edited[0])
    assert.notEqual(stops[1], edited[1])
    assert.equal(stops[2], edited[2])
    await act('share')
    const link = await get('#share-url').inputValue()
    assert.ok(link.endsWith('/2'))
    assert.equal(await get('#live-qr svg').count(), 1)
    await act('close')
    await p.reload()
    await act('passport')
    await shot(lang + '-passport')
    await click('[data-reopen]')
    assert.equal(await get('.facts').textContent(), seat)
    assert.equal(await get('[data-swap="1"]').getAttribute('aria-pressed'), 'true')
    assert.deepEqual(await get('.stops p').allTextContents(), edited)
    await shot(lang + '-edited')
    await act('postcard')
    await get('#mail-save:enabled').waitFor()
    await shot(lang + '-mail')
    await get('#mail-to').fill(marker)
    await get('#mail-from').fill('<script>☁️</x>')
    await get('#mail-body').fill(lang === 'zh' ? '一二三四五六七'.repeat(10) : 'Q'.repeat(70))
    await get('#mail-save:enabled').waitFor()
    assert.equal(await get('#mail-count').textContent(), '70 / 70')
    await width(320)
    await fit()
    await click('#mail-inspire')
    await get('#mail-to').fill(lang === 'zh' ? '还在加班的你' : 'A friend at work')
    await get('#mail-from').fill(lang === 'zh' ? '准时下班的猫' : 'The space cat')
    await get('#mail-save:enabled').waitFor()
    const pending = p.waitForEvent('download')
    await click('#mail-save')
    await (await pending).saveAs(out + lang + '-postcard.png')
    const pixels = await get('canvas').evaluate((c) =>
      Array.from(c.getContext('2d').getImageData(922, 620, 274, 274).data),
    )
    assert.equal(
      jsQR(Uint8ClampedArray.from(pixels), 274, 274)?.data,
      'https://zwenpeng.github.io/orbitaway/' + new URL(link).hash,
    )
    assert.ok(!(await p.evaluate(() => JSON.stringify(localStorage))).includes(marker))
    await act('close')
    await act('restore')
    assert.deepEqual(await get('.stops p').allTextContents(), stops)
    await act('passport')
    await click('[data-forget]')
    assert.equal(await get('[data-reopen]').count(), 0)
    await act('close')
    await p.goto(link)
    await act('claim')
    if (lang === 'en') await act('lang')
    assert.deepEqual(await get('.stops p').allTextContents(), edited)
    await act('home')
    if (lang === 'zh') await p.goto(site + '?lang=zh#postcard')
    else await act('postcard')
    await click('[data-place="4"]')
    await get('#mail-save:enabled').waitFor()
    assert.ok(!(await get('#mail-body').inputValue()).includes(marker))
    await act('close')
    await act('passport')
    await act('clear')
    await act('erase')
    assert.equal(await get('.collection i').count(), 0)
    await act('close')
  }
  assert.deepEqual(errors, [])
  assert.ok(urls.every((u) => !u.includes(marker) && new URL(u).origin === new URL(site).origin))
  console.log(
    'Bilingual daily flight, timer, live audio switch, stars, postcards, QR, editing and saved trips passed:',
    site,
  )
} finally {
  await browser.close()
}
