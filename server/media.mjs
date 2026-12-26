// Private, manually selected downloads only. No public or signed asset URLs.
import { createHash, randomUUID } from 'node:crypto'
import { requireThat as ok } from './rooms.mjs'
const unit = 1024 * 1024
export const FILE_BYTES = 16 * unit
export const types = ['image/png', 'image/gif', 'video/mp4', 'video/webm']
function detected(b) {
  if (!Buffer.isBuffer(b) || b.byteLength < 16) return null
  if (
    b.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) &&
    b.toString('latin1', 12, 16) === 'IHDR'
  )
    return 'image/png'
  if (['GIF87a', 'GIF89a'].includes(b.toString('latin1', 0, 6))) return 'image/gif'
  if (b.toString('latin1', 4, 8) === 'ftyp') return 'video/mp4'
  if (b.readUInt32BE(0) === 0x1a45dfa3 && b.subarray(0, 256).includes('webm')) return 'video/webm'
  return null
}
export function mediaStore(db, { enabled = false, now = Date.now, allowance = 64 * unit } = {}) {
  db.exec(
    'CREATE TABLE IF NOT EXISTS souvenirs(id TEXT PRIMARY KEY,owner TEXT NOT NULL,created INTEGER,mime TEXT,digest TEXT,body BLOB,UNIQUE(owner,digest));',
  )
  function list(owner) {
    const items = db
      .prepare(
        'SELECT id,mime,created,length(body) AS bytes FROM souvenirs WHERE owner=? ORDER BY created DESC',
      )
      .all(owner)
    return {
      items,
      limit: FILE_BYTES,
      quota: allowance,
      enabled,
      used: items.reduce((n, row) => n + row.bytes, 0),
    }
  }
  function preflight(owner, mime, size) {
    ok(enabled, 'denied')
    ok(types.includes(mime))
    ok(Number.isSafeInteger(size) && size > 0 && size <= FILE_BYTES, 'large')
    ok(owner, 'expired')
  }
  function save(owner, type, content) {
    preflight(owner, type, content?.byteLength)
    ok(detected(content) === type)
    const digest = createHash('sha256').update(content).digest('hex')
    const old = db.prepare('SELECT id FROM souvenirs WHERE owner=? AND digest=?').get(owner, digest)
    if (old) return { id: old.id, duplicate: true }
    const { used, items } = list(owner)
    ok(used + content.byteLength <= allowance && items.length < 100, 'large')
    const id = randomUUID()
    db.prepare('INSERT INTO souvenirs VALUES(?,?,?,?,?,?)').run(
      id,
      owner,
      now(),
      type,
      digest,
      content,
    )
    return { id, duplicate: false }
  }
  function read(owner, id) {
    ok(typeof id === 'string' && id.length === 36)
    const row = db.prepare('SELECT mime,body FROM souvenirs WHERE owner=? AND id=?').get(owner, id)
    ok(row, 'gone')
    return row
  }
  function remove(owner, id) {
    ok(typeof id === 'string' && id.length === 36)
    ok(
      db.prepare('DELETE FROM souvenirs WHERE owner=? AND id=?').run(owner, id).changes === 1,
      'gone',
    )
    return { ok: true }
  }
  const erase = (owner) => db.prepare('DELETE FROM souvenirs WHERE owner=?').run(owner)
  return { list, preflight, save, read, remove, erase }
}
