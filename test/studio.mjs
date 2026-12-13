import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { readFile, mkdir } from 'node:fs/promises'
import jsQR from 'jsqr'
import { site } from '../src/assets.js'
const offline = process.argv.includes('--offline')
const base = offline
  ? pathToFileURL('output/OrbitAway.html').href
  : process.env.SITE || 'http://127.0.0.1:4186/'
const browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome' })
const marker = 'PRIVATE_173629'
const errors = []
await mkdir('output/playwright', { recursive: true })
try {
  for (const lang of offline ? ['zh'] : ['zh', 'en']) {
    const ctx = await browser.newContext({ offline, locale: lang, reducedMotion: 'reduce' })
    const page = await ctx.newPage()
    page.setDefaultTimeout(8000)
    const requests = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('request', (r) => {
      if (/^https?:/.test(r.url())) requests.push([r.url(), r.postData()])
    })
    const el = (s) => page.locator(s).first(),
      click = (s) => el(s).click()
    const v = (k, n = '') => '[data-v="' + k + '"]' + (n !== '' ? '[data-n="' + n + '"]' : '')
    const run = (...args) => click(v(...args)),
      close = () => click('[data-do=close]')
    async function fit(width) {
      await page.setViewportSize({ width, height: 860 })
      const dims = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        innerWidth,
        document.querySelector('dialog[open]')?.scrollWidth || 0,
        document.querySelector('dialog[open]')?.clientWidth || 0,
      ])
      assert.ok(dims[0] <= dims[1] && dims[2] <= dims[3], JSON.stringify(dims))
    }
    async function backup() {
      const ready = page.waitForEvent('download')
      await run('backup')
      const raw = await readFile(await (await ready).path(), 'utf8')
      assert.ok(!raw.includes(marker))
      return JSON.parse(raw)
    }
    async function verifyQR(selector, poster) {
      const pixels = await el(selector).evaluate(async (img, poster) => {
        const c = document.createElement('canvas')
        c.width = c.height = 274
        if (poster) await img.decode()
        const g = c.getContext('2d')
        g.drawImage(img, poster ? -793 : -922, poster ? -1566 : -620)
        return Array.from(g.getImageData(0, 0, 274, 274).data)
      }, poster)
      assert.equal(jsQR(Uint8ClampedArray.from(pixels), 274, 274)?.data, site)
    }
    await page.goto(base + '?lang=' + lang)
    await el('#worry').waitFor()
    await run('settings')
    await fit(320)
    const gateway = await el('meta[name="oa-gateway"]').count()
    if (offline || base.startsWith('https:')) assert.equal(gateway, 0)
    assert.equal(await el('#key').count(), gateway)
    await close()
    await run('profile')
    await el('#nickname').fill('Mango')
    await el('#galaxy').fill('Maple')
    await click('.avatars label:nth-child(3) i')
    await run('identity')
    await click('[data-sample="3"]')
    await el('#worry').fill((await el('#worry').inputValue()) + ' ' + marker)
    await click('form .primary')
    await fit(320)
    await run('pick', 0)
    await el('#planet').waitFor()
    await page.evaluate(() => document.fonts.ready)
    assert.equal(await el('.vstub h1').innerText(), lang === 'zh' ? '第十九稿星' : 'Draft Nineteen')
    for (const w of [320, 360, 390, 710, 720, 901, 1080, 1320]) await fit(w)
    await page.screenshot({ path: 'output/playwright/v2-' + lang + '.png', fullPage: true })
    const scene = () => el('#planet').evaluate((c) => c.toDataURL().slice(-2000))
    const first = await scene()
    await run('light')
    assert.equal(await el(v('light')).getAttribute('aria-pressed'), 'true')
    await run('sound')
    await run('sound')
    const before = await el('.stops article:nth-child(2) p').innerText()
    await run('swap', 1)
    const after = await el('.stops article:nth-child(2) p').innerText()
    assert.notEqual(before, after)
    await run('print')
    await verifyQR('.proof', true)
    const download = page.waitForEvent('download')
    await run('download')
    assert.match((await download).suggestedFilename(), /\.png$/)
    await close()
    await click('.voyage [data-do=postcard]')
    await el('#mail-save:enabled').waitFor()
    await verifyQR('.mail-layout canvas', false)
    await close()
    await run('mail')
    await run('send', 0)
    await fit(320)
    const letter = await el('.airmail p').innerText()
    assert.ok(letter.includes(after))
    await run('keepLetter')
    await el('dialog[open]').waitFor({ state: 'hidden' })
    await page.reload()
    await click('nav [data-do=passport]')
    await run('revisit')
    assert.equal(await scene(), first)
    assert.equal(await el('.stops article:nth-child(2) p').innerText(), after)
    await run('mail')
    await run('read')
    assert.equal(await el('.airmail p').innerText(), letter)
    await close()
    await run('profile')
    const data = await backup()
    assert.equal(data.profile.avatar, 2)
    assert.equal(data.trips.length, 1)
    assert.equal(data.trips[0].letters.length, 1)
    await run('wipe')
    await run('reset')
    await run('profile')
    assert.equal((await backup()).trips.length, 0)
    const upload = async (obj) =>
      el('#file').setInputFiles({
        name: 'test.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(obj)),
      })
    await upload({ ...data, format: 'oops' })
    await el('#warning:not(:empty)').waitFor()
    await upload(data)
    await click('dialog [data-v=profile]')
    assert.equal((await backup()).trips.length, 0)
    for (let i = 0; i < 2; i++) {
      await upload(data)
      await el('#replace-profile').check()
      await run('merge')
      await el(v('revisit')).waitFor()
      await close()
      await run('profile')
    }
    assert.equal((await backup()).trips.length, 1)
    await close()
    await click('nav [data-do=passport]')
    await run('remove')
    await run('destroy')
    await el('.shelf').waitFor()
    assert.equal(await el(v('revisit')).count(), 0)
    await close()
    assert.ok(!JSON.stringify(requests).includes(marker))
    assert.equal(requests.filter(([url]) => url.includes('/v1/')).length, 0)
    if (offline) assert.deepEqual(requests, [])
    if (gateway && lang === 'zh') {
      let count = 0
      await page.route('**/v1/*', async (route) => {
        const url = route.request().url(),
          data = route.request().postDataJSON()
        if (url.endsWith('/connect'))
          return route.fulfill({ json: { token: 'fixture', models: ['alpha', 'beta'] } })
        if (url.endsWith('/disconnect')) return route.fulfill({ json: { ok: true } })
        count++
        assert.ok(!JSON.stringify(data).includes(marker))
        if (count === 1) return route.fulfill({ json: { error: 'quota' }, status: 429 })
        await new Promise((r) => setTimeout(r, 750))
        await route
          .fulfill({
            json: { value: { ...dataForTest, name: 'Late' }, usage: { input: 2, output: 3 } },
          })
          .catch(() => {})
      })
      const dataForTest = data.trips[0].world
      await run('settings')
      await el('#key').fill('not-a-real-secret')
      await run('connect')
      await el('#model').selectOption('beta')
      await close()
      await el('#worry').fill('论文写不完' + marker)
      await click('form .primary')
      await run('pick', 2)
      await run('approve')
      await el('dialog:not(.loading) [data-v=fallback]').click()
      await el('#planet').waitFor()
      await run('another')
      await run('pick', 1)
      await run('approve')
      await page.waitForFunction(() => document.querySelector('.loading'))
      await page.waitForTimeout(130)
      await run('fallback')
      await page.waitForTimeout(900)
      assert.equal(count, 2)
      assert.notEqual(await el('.vstub h1').innerText(), 'Late')
      await run('settings')
      await run('disconnect')
      await el('#provider').selectOption('kimi')
      assert.equal(await el('#key').inputValue(), '')
    }
    await ctx.close()
    console.log('Passed studio', lang, offline ? 'offline' : base)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
