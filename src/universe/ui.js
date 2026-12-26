import { escape as e } from '../voyage/ui.js'
import { icon } from '../ui.js'
const paths = {
  galaxy:
    'M12 12c0-1 1-2 3-2 6 0 5 9-1 10C7 22 2 16 3 10M12 12c0 1-1 2-3 2-6 0-5-9 1-10 7-2 12 4 11 10',
  chart: 'M7 5h14M7 12h14M7 19h14M3 5h.1M3 12h.1M3 19h.1',
  orbit:
    'M4 14Q2 17 4 19T15 15 21 6Q20 4 16 6M12 6a6 6 0 1 0 0 12 6 6 0 1 0 0-12M6 3v4M4 5h4M19 17v4M17 19h4',
  lens: 'M11 4a7 7 0 1 0 0 14 7 7 0 1 0 0-14M16 16l5 5',
  zoomIn: 'M5 12h14M12 5v14',
  zoomOut: 'M5 12h14',
  focus: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6',
  heart: 'M12 20C9 17 3 13 3 8a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 5-6 9-9 12Z',
  grow: 'M12 21v-8C12 5 17 4 21 3c0 7-2 11-9 11M12 17Q3 17 3 8Q11 8 12 17',
  time: 'M3.5 9A9 9 0 1 1 4 16M3 3v6h6M12 7v5l3 2',
  orbitfilm: 'M3 5h18v14H3ZM7 5v14M17 5v14M3 10h4m10 0h4M3 14h4m10 0h4',
  award: 'M12 2a7 7 0 1 0 0 14 7 7 0 1 0 0-14M8 15l-1 7 5-3 5 3-1-7M12 6v6M9 9h6',
  calendar:
    'M3 6Q3 5 5 5h14q2 0 2 2v11q0 2-2 2H5q-2 0-2-2ZM7 3v4m10-4v4M3 10h18M8 15h.2M12 15h.2M16 15h.2',
  frame: 'M5 3h14v18H5ZM5 14l4-4 6 6M12 13l3-3 4 4M14 7h.2',
  next: 'm9 5 7 7-7 7',
  prev: 'm15 5-7 7 7 7',
  audio: 'M3 10v4M7 6v12M12 3v18M17 7v10M21 10v4',
  stopped: 'M4 9v6h4l5 4V5L8 9zM17 9l5 6m0-6-5 6',
  play: 'M7 4v16l12-8z',
  pause: 'M8 4v16M16 4v16',
  rotate: 'M2 12q0-5 10-5t10 5-10 5H9M12 13l-4 4 4 4M3 14l-1-2',
  rocket:
    'M8 14C9 7 14 3 21 3c0 7-4 12-11 13zM9 10l-5 1-2 4 6-1M14 15l-1 5-4 2 1-6M6 17l-3 4M16 8l.1-.1',
  share: 'M8 8H4v13h16V8h-4M12 14V2m-4 4 4-4 4 4',
}
export const I = (name) =>
  paths[name]
    ? `<svg class="ico ui-${name}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
    : icon(name)
export const b = (name, label, style = '', id = '', attrs = '') =>
  `<button type="button" data-u="${name}" data-key="${e(id)}" class="${style}" ${attrs}>${label}</button>`
export const iconButton = (name, ico, label, id = '', attrs = '') =>
  b(name, I(ico), 'u-icon', id, `title="${e(label)}" aria-label="${e(label)}" ${attrs}`)
export const compact = (name, ico, label, id = '', attrs = '') =>
  b(
    name,
    I(ico) + `<span>${e(label)}</span>`,
    'u-compact',
    id,
    `title="${e(label)}" aria-label="${e(label)}" ${attrs}`,
  )
export const showDate = (at, t) =>
  new Intl.DateTimeFormat(t('zh-CN', 'en-GB'), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(at))
export const applyName = (k, t) =>
  t(
    ...{
      beacon: ['点亮灯塔', 'Light a beacon'],
      garden: ['种一片花海', 'Grow a meadow'],
      ferry: ['开通渡船', 'Launch a ferry'],
      aurora: ['唤醒极光', 'Wake the aurora'],
      festival: ['放飞天灯', 'Release lanterns'],
      comet: ['迎来流星雨', 'Call a meteor shower'],
    }[k],
  )
export const titleName = (k, t) =>
  t(
    ...{
      beacon: ['灯塔', 'Beacon'],
      garden: ['花海', 'Meadow'],
      ferry: ['渡船', 'Ferry'],
      aurora: ['极光', 'Aurora'],
      festival: ['天灯', 'Lanterns'],
      comet: ['流星雨', 'Meteor shower'],
    }[k],
  )
export const btnBack = (t, op = 'atlas', label = t('我的宇宙', 'My universe'), id = '') =>
  b(op, I('back') + label, 'u-back', id)
export const num = (n) => String(n).padStart(2, '0')
export const $ = (s) => document.querySelector(s)
export const isStill = () =>
  document.documentElement.classList.contains('still') ||
  matchMedia('(prefers-reduced-motion: reduce)').matches
