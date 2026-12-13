import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome' })
try {
  const context = await browser.newContext({ offline: true, locale: 'zh-CN' })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.error(msg.text().slice(0, 140))
  })
  const external = []
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) external.push(r.url())
  })
  await page.goto(pathToFileURL('output/OrbitAway.html').href)
  page.setDefaultTimeout(5000)
  await page.locator('textarea').fill('论文还有好多没写')
  await page.locator('[data-v="mode"][data-n="1"]').click()
  await page.locator('form .primary').click()
  assert.match(await page.locator('.codes').textContent(), /TBD/)
  const pending = page.waitForEvent('download')
  await page.locator('[data-do="save"]').click()
  assert.match((await pending).suggestedFilename(), /TBD.+png/)
  await page.locator('[data-do="share"]').click()
  assert.match(
    await page.locator('#share-url').inputValue(),
    /^https:\/\/zwenpeng.github.io\/orbitaway\/#join\/TBD\//,
  )
  await page.locator('[data-do="close"]').click()
  await page.locator('[data-do="keep"]').click()
  await page.locator('[data-swap="0"]').click()
  await page.locator('[data-do="postcard"]').click()
  await page.locator('#mail-body').fill('给你寄来一封离线的信。')
  const letter = page.waitForEvent('download')
  await page.locator('#mail-save').click()
  assert.match((await letter).suggestedFilename(), /TBD-postcard\.png/)
  await page.locator('[data-do="close"]').click()
  await page.locator('[data-do="lounge"]').click()
  await page.locator('[data-lounge="start"]').click()
  await page.locator('[data-lounge="pause"]').click()
  assert.equal(await page.locator('.lounge-session').getAttribute('data-state'), 'paused')
  await page.locator('[data-do="close"]').click()
  await page.locator('nav [data-do="passport"]').click()
  assert.equal(await page.locator('[data-reopen]').count(), 1)
  assert.deepEqual(external, [])
  assert.deepEqual(errors, [])
  console.log('Offline file passed on a disconnected browser')
} finally {
  await browser.close()
}
