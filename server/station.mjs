import { FILE_BYTES, types } from './media.mjs'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { rooms, requireThat as ok } from './rooms.mjs'
import { accounts } from './accounts.mjs'

export function station(
  port,
  origin = '',
  file = process.env.ORBITAWAY_DB || '.orbitaway/data.sqlite',
) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true })
  const db = new DatabaseSync(file)
  db.exec('PRAGMA secure_delete=ON; PRAGMA busy_timeout=3000')
  const room = rooms(db),
    account = accounts(db, {
      media:
        process.env.ORBITAWAY_MEDIA === undefined ? !origin : process.env.ORBITAWAY_MEDIA === '1',
    })
  const clients = new Map()
  const sweep = setInterval(() => {
    room.purge()
    account.purge()
    clients.clear()
  }, 60000)
  sweep.unref()
  return async (req, res) => {
    function reply(status, body) {
      if (res.destroyed) return
      res.writeHead(status, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      })
      res.end(JSON.stringify(body))
    }
    try {
      const expected = origin || 'http://' + req.headers.host
      ok(origin || ['localhost:' + port, '127.0.0.1:' + port].includes(req.headers.host), 'denied')
      ok(
        req.method === 'POST' &&
          req.headers.origin === expected &&
          req.headers['x-orbitaway'] === '2' &&
          (req.url === '/station/account/upload'
            ? types.includes(req.headers['content-type'])
            : req.headers['content-type'] === 'application/json'),
        'denied',
      )
      const match = /^\/station\/(room|account)\/([a-z]+)$/.exec(req.url)
      ok(match)
      const [, type, op] = match
      const bucket =
        req.socket.remoteAddress +
        (['start', 'create', 'login'].includes(op) ? 'limited' : 'regular')
      const count = (clients.get(bucket) || 0) + 1
      clients.set(bucket, count)
      ok(count <= (bucket.endsWith('limited') ? 35 : 900), 'busy')
      const key = req.headers['x-seat']
      if (type === 'account' && op === 'upload') {
        const mime = req.headers['content-type'],
          bytes = Number(req.headers['content-length'])
        await account.run('checkupload', { mime, bytes }, key, expected)
        const parts = []
        let read = 0
        for await (const block of req) {
          read += block.length
          ok(read <= FILE_BYTES && read <= bytes, 'large')
          parts.push(block)
        }
        ok(read === bytes)
        return reply(
          200,
          await account.run('upload', { file: Buffer.concat(parts), mime }, key, expected),
        )
      }
      const limit = type === 'account' && op === 'write' ? 6500000 : 4096
      let text = ''
      req.setEncoding('utf8')
      for await (const part of req) {
        text += part
        ok(text.length <= limit, 'large')
      }
      const body = JSON.parse(text)
      const result = await (type === 'room' ? room : account).run(op, body, key, expected)
      if (type === 'account' && op === 'download') {
        const ext = result.mime.split('/')[1]
        res.writeHead(200, {
          'Content-Type': result.mime,
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'no-store',
          'Content-Length': result.body.byteLength,
          'Content-Disposition': 'attachment; filename="OrbitAway.' + ext + '"',
          'Content-Security-Policy': "default-src 'none'; sandbox",
          'Cross-Origin-Resource-Policy': 'same-origin',
        })
        res.end(result.body)
        return
      }
      reply(200, result)
    } catch (err) {
      const status = {
        invalid: 400,
        expired: 401,
        denied: 403,
        gone: 410,
        stale: 409,
        taken: 409,
        locked: 409,
        busy: 429,
        provider: 502,
        large: 413,
      }
      const error = Object.hasOwn(status, err.message) ? err.message : 'invalid'
      reply(status[error], { error })
    }
  }
}
