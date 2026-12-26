// Only an authenticated session for this account receives the wrapping key.
// The deployment operator can read server data. This protects an unattended
// browser profile after sign-out, not a compromised origin.
import { checked } from './sync.js'
const ttl = 7 * 86400000
const bytes = (text) => new TextEncoder().encode(text)
const address = (id) => bytes(location.origin + '|orbitaway.outbox.1|' + id)
async function key(session) {
  const raw = session.queue.replaceAll('-', '+').replaceAll('_', '/')
  return crypto.subtle.importKey(
    'raw',
    Uint8Array.from(atob(raw), (x) => x.charCodeAt(0)),
    'AES-GCM',
    false,
    ['encrypt', 'decrypt'],
  )
}
async function withStore(mode, run) {
  const db = await new Promise((resolve, reject) => {
    const req = indexedDB.open('orbitaway-outbox', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('items', { keyPath: 'owner' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = req.onblocked = () => reject(Error('storage'))
  })
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('items', mode)
      const request = run(tx.objectStore('items'))
      tx.oncomplete = () => resolve(request?.result)
      tx.onabort = () => reject(Error('storage'))
    })
  } finally {
    db.close()
  }
}
export async function savePending(session, item) {
  if (item.owner !== session?.id) throw Error('expired')
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const payload = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: address(item.owner) },
    await key(session),
    bytes(JSON.stringify(item)),
  )
  const record = { owner: item.owner, id: item.id, expires: Date.now() + ttl, iv, payload }
  return withStore('readwrite', (store) => {
    const req = store.get(item.owner)
    req.onsuccess = () => {
      if (req.result && req.result.expires > Date.now() && req.result.id !== item.id)
        store.transaction.abort()
      else store.put(record)
    }
  })
}
export async function readPending(session) {
  const row = await withStore('readwrite', (store) => {
    const req = store.openCursor()
    req.onsuccess = () => {
      const cursor = req.result
      if (!cursor) return
      if (cursor.value.expires <= Date.now()) cursor.delete()
      cursor.continue()
    }
    return store.get(session.id)
  })
  if (!row || row.expires <= Date.now()) return null
  const raw = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: row.iv, additionalData: address(session.id) },
    await key(session),
    row.payload,
  )
  const item = JSON.parse(new TextDecoder().decode(raw))
  if (
    item.owner !== session.id ||
    item.id !== row.id ||
    !Number.isSafeInteger(item.rev) ||
    item.rev < 0
  )
    throw Error('invalid')
  return { id: item.id, owner: item.owner, rev: item.rev, data: checked(item.data) }
}
export async function discardPending(owner, id) {
  if (!owner) return
  return withStore('readwrite', (store) => {
    const req = store.get(owner)
    req.onsuccess = () => {
      if (req.result && (!id || id === req.result.id)) store.delete(owner)
    }
  })
}
export async function clearOutbox() {
  return withStore('readwrite', (store) => store.clear())
}
