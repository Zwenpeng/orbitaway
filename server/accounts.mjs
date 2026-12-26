import { mediaStore } from './media.mjs'
import { randomInt, randomUUID } from 'node:crypto'
import { hash, token, requireThat as ok } from './rooms.mjs'
import { checked, empty } from '../src/duo/sync.js'

export function accounts(
  db,
  { env = process.env, now = Date.now, request = fetch, media = false } = {},
) {
  const files = mediaStore(db, { enabled: media, now })
  const email = !!(env.RESEND_API_KEY && env.ORBITAWAY_MAIL_FROM)
  const github = !!(env.ORBITAWAY_GITHUB_ID && env.ORBITAWAY_GITHUB_SECRET)
  const challenges = new Map(),
    cool = new Map()
  db.exec(
    'CREATE TABLE IF NOT EXISTS vault (id TEXT PRIMARY KEY,identity TEXT UNIQUE,rev INTEGER,changed INTEGER,content TEXT,removed TEXT); CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY,owner TEXT,expires INTEGER); CREATE TABLE IF NOT EXISTS delivery_keys (owner TEXT PRIMARY KEY,material TEXT NOT NULL)',
  )
  function purge() {
    db.prepare('DELETE FROM sessions WHERE expires<=?').run(now())
    for (const [k, v] of challenges) if (v.until <= now()) challenges.delete(k)
    for (const [k, v] of cool) if (v <= now()) cool.delete(k)
  }
  async function send(url, opts) {
    const response = await request(url, {
      ...opts,
      signal: AbortSignal.timeout(12000),
      redirect: 'error',
    })
    ok(response.ok, 'provider')
    return response.json()
  }
  const json = { 'content-type': 'application/json', accept: 'application/json' }
  async function start(b, origin) {
    const id = token(),
      until = now() + 600000
    if (b.method === 'github') {
      ok(github)
      const verifier = token(),
        state = token(),
        redirect_uri = origin + '/oauth/github'
      challenges.set(id, { until, verifier, state, redirect_uri })
      return {
        id,
        url:
          'https://github.com/login/oauth/authorize?' +
          new URLSearchParams({
            client_id: env.ORBITAWAY_GITHUB_ID,
            redirect_uri,
            state,
            code_challenge: hash(verifier),
            code_challenge_method: 'S256',
          }),
      }
    }
    ok(b.method === 'email' && email && typeof b.address === 'string')
    const address = b.address.trim().toLowerCase()
    ok(address.length <= 254 && /^[a-z0-9_.+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(address))
    const identity = 'email:' + hash(address)
    ok(!cool.has(identity) && cool.size < 10, 'busy')
    cool.set(identity, now() + 60000)
    const code = String(randomInt(10000000, 100000000))
    await send('https://api.resend.com/emails', {
      method: 'POST',
      headers: { ...json, Authorization: 'Bearer ' + env.RESEND_API_KEY },
      body: JSON.stringify({
        from: env.ORBITAWAY_MAIL_FROM,
        to: [address],
        subject: 'OrbitAway · 验证码',
        text: 'OrbitAway · ' + code + ' · 10 分钟内有效 / expires in 10 minutes.',
      }),
    })
    challenges.set(id, { until, identity, code: hash(code), tries: 0 })
    return { id }
  }
  async function verify(b) {
    if (b.method === 'key') {
      ok(typeof b.key === 'string' && /^OA-[a-f0-9]{64}$/.test(b.key), 'denied')
      return 'key:' + hash(b.key)
    }
    const c = challenges.get(b.id)
    ok(c && c.until > now(), 'expired')
    if (b.method === 'email') {
      ok(c.identity && typeof b.code === 'string')
      if (++c.tries >= 5) challenges.delete(b.id)
      ok(c.code === hash(b.code), 'denied')
      challenges.delete(b.id)
      return c.identity
    }
    ok(
      b.method === 'github' && c.verifier && c.state === b.state && typeof b.code === 'string',
      'denied',
    )
    challenges.delete(b.id)
    const data = await send('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: json,
      body: JSON.stringify({
        client_id: env.ORBITAWAY_GITHUB_ID,
        client_secret: env.ORBITAWAY_GITHUB_SECRET,
        code: b.code,
        redirect_uri: c.redirect_uri,
        code_verifier: c.verifier,
      }),
    })
    ok(data.access_token, 'denied')
    const user = await send('https://api.github.com/user', {
      headers: {
        accept: 'application/vnd.github+json',
        Authorization: 'Bearer ' + data.access_token,
        'User-Agent': 'OrbitAway',
      },
    })
    ok(Number.isSafeInteger(user.id), 'denied')
    return 'github:' + hash(String(user.id))
  }
  async function run(op, b, key, origin) {
    purge()
    if (op === 'options') return { email, github }
    if (op === 'start') return start(b, origin)
    if (op === 'login') {
      ok(b.agreed === true)
      const identity = await verify(b)
      let id = db.prepare('SELECT id FROM vault WHERE identity=?').get(identity)?.id
      if (!id) {
        ok(b.method !== 'key' || b.create === true, 'denied')
        id = randomUUID()
        db.prepare('INSERT INTO vault VALUES(?,?,0,?,?,?)').run(
          id,
          identity,
          now(),
          JSON.stringify(empty()),
          '[]',
        )
      }
      const secret = token()
      db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(hash(secret), id, now() + 86400000)
      db.prepare('INSERT OR IGNORE INTO delivery_keys VALUES(?,?)').run(id, token())
      const queue = db.prepare('SELECT material FROM delivery_keys WHERE owner=?').get(id).material
      return { secret, id, queue }
    }
    ok(typeof key === 'string', 'expired')
    const digest = hash(key)
    const x = db
      .prepare(
        'SELECT v.* FROM vault v JOIN sessions s ON v.id=s.owner WHERE s.token=? AND s.expires>?',
      )
      .get(digest, now())
    ok(x, 'expired')
    if (op === 'checkupload') {
      files.preflight(x.id, b.mime, b.bytes)
      return { ok: true }
    }
    if (op === 'upload') return files.save(x.id, b.mime, b.file)
    if (op === 'download') return files.read(x.id, b.id)
    if (op === 'unfile') return files.remove(x.id, b.id)
    const removed = JSON.parse(x.removed),
      data = checked(JSON.parse(x.content))
    if (op === 'read')
      return {
        id: x.id,
        rev: x.rev,
        changed: x.changed,
        data,
        removed,
        media: files.list(x.id),
        devices: db.prepare('SELECT count(*) AS n FROM sessions WHERE owner=?').get(x.id).n,
      }
    if (op === 'logout') {
      db.prepare('DELETE FROM sessions WHERE token=?').run(digest)
      return { ok: true }
    }
    if (op === 'revoke') {
      db.prepare('DELETE FROM sessions WHERE owner=? AND token<>?').run(x.id, digest)
      return { ok: true }
    }
    if (op === 'erase') {
      ok((await verify(b)) === x.identity, 'denied')
      ok(
        db.prepare('SELECT owner FROM sessions WHERE token=?').get(digest)?.owner === x.id,
        'expired',
      )
      db.exec('BEGIN IMMEDIATE')
      try {
        db.prepare('DELETE FROM sessions WHERE owner=?').run(x.id)
        files.erase(x.id)
        db.prepare('DELETE FROM delivery_keys WHERE owner=?').run(x.id)
        db.prepare('DELETE FROM vault WHERE id=?').run(x.id)
        db.exec('COMMIT')
      } catch (e) {
        db.exec('ROLLBACK')
        throw e
      }
      return { erased: true }
    }
    ok(op === 'write' && b.owner === x.id)
    ok(x.rev === b.rev, 'stale')
    if (data.trips.some((t) => t.orbit) || data.reports.length)
      ok(Array.isArray(b.data?.reports), 'stale')
    const next = checked(b.data)
    ok(!next.reports.some((r) => removed.includes('report:' + r.id)), 'stale')
    for (const record of data.reports)
      if (!next.reports.some((r) => r.id === record.id)) removed.push('report:' + record.id)
    ok(!next.trips.some((t) => removed.includes(t.uid)), 'stale')
    for (const trip of data.trips)
      if (!next.trips.some((t) => t.uid === trip.uid)) removed.push(trip.uid)
    const packed = JSON.stringify(next)
    ok(Buffer.byteLength(packed) < 6 * 1024 * 1024, 'large')
    ok(
      db
        .prepare('UPDATE vault SET rev=rev+1,changed=?,content=?,removed=? WHERE id=? AND rev=?')
        .run(now(), packed, JSON.stringify(removed), x.id, b.rev).changes === 1,
      'stale',
    )
    return { rev: x.rev + 1 }
  }
  return { run, purge }
}
