import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { mkdir, readFile } from 'node:fs/promises'
const offline = process.argv.includes('--offline')
const root = offline
  ? pathToFileURL('output/OrbitAway.html').href
  : process.env.SITE || 'http://127.0.0.1:4186/'
const browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome' })
const problems = []
const out = 'output/playwright/'
await mkdir(out, { recursive: true })
async function page(width, lang) {
  const ctx = await browser.newContext({
    offline,
    viewport: { width, height: 910 },
    locale: lang,
    reducedMotion: 'reduce',
  })
  const p = await ctx.newPage()
  p.setDefaultTimeout(8500)
  p.on('pageerror', (err) => problems.push(err.message))
  p.on('request', (r) => {
    if (offline && r.url().startsWith('http')) problems.push('offline request')
  })
  p.go = (url = root + '?lang=' + lang) => p.goto(url)
  p.el = (s) => p.locator(s).first()
  p.hit = (s) => p.el(s).click()
  p.d = (name, index) =>
    p.hit('[data-duo="' + name + '"]' + (index != null ? '[data-index="' + index + '"]' : ''))
  p.v = (name) => p.hit('[data-v="' + name + '"]')
  p.closeModal = () => p.hit('[data-do=close]')
  p.shot = async (name) => {
    await p.evaluate(() => document.fonts.ready)
    await p.waitForTimeout(250)
    await p.screenshot({ path: out + 'pair-' + name + '.jpg', quality: 90 })
  }
  p.link = () => p.el('#duo-url').inputValue()
  p.seat = () => p.el('.vfacts span:nth-child(2) b').innerText()
  p.check = async () => {
    assert.ok(
      await p.evaluate(() =>
        [document.documentElement, document.querySelector('dialog')].every(
          (x) => x.scrollWidth <= x.clientWidth + 1,
        ),
      ),
    )
  }
  await p.go()
  return p
}
try {
  const A = await page(1300, 'zh'),
    B = await page(375, 'en')
  await A.shot('home')
  await A.d('start')
  await A.shot('start')
  await A.d('same')
  await A.hit('.duo-ai summary')
  await A.el('#pair-note').fill('论文写不完')
  await A.d('suggest')
  assert.equal(await A.el('.duo-options .chosen').getAttribute('data-index'), '0')
  await A.d('pick', 0)
  await A.d('pickA')
  await A.d('pick', 2)
  await A.d('pickB')
  await A.d('agree')
  await A.el('#duo-message:not(:empty)').waitFor()
  await A.check()
  await A.el('#both').check()
  await A.d('agree')
  await A.d('photo')
  await A.el('.duo-proof').waitFor()
  const downloaded = A.waitForEvent('download')
  await A.d('download')
  const file = await downloaded
  await file.saveAs(out + 'pair-photo.png')
  const bytes = await readFile(await file.path())
  assert.equal(bytes.readUInt32BE(16), 1120)
  assert.equal(bytes.readUInt32BE(20), 1120)
  await A.d('backPhoto')
  await A.d('boardB')
  assert.match(await A.seat(), /B$/)
  await A.d('switchSeat')
  assert.match(await A.seat(), /A$/)
  await B.d('start')
  await B.check()
  await B.d('same')
  await B.check()
  await B.setViewportSize({ width: 320, height: 710 })
  await B.check()
  await B.closeModal()
  console.log('Shared screen and square export passed')
  if (!offline) {
    await A.hit('.brand')
    await A.el('#worry').fill('PRIVATE_MARKER')
    await A.d('start')
    await A.d('relay')
    await A.d('pick', 2)
    await A.d('pickA')
    await A.d('create')
    const url = await A.link()
    assert.ok(url.includes('#air/') && !url.includes('PRIVATE'))
    await B.go(url)
    await B.d('pick', 1)
    await B.check()
    await B.d('pickB')
    await B.d('agree')
    const reply = await B.link()
    await A.hit('.duo-ai summary')
    await A.el('#paste-link').fill(reply)
    await A.d('paste')
    await A.d('agree')
    const ticket = await A.link()
    assert.notEqual(ticket, url)
    await B.go(ticket)
    await B.d('redeem')
    await B.d('boardB')
    await A.d('boardA')
    const name = await A.el('.vstub h1').innerText()
    assert.equal(name, await B.el('.vstub h1').innerText())
    assert.equal((await A.seat()).replace('A', 'B'), await B.seat())
    await A.v('mail')
    await A.v('send')
    await A.v('keepLetter')
    await A.el('dialog[open]').waitFor({ state: 'hidden' })
    await B.v('mail')
    assert.equal(await B.el('[data-v=read]').count(), 0)
    await B.closeModal()
    await A.reload()
    await A.hit('nav [data-do=passport]')
    await A.v('revisit')
    await A.d('portrait')
    await A.el('.duo-proof').waitFor()
    console.log('Link exchange, private letters, saved photo passed')
    if (await A.el('meta[name=oa-station]').count()) {
      await A.go()
      await A.d('start')
      await A.d('live')
      await A.d('pickA')
      await A.d('create')
      const invite = await A.link()
      await B.go(invite)
      await B.d('claim')
      await B.d('change', 2)
      await B.el('.duo-content small').filter({ hasText: 'R2' }).waitFor()
      await B.reload()
      await B.d('start')
      await B.d('resume')
      await B.el('.duo-content small').filter({ hasText: 'R2' }).waitFor()
      await A.d('confirm')
      await B.d('change', 1)
      await A.el('.duo-content small').filter({ hasText: 'R3' }).waitFor()
      await B.d('confirm')
      await A.d('confirm')
      await B.d('boardB')
      await A.d('boardA')
      assert.equal((await A.seat()).replace('A', 'B'), await B.seat())
      assert.equal(await A.el('.vstub h1').innerText(), await B.el('.vstub h1').innerText())
      console.log('Realtime room passed')
    }
  }
  assert.deepEqual(problems, [])
} finally {
  await browser.close()
}
