import { icon as I } from './ui.js'
import { drawPostcard } from './postcard.js'

// Tiny printed emblems for the departures counter.
const badges = {
  daily: `<g transform="rotate(-13 44 33)">
  <path d="M5 16Q5 11 10 11H78V24Q64 33 78 41V54H5V42Q18 32 5 25Z" fill="#192f51"/>
  <path d="M60 14V52" stroke="#fff6db" stroke-width="2" stroke-dasharray="4 4"/>
  <path d="M15 19h14M17 23h9M42 45h11" stroke="#ffd79a" stroke-width="2"/>
  <circle cx="37" cy="33" r="11" fill="#ff9450"/><ellipse cx="37" cy="33" rx="20" ry="4.4" fill="none" stroke="#ffe2a6" stroke-width="2.5" transform="rotate(-20 37 33)"/>
  <path d="M49 8l2 7 6 2-6 2-2 7-2-7-6-2 6-2Z" fill="#fff1af"/></g>`,
  lounge: `<rect x="12" y="5" width="56" height="56" rx="23" fill="#1f5469" transform="rotate(-8 40 33)"/>
  <circle cx="37" cy="31" r="17" fill="#ffd69a"/><circle cx="44" cy="24" r="16" fill="#1f5469"/>
  <path d="M51 11l2 8 6 2-6 2-2 8-2-8-7-2 7-2ZM31 12l1.5 5 4.5 1-4.5 1-1.5 5-1.5-5-4.5-1 4.5-1Z" fill="#fffbe6"/>
  <path d="M23 51q1-10 11-7 6-14 17-6 13-12 18 5 9-1 10 8z" fill="#f5bf85"/>
  <path d="M3 54q1-9 12-7 6-11 15-1 13-12 17 4 10-2 11 4" fill="#fff6dd" stroke="#317784" stroke-width="2"/>`,
  postcard: `<g transform="rotate(10 43 32)">
  <rect x="7" y="12" width="67" height="45" rx="3" fill="#fff8e4" stroke="#ac3824" stroke-width="2"/>
  <path d="M11 15h59m-59 39h59" stroke="#e7522c" stroke-width="4" stroke-dasharray="5 7"/>
  <path d="M12 23h20M12 29h24m-24 6h19M12 41h13" stroke="#a69877" stroke-width="2"/>
  <rect x="45" y="19" width="22" height="27" fill="#e98b50" stroke="#fff9da" stroke-width="3" stroke-dasharray="2 2"/>
  <circle cx="58" cy="27" r="5" fill="#fff8cc"/><path d="M46 44V37l7-6 6 7 4-4 4 4v6" fill="#26486a"/>
  <circle cx="44" cy="40" r="10" fill="none" stroke="#142746" stroke-width="1.5"/></g>`,
}
export function services(t, home = false) {
  const items = [
    [
      'daily',
      t('今日盲航', 'Flight of the day'),
      t('每天一趟，拆开才知道', 'A surprise every day'),
    ],
    [
      'lounge',
      t('星际休息舱', 'Take a break'),
      t('听着星球的声音，歇 1 至 5 分钟', 'One to five minutes of quiet'),
    ],
    [
      'postcard',
      t('写张明信片', 'Write a postcard'),
      t('给想带走的人留句话', 'A little note from space'),
    ],
  ]
  return `<div class="services ${home ? 'services-home' : 'services-trip'}">${items
    .slice(home ? 0 : 1)
    .map(
      ([action, title, subtitle]) =>
        `<button type="button" aria-label="${title}" data-do="${action}" class="service-${action}">
      <svg aria-hidden="true" viewBox="0 0 84 66">${badges[action]}</svg>
      <span><strong>${title}</strong><em>${subtitle}</em></span>${I('arrow')}</button>`,
    )
    .join('')}</div>`
}

const mail = [
  [
    '我偷了一小片下班的晚霞，寄给还没合上电脑的你。',
    'Sending you a slice of sunset. Close the laptop and come see it.',
  ],
  [
    '这张卡不用回复。岛上没有信号，只有海浪刚好在鼓掌。',
    'No reply needed. All I hear here is the sea applauding.',
  ],
  [
    '我在月亮的背面，给你预留了一朵刚晒好太阳的枕头。',
    'Your pillow is warming in the sun on the far side of the moon.',
  ],
  [
    '今天先写到这儿。剩下的半页，留给我们在路上捡的故事。',
    'Let’s leave half a page for stories we find along the way.',
  ],
  [
    '鲸鱼经过时我喊了你的名字，这里的海也认识你了。',
    'I told a whale about you. Now the whole sea knows your name.',
  ],
  [
    '月亮刚出炉，最酥的两只角，咱俩一人一只。',
    'The moon is fresh from the oven. One flaky corner each.',
  ],
  [
    '要是走错了路，记得拍照。说不定下次我们就去那里。',
    'If you take a wrong turn, take a photo. Let’s go there next.',
  ],
  [
    '你的那份坏心情已经装瓶了。等你来，我们一起摇匀，开盖！',
    'I bottled the bad day. Come over and we’ll pop the cap together.',
  ],
  [
    '我找到了一周的第八天。那天下午，你有没有空？',
    'I found an eighth day in the week. Are you free that afternoon?',
  ],
]

