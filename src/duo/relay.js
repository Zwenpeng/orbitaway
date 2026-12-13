import { check, number, one } from '../voyage/world.js'
import { makePlanet } from './planet.js'

const enc = new TextEncoder()
const algorithm = { name: 'ECDSA', namedCurve: 'P-256' }
const signer = { name: 'ECDSA', hash: 'SHA-256' }
const pack = (bytes) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')
const unpack = (s) =>
  Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (x) => x.charCodeAt(0))
const idPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/
export function parsePass(raw) {
  const parts = raw.split('.')
  const [id, created, lang, pick, publicKey, option, friend, signature] = parts
  check(
    [5, 7, 8].includes(parts.length) &&
      idPattern.test(id) &&
      /^\d{13}$/.test(created) &&
      /^[0-3]$/.test(pick) &&
      /^[\w-]{87}$/.test(publicKey),
  )
  if (parts.length > 5) check(/^[0-3]$/.test(option) && idPattern.test(friend))
  if (parts.length === 8) check(/^[\w-]{86}$/.test(signature))
  if (+created > Date.now() + 300000 || Date.now() >= +created + 86400000) throw Error('gone')
  return {
    id,
    locale: one(lang, ['zh', 'en']),
    a: +pick,
    b: option === undefined ? null : +option,
    created: +created,
    publicKey,
    friend,
    signature,
    raw,
    invite: parts.slice(0, 5).join('.'),
    reply: parts.slice(0, 7).join('.'),
  }
}
// Local IDB transaction arbitrates simultaneous approvals on the inviting browser.
// The P-256 signing key never travels in a link or in a passport backup.
function record(id, edit) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('orbitaway-relay', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('flights')
    req.onerror = () => reject(Error('storage'))
    req.onsuccess = () => {
      const db = req.result,
        tx = db.transaction('flights', 'readwrite'),
        store = tx.objectStore('flights')
      let value, err
      tx.oncomplete = () => {
        db.close()
        resolve(value)
      }
      tx.onabort = () => {
        db.close()
        reject(err || Error('storage'))
      }
      const all = store.openCursor()
      all.onsuccess = () => {
        const cursor = all.result
        if (cursor) {
          if (cursor.value.until <= Date.now()) cursor.delete()
          cursor.continue()
          return
        }
        const get = store.get(id)
        get.onsuccess = () => {
          try {
            value = edit(get.result)
            if (value) store.put(value, id)
            else store.delete(id)
          } catch (e) {
            err = e
            tx.abort()
          }
        }
      }
    }
  })
}
export const forget = (id) => record(id, () => null)
export function clearInvites() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.deleteDatabase('orbitaway-relay')
    req.onsuccess = resolve
    req.onerror = req.onblocked = reject
  })
}
export async function invite(a, locale) {
  const keys = await crypto.subtle.generateKey(algorithm, false, ['sign', 'verify'])
  const created = Date.now(),
    id = crypto.randomUUID()
  const pass = parsePass(
    [
      id,
      created,
      locale,
      number(a, 3),
      pack(await crypto.subtle.exportKey('raw', keys.publicKey)),
    ].join('.'),
  )
  await record(id, () => ({ until: created + 86400000, key: keys.privateKey, invite: pass.invite }))
  return pass
}
export async function respond(pass, b) {
  const friend = crypto.randomUUID()
  const answer = parsePass(pass.invite + '.' + number(b, 3) + '.' + friend)
  await record('B' + pass.id, () => ({ until: pass.created + 86400000, reply: answer.reply }))
  return answer
}
export async function approve(pass) {
  const x = await record(pass.id, (row) => {
    if (!row || row.invite !== pass.invite) throw Error('original')
    if (row.reply && row.reply !== pass.reply) throw Error('taken')
    return { ...row, reply: pass.reply }
  })
  const signature = await crypto.subtle.sign(signer, x.key, enc.encode(pass.reply))
  return parsePass(pass.reply + '.' + pack(signature))
}
export async function redeem(pass) {
  const key = await crypto.subtle.importKey('raw', unpack(pass.publicKey), algorithm, false, [
    'verify',
  ])
  check(await crypto.subtle.verify(signer, key, unpack(pass.signature), enc.encode(pass.reply)))
  const x = await record('B' + pass.id, (row) => row)
  if (x?.reply !== pass.reply) throw Error('original')
  return world(pass)
}
export function world(pass) {
  return makePlanet({ ...pass, seed: parseInt(pass.id.slice(0, 8), 16) })
}
