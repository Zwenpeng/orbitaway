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
  assert.deepEqual(external, [])
  assert.deepEqual(errors, [])
  console.log('Offline file passed on a disconnected browser')
} finally {
  await browser.close()
}
