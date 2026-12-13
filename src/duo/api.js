export const online = !!document.querySelector('meta[name="oa-station"]')
export async function api(path, body = {}, secret = '') {
  const result = await fetch('/station/' + path, {
    method: 'POST',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json', 'X-OrbitAway': '2', 'X-Seat': secret },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(18000),
  })
  const data = await result.json()
  if (!result.ok) throw Error(data.error || 'network')
  return data
}
