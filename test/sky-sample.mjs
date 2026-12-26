// Synthetic fixtures used only by tests. Imported through the public backup UI.
import { makePlanet } from '../src/duo/planet.js'
import { localWorld } from '../src/voyage/local.js'
import { editLog, logOf, localDay } from '../src/universe/journal.js'
import { randomUUID } from 'node:crypto'

export function sample(n = 100, lang = 'zh', legacy = false) {
  const zh = lang === 'zh',
    now = Date.now(),
    trips = []
  for (let j = 0; j < n; j++) {
    let x = makePlanet({
      id: randomUUID(),
      seed: 1234 + Math.imul(j, 73197),
      a: j % 4,
      b: (j + 1) % 4,
      created: now - 86400000 * (j + 1),
      locale: lang,
    })
    if (j % 4 !== 1) {
      x.i = [3, 0, 2, 4, 6, 1, 7, 0, 8][j % 9]
      x.choice = 0
      delete x.pair
      x.source = 'local'
      x.action = zh ? '寄存' : 'Leave it'
      x.world = localWorld(
        x,
        trips.map((y) => y.world.name),
      )
      x.world.scene.rings = j === 0 ? 2 : j % 3
    }
    if (n >= 100 && j === n - 1) x.world.name = zh ? '冰川眠谷星' : 'The Blue Glacier'
    if (!legacy && j % 3 === 0) {
      const edit = (action) => {
        x = editLog(x, logOf(x).rev, action, now - 7000 * (j + 1))
      }
      edit({
        type: 'change',
        kind: ['garden', 'beacon', 'ferry', 'aurora', 'festival', 'comet'][(j / 3) % 6],
      })
      if (j % 6 === 0) edit({ type: 'pin' })
      if (j === 0) {
        edit({ type: 'visit' })
        edit({
          type: 'write',
          text: zh ? '落地给我写信。' : 'Write to me when you land.',
          day: localDay(now),
        })
      }
    }
    trips.push(x)
  }
  return {
    trips,
    format: legacy ? 'orbitaway.v2' : 'orbitaway.v3',
    profile: {
      id: 'DESK123',
      name: zh ? '地球旅人' : 'Traveler',
      avatar: 0,
      galaxy: zh ? '晚风群岛' : 'The Far Shore',
    },
    classic: { stamps: [], stars: [], tickets: [] },
  }
}

export async function restore(page, records) {
  const get = (s) => page.locator(s).first()
  await get('[data-v=profile]').click()
  await get('#file').setInputFiles({
    name: 'orbitaway-test.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(records)),
  })
  await get('#replace-profile').check()
  await get('[data-v=merge]').click()
  await get('.shelf').waitFor()
  await get('[data-do=close]').click()
}
