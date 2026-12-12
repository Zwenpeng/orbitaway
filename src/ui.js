import { art } from './assets.js'
const paths = {
  bookmark: '<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1Z"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7M3 18l6-7m6 0 6 7"/>',
  moon: '<path d="M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12ZM18 2v7m-3.5-3.5h7M12 8v3m-1.5-1.5h3"/>',
  reset: '<path d="M4 4v6h6m-6 0a8.5 8.5 0 1 1 1 7"/>',
  remove: '<path d="M3 6h18M8 6V3h8v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',
  globe:
    '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/><path d="M2.5 12h19"/>',
  book: '<rect x="4" y="2" width="16" height="20" rx="2"/><circle cx="12" cy="10" r="4"/><path d="M8 10h8M12 6q3 4 0 8-3-4 0-8M9 18h6"/>',
  planet: '<circle cx="12" cy="12" r="8"/><path d="M4.2 11q-4 4-3 6c2 3 24-6 22-10q-1-1-5 0"/>',
  pen: '<path d="m3 21 5-1L21 7a2 2 0 0 0-4-4L4 16zM14 6l4 4"/>',
  arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  back: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
  refresh: '<path d="M21 4v6h-6M3 20v-6h6M4 9a8.5 8.5 0 0 1 16-2l1 3M3 14l1 3a8.5 8.5 0 0 0 16-2"/>',
  die: '<rect x="4" y="4" width="16" height="16" rx="3" transform="rotate(-12 12 12)"/><path d="M7.8 9h.2m4 3h.2m4 3h.2" stroke-width="3"/>',
  save: '<path d="M12 3v12m-5-5 5 5 5-5M3 15v4q0 2 2 2h14q2 0 2-2v-4"/>',
  pair: '<path d="M2 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2m0-16a4 4 0 0 1 0 7m1 3q5 .5 5 6"/><circle cx="9" cy="7" r="4"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  star: '<path d="M12 0Q13 11 24 12 13 13 12 24 11 13 0 12 11 11 12 0" fill="currentColor" stroke="none"/>',
  plane:
    '<path fill="currentColor" stroke="none" d="M21.6 2.4c-.9-.9-2.8-.2-4 1L13 8 3.3 6 1.5 7.8l8.1 4.1-4.5 5-3.3-.6-1.1 1.1 4 2 2 4 1.1-1.1-.6-3.3 5-4.5 4.1 8.1 1.8-1.8-2-9.7 4.6-4.6c1.2-1.2 1.8-3.2.9-4.1Z"/>',
  ticket: '<path d="M2 5h20v5a2 2 0 0 0 0 4v5H2v-5a2 2 0 0 0 0-4ZM15 5v2m0 4v2m0 4v2"/>',
  github:
    '<path fill="currentColor" stroke="none" d="M12 .7a11.5 11.5 0 0 0-3.64 22.41c.57.1.78-.24.78-.55v-2.15c-3.2.7-3.87-1.36-3.87-1.36-.52-1.32-1.28-1.67-1.28-1.67-1.05-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.7 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.23-1.27-5.23-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.04 0 0 .96-.3 3.16 1.18a11 11 0 0 1 5.76 0c2.2-1.48 3.16-1.18 3.16-1.18.63 1.58.23 2.75.12 3.04a4.45 4.45 0 0 1 1.18 3.09c0 4.42-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.15c0 .31.2.66.79.55A11.5 11.5 0 0 0 12 .7Z"/>',
}
export const icon = (name) =>
  '<svg class="ico ' +
  name +
  '" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
  paths[name] +
  '</svg>'

export function seal(label = 'ORBITAWAY • SPACE TRAVEL •') {
  return `<svg class="seal" aria-hidden="true" viewBox="0 0 116 116" fill="none" stroke="currentColor">
    <defs><path id="round" d="M58 58m-43 0a43 43 0 1 1 86 0a43 43 0 1 1-86 0"/></defs>
    <circle cx="58" cy="58" r="55" stroke-width="2.8"/><circle cx="58" cy="58" r="39" stroke-width="1.6"/>
    <text stroke="none" fill="currentColor" font-family="Mono,monospace" font-size="11" letter-spacing="2.5"><textPath href="#round" textLength="268">${label}</textPath></text>
    <g transform="rotate(-20 58 58)"><circle cx="58" cy="58" r="21" stroke-width="2.5"/><ellipse cx="58" cy="59" rx="34" ry="7" stroke-width="2.5"/><path d="M38 57h40M44 66h28M49 71h18" stroke-width="2.6"/><path d="M30 33v13m-6-6h12m47 33v10m-5-5h10" stroke-width="2"/></g>
  </svg>`
}
export const picture = (i) =>
  `<div aria-hidden="true" class="scenery"><svg viewBox="${(i % 3) * 512 + 4} ${(Math.floor(i / 3) * 1024) / 3 + 4} 504 333" preserveAspectRatio="xMidYMid slice"><image href="${art.atlas}" width="1536" height="1024"/></svg></div>`

export const tags = {
  zh: [
    '又要加班了',
    '消息回不完',
    '好想睡觉',
    '论文写不完',
    '有点想家',
    '工资又没了',
    '未来好迷茫',
    '今天气炸了',
    '每天都一样',
  ],
  en: [
    'Working late again',
    'Too many pings',
    'Need a nap',
    'Thesis due',
    'Homesick',
    'Rent went up',
    'Feeling lost',
    'So angry',
    'Same old routine',
  ],
}
