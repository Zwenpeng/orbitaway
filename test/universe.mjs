import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { readFile, mkdir } from 'node:fs/promises'
import jsQR from 'jsqr'
import { sample, restore } from './sky-sample.mjs'
const offline = process.argv.includes('--offline')
const base = offline
  ? pathToFileURL(process.env.OFFLINE_FILE || 'output/OrbitAway.html').href
  : process.env.SITE || 'http://127.0.0.1:4186/'
const root = new URL(base)
const output = 'output/playwright/v35'
await mkdir(output, { recursive: true })
const browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome' })
const errors = [],
  outside = []
const marker = 'PRIVATE-SKY-43821'
const sketch = async (ctx, language) => {
  const p = await ctx.newPage()
  const one = (s) => p.locator(s).first(),
    hit = (s) => one(s).click(),
    op = (key, v) => hit('[data-' + key + '="' + v + '"]')
  const u = (v) => op('u', v),
    v = (k) => op('v', k)
  const close = () => op('do', 'close'),
    mode = () => one('#u-scene[data-view]').waitFor()
  p.setDefaultTimeout(18000)
  p.on('pageerror', (err) => errors.push(err.message))
  p.on('request', (req) => {
    const url = new URL(req.url())
    if (
      (/^https?:$/.test(url.protocol) && (offline || url.origin !== root.origin)) ||
      (req.url() + req.postData()).includes(marker)
    )
      outside.push(url.origin)
  })
  p.on('console', (msg) => {
    if (msg.type() === 'error' && !msg.text().includes('WebGL context lost'))
      errors.push(msg.text().slice(0, 220))
  })
  const download = async (selector) => {
    const wait = p.waitForEvent('download')
    await hit(selector)
    return readFile(await (await wait).path())
  }
  const backup = async (priv = true) => {
    await v('profile')
    await one('#include-private').setChecked(priv)
    const file = JSON.parse(await download('[data-v=backup]'))
    await close()
    return file
  }
  const assertFit = async () => {
    const [w, doc, d, clip] = await p.evaluate(() => {
      const m = document.querySelector('dialog')
      return [innerWidth, document.documentElement.scrollWidth, m.clientWidth, m.scrollWidth]
    })
    assert.ok(w >= doc && d + 1 >= clip, 'overflow ' + [w, doc, d, clip].join(' / '))
  }
  const goto = async (hash = '') => p.goto(base + '?lang=' + language + hash)
  await goto()
  return { p, u, v, one, hit, close, mode, backup, download, goto, assertFit }
}
try {
  for (const language of ['zh', 'en']) {
    const zh = language === 'zh'
    const ctx = await browser.newContext({
      offline,
      locale: language,
      viewport: { width: zh ? 1440 : 390, height: 890 },
      reducedMotion: 'reduce',
    })
    const { p, u, v, one, hit, close, mode, backup, download, goto, assertFit } = await sketch(
      ctx,
      language,
    )
    await u('launch')
    await one('.u-start').waitFor()
    await u('depart')
    await hit('[data-sample="3"]')
    await hit('#checkin .primary')
    await v('pick')
    await v('saveWorld')
    await v('store')
    await one('#star-return:not([hidden])').waitFor()
    await u('launch')
    await mode()
    assert.equal(await one('#u-scene').getAttribute('data-view'), '2D')
    await u('grow')
    await hit('[data-u=feature][data-key=garden]')
    await one('#u-note').fill(marker)
    await u('apply')
    await one('[data-u=stampVisit]').waitFor()
    assert.equal(await p.locator('[data-u=step]').count(), 2)
    await u('stampVisit')
    await u('confirmVisit')
    await one('[data-u=viewVisit]').waitFor()
    await u('memory')
    await u('toggleMemory')
    await u('editMemory')
    await one('#u-thought').fill('Clouds ' + marker)
    await u('storeMemory')
    await one('.u-memory').waitFor()
    await u('history')
    await u('undo')
    await u('confirmUndo')
    await p.locator('[data-u=step]').nth(2).waitFor()
    await u('viewVisit')
    await u('visitVersion')
    await one('#planet').waitFor()
    await u('launch')
    await mode()
    await u('post')
    await u('write')
    await one('#u-letter').fill('For later ' + marker)
    await hit('[data-u=when][data-key="0"]')
    await u('sealPreview')
    await u('seal')
    await u('openSeal')
    await one('[data-u=history]').waitFor()
    assert.ok((await one('dialog').innerText()).includes(marker))
    await u('history')
    await u('atlas')
    await mode()
    await u('year')
    await assertFit()
    assert.equal(await one('[data-u=sources][data-key=trips] strong').innerText(), '2')
    await u('journal')
    await u('template')
    assert.ok((await one('#u-reflection').inputValue()).includes('2'))
    await one('#u-reflection').fill('Year ' + marker)
    await u('saveYear')
    await one('.u-footnote').waitFor()
    await u('annualArt')
    await one('#u-preview').waitFor()
    await one('#u-link').check()
    await one('[data-u=makeArt]:enabled').waitFor()
    await assertFit()
    assert.equal(await one('#u-names').isChecked(), false)
    assert.ok(!(await one('dialog').innerText()).includes(marker))
    await u('makeArt')
    const link = one('#u-output a')
    await link.waitFor()
    const png = await download('#u-output a')
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1440, 1800])
    const data = await one('#u-output img').evaluate(async (img) => {
      await img.decode()
      const c = document.createElement('canvas')
      c.width = c.height = 310
      const g = c.getContext('2d')
      g.drawImage(img, -1079, -1488)
      return [...g.getImageData(0, 0, c.width, c.height).data]
    })
    const sky = jsQR(Uint8ClampedArray.from(data), 310, 310)?.data
    assert.match(
      sky || '',
      /^https:\/\/zwenpeng\.github\.io\/orbitaway\/\?lang=(en|zh)#sky\/[\w-]{8}$/,
    )
    await hit('[data-u=format][data-key=loop]')
    await u('makeArt')
    await link.waitFor({ timeout: 55000 })
    const gif = await download('#u-output a')
    assert.match(gif.subarray(0, 6).toString(), /^GIF8/)
    await hit('[data-u=format][data-key=film]')
    await u('playClip')
    await p.waitForTimeout(250)
    await u('playClip')
    await u('makeArt')
    await u('cancelArt')
    await one('[data-u=makeArt]:enabled').waitFor()
    await close()
    const publicCopy = await backup(false),
      privateCopy = await backup()
    assert.ok(!JSON.stringify(publicCopy).includes(marker))
    assert.equal(privateCopy.format, 'orbitaway.v3')
    assert.equal(privateCopy.trips[0].orbit.events.length, 2)
    assert.equal(privateCopy.trips[0].orbit.visits.length, 1)
    assert.equal(privateCopy.trips[0].orbit.mail[0].opened, true)
    assert.equal(privateCopy.reports.length, 1)
    await v('profile')
    await v('wipe')
    await v('reset')
    await one('dialog').waitFor({ state: 'hidden' })
    await restore(p, privateCopy)
    const recovered = await backup()
    assert.deepEqual(recovered.trips, privateCopy.trips)
    assert.deepEqual(recovered.reports, privateCopy.reports)
    const data100 = sample(100, language, true)
    await restore(p, data100)
    await p.reload()
    await u('launch')
    await mode()
    await u('library')
    assert.equal(await p.locator('#u-results .u-item').count(), 101)
    const target = data100.trips.at(-1)
    await one('#u-query').fill(target.world.name)
    assert.equal(await p.locator('#u-results .u-item').count(), 1)
    await u('locate')
    await mode()
    await u('land')
    assert.equal(await one('.vstub h1').textContent(), target.world.name)
    await u('launch')
    await mode()
    await u('awards')
    await u('secret')
    await u('secretLand')
    await one('#planet').waitFor()
    await goto(new URL(sky).hash)
    await one('#u-public[data-view]').waitFor()
    assert.ok(!(await one('dialog').innerText()).includes(marker))
    await u('depart')
    assert.equal((await backup()).trips.length, 101)
    await goto('#sky/broken')
    await one('dialog[open] [data-u=depart]').waitFor()
    await ctx.close()
    console.log(
      'Passed universe, 100 imported planets, stages, letter, memory, annual data, QR, GIF, cancellation, restore',
      language,
      offline ? 'offline' : base,
    )
  }
  assert.deepEqual(errors, [])
  assert.deepEqual(outside, [])
} finally {
  await browser.close()
}