export function download(blob, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60000)
}

export function compose({ d, lang, t, show }) {
  const samples = [
    d.world ? d.gift : mail[d.i][lang === 'zh' ? 0 : 1],
    d.radio,
    t(
      '等你忙完，我们就出发。目的地是' + d.name + '，行李只带好奇心。',
      'Meet me at ' + d.name + '. Pack a little curiosity.',
    ),
  ]
  show(
    t('写张星际明信片', 'Write a postcard'),
    `<div class="mail-layout">
      <canvas width="1200" height="900" aria-label="${t('明信片预览', 'Postcard preview')}"></canvas>
      <div class="mail-fields">
        <div class="mail-names">
          <label>${t('寄给', 'To')}<input id="mail-to" autocomplete="off" spellcheck="false" maxlength="16"></label>
          <label>${t('署名', 'From')}<input id="mail-from" autocomplete="off" spellcheck="false" maxlength="16"></label>
        </div>
        <label>${t('想说的话', 'Message')}<textarea id="mail-body" rows="4" autocomplete="off" spellcheck="false" maxlength="70"></textarea></label>
        <div class="mail-tools"><button id="mail-inspire">${I('refresh')}${t('换句话', 'Another idea')}</button><small id="mail-count"></small></div>
        <p id="mail-notice" aria-live="polite"></p>
        <button class="primary" id="mail-save" disabled>${I('save')}${t('保存明信片', 'Save postcard')}</button>
        <button id="mail-share" hidden>${I('mail')}${t('分享图片', 'Share image')}</button>
      </div>
    </div>`,
    'mail-editor',
  )
  const modal = document.getElementById('modal')
  const $ = (s) => modal.querySelector(s)
  const canvas = $('canvas'),
    to = $('#mail-to'),
    from = $('#mail-from'),
    body = $('#mail-body')
  const save = $('#mail-save'),
    share = $('#mail-share'),
    notice = $('#mail-notice')
  const name = 'OrbitAway-' + d.code + '-postcard.png'
  const description = t(
    '姓名和留言会印在图片上，仅在本次编辑时保留。',
    'Names and message appear on the image. Drafts are not saved.',
  )
  let version = 0,
    choice = 0,
    image,
    timer
  function preview() {
    const current = ++version
    clearTimeout(timer)
    save.disabled = true
    share.hidden = true
    notice.textContent = description
    $('#mail-count').textContent = body.value.length + ' / 70'
    timer = setTimeout(async () => {
      try {
        await drawPostcard(canvas, d, lang, { to: to.value, from: from.value, message: body.value })
        if (version !== current || !canvas.isConnected) return
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
        if (!blob) throw Error('PNG encoding failed')
        if (version !== current || !canvas.isConnected) return
        image = blob
        save.disabled = false
        if (
          window.File &&
          navigator.share &&
          navigator.canShare?.({ files: [new File([image], name, { type: 'image/png' })] })
        )
          share.hidden = false
      } catch {
        if (version === current)
          notice.textContent = t(
            '预览失败，请修改文字重试。',
            'Preview failed. Edit your message to retry.',
          )
      }
    }, 80)
  }
  save.onclick = () => download(image, name)
  share.onclick = async () => {
    try {
      await navigator.share({ files: [new File([image], name, { type: 'image/png' })] })
    } catch (e) {
      if (e.name !== 'AbortError')
        notice.textContent = t(
          '无法使用系统分享，请先保存图片。',
          'Share unavailable. Save the image instead.',
        )
    }
  }
  const sample = () => {
    body.value = samples[choice].slice(0, 70)
    preview()
  }
  $('#mail-inspire').onclick = () => {
    choice = (choice + 1) % samples.length
    sample()
  }
  for (const field of [to, from, body]) field.oninput = preview
  to.value = t('地球上的你', 'You, on Earth')
  from.value = t('远方的我', 'Me, in orbit')
  sample()
  modal.addEventListener(
    'close',
    () => {
      version++
      clearTimeout(timer)
      image = null
    },
    { once: true },
  )
}
