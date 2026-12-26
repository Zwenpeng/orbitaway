import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const base = process.env.SITE || 'http://127.0.0.1:4186/'
const chrome = await chromium.launch({ channel: process.env.BROWSER || 'chrome' })
const errors = []
try {
  async function open(width) {
    const p = await chrome.newPage({ viewport: { width, height: 850 }, reducedMotion: 'reduce' })
    p.on('pageerror', (err) => errors.push(err.message))
    p.setDefaultTimeout(14000)
    p.el = (s) => p.locator(s).first()
    p.hit = (s) => p.el(s).click()
    p.v = (n) => p.hit('[data-v="' + n + '"]')
    p.a = (n) => p.hit('[data-account="' + n + '"]')
    p.vault = async () => {
      await p.v('profile')
      await p.a('account')
    }
    p.count = async (n) => {
      await p.waitForFunction(
        (n) => document.querySelector('#account-count')?.textContent.includes('星球 ' + n),
        n,
      )
    }
    p.login = async (key) => {
      await p.el('#terms').check()
      if (!key) {
        await p.a('generate')
        key = await p.el('#vault-key').inputValue()
        await p.a('register')
      } else {
        await p.a('key')
        await p.el('#vault-key').fill(key)
        await p.a('login')
      }
      await p.el('#account-count').waitFor()
      return key
    }
    await p.goto(base + '?lang=zh')
    return p
  }
  const a = await open(1240),
    b = await open(365)
  if (!(await a.el('meta[name=oa-station]').count())) {
    await a.v('profile')
    assert.equal(await a.el('[data-account]').count(), 0)
    console.log('No account collection on static site')
  } else {
    await a.hit('[data-sample="3"]')
    await a.hit('form .primary')
    await a.v('pick')
    await a.v('mail')
    await a.v('send')
    await a.v('keepLetter')
    await a.el('dialog[open]').waitFor({ state: 'hidden' })
    await a.vault()
    const key = await a.login()
    await a.count(0)
    await a.a('sync')
    await a.el('#sync-trips').check()
    assert.ok(!(await a.el('#sync-letters').isChecked()))
    await a.a('preview')
    await a.a('refresh')
    await a.count(0)
    await a.a('sync')
    await a.el('#sync-trips').check()
    await a.a('preview')
    await a.context().setOffline(true)
    await a.a('submit')
    await a.el('[data-account=retry]').waitFor()
    await a.context().setOffline(false)
    const box = await a.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const db = indexedDB.open('orbitaway-outbox')
          db.onsuccess = () => {
            const read = db.result.transaction('items').objectStore('items').getAll()
            read.onsuccess = () => {
              db.result.close()
              resolve(
                read.result.map((x) => [
                  x.payload.byteLength,
                  new TextDecoder().decode(x.payload).includes('第十九稿星'),
                ]),
              )
            }
            read.onerror = reject
          }
        }),
    )
    assert.equal(box.length, 1)
    assert.ok(box[0][0] > 200 && !box[0][1])
    await a.reload()
    await a.vault()
    const visitor = await a.login()
    assert.equal(await a.el('[data-account=retry]').count(), 0)
    await a.a('erase')
    await a.el('#terms').check()
    await a.a('key')
    await a.el('#vault-key').fill(visitor)
    await a.a('login')
    await a.el('.vault strong').filter({ hasText: '已注销' }).waitFor()
    await a.hit('[data-do=close]')
    await a.vault()
    await a.login(key)
    await a.a('retry')
    await a.count(1)
    const media = await a.el('[data-account=file]').isVisible()
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+i3uoAAAAASUVORK5CYII=',
      'base64',
    )
    if (media) {
      const chooser = a.waitForEvent('filechooser')
      await a.a('file')
      await (await chooser).setFiles({ name: 'Sample.png', mimeType: 'image/png', buffer: png })
      await a.el('.vault-preview').waitFor()
      await a.a('upload')
      await a.el('[data-account=retrieve]').waitFor()
    }
    await b.vault()
    await b.login(key)
    await b.count(1)
    if (media) {
      const pending = b.waitForEvent('download')
      await b.a('retrieve')
      assert.deepEqual(await readFile(await (await pending).path()), png)
      await b.a('removeFile')
      await b.a('unfile')
      await b.el('.vault-card').waitFor()
      assert.equal(await b.el('[data-account=retrieve]').count(), 0)
    }
    assert.match(await b.el('#account-count').innerText(), /来信 0/)
    await b.a('restore')
    await b.a('take')
    await b.el('.vault-card').waitFor()
    await b.a('logout')
    await b.hit('nav [data-do=passport]')
    await b.v('revisit')
    assert.equal(await b.el('.vstub h1').innerText(), '第十九稿星')
    await b.vault()
    const other = await b.login()
    await b.count(0)
    await b.a('erase')
    await b.el('#terms').check()
    await b.a('key')
    await b.el('#vault-key').fill(other)
    await b.a('login')
    await b.el('.vault strong').filter({ hasText: '已注销' }).waitFor()
    await b.hit('[data-do=close]')
    await b.vault()
    await b.login(key)
    await a.a('revoke')
    await a.waitForFunction(() =>
      document.querySelector('dialog').innerText.includes('有效会话 · 1'),
    )
    await b.a('refresh')
    await b.el('[data-account=account]').waitFor()
    await a.a('remove')
    await a.a('destroy')
    await a.count(0)
    await a.a('sync')
    await a.el('#sync-trips').check()
    await a.a('preview')
    assert.ok((await a.el('dialog').innerText()).includes('已在服务端删除 1'))
    await a.a('refresh')
    await a.a('erase')
    await a.el('#terms').check()
    await a.a('key')
    await a.el('#vault-key').fill(key)
    await a.a('login')
    await a.el('.vault strong').filter({ hasText: '已注销' }).waitFor()
    console.log(
      'Verified manual sync, private letter exclusion, encrypted reload retry, account isolation, revocation and deletion',
    )
  }
  assert.deepEqual(errors, [])
} finally {
  await chrome.close()
}
