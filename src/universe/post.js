import { escape as e, cat } from '../voyage/ui.js'
import { details } from '../voyage/world.js'
import { logOf, localDay, prose, validDay, MAX_MAIL } from './journal.js'
import { I, b, btnBack, $, showDate, num } from './ui.js'

const zone = (delay = 0) => {
  const now = new Date()
  now.setDate(now.getDate() + delay)
  return localDay(now)
}

export function postOffice(ctx) {
  const { t, panel, change, latest, desk, selected, select, announce } = ctx
  const trips = () => desk.library.state.trips
  const boxes = () =>
    trips()
      .flatMap((x) => logOf(x).mail.map((m) => ({ x, m })))
      .sort((a, b) => a.m.day.localeCompare(b.m.day))
  const ready = ({ m }) => m.day <= zone()
  const options = () =>
    trips()
      .map(
        (x) =>
          `<option value="${x.uid}" ${x.uid === selected() ? 'selected' : ''}>${e(x.world.name)}　/　${details(x).flight}</option>`,
      )
      .join('')
  let rev, note, letter, dest
  function post() {
    note = undefined
    const all = boxes(),
      waiting = all.filter((v) => !ready(v)),
      delivered = all.filter(ready).reverse()
    const fresh = delivered.filter((x) => !x.m.opened).length
    const saved = trips().filter((x) => x.letters.length)
    function section(label, data) {
      return data.length
        ? `<div class="u-post-row"><strong>${label}</strong><small>${num(data.length)}</small></div>${data
            .map(
              ({ x, m }) => `<div class="u-envelope ${m.opened ? 'opened' : ''}">
        ${b('openSeal', I(ready({ m }) ? 'mail' : 'lock') + `<span>${e(x.world.name)}<small>${m.day}　·　${!ready({ m }) ? t('封存中', 'Sealed') : m.opened ? t('已拆阅', 'Opened') : t('等你拆信', 'New letter')}</small></span>`, '', m.id)}
        ${b('withdraw', I('remove'), 'vlink', m.id, `aria-label="${t('删除时光信', 'Delete time letter')} ${m.day}"`)}
      </div>`,
            )
            .join('')}`
        : ''
    }
    panel(
      t('时光邮局', 'Time post'),
      `
      ${btnBack(t)}
      <div class="u-letter-head">
        <div><small>ORBITAWAY　/　POST</small>
        <h3>${fresh ? t('有 ' + fresh + ' 封信到了。', fresh + ' waiting to be opened.') : t('寄给以后的你。', 'To a future you.')}</h3></div>${cat()}
      </div>
      ${b('write', I('pen') + t('写一封时光信', 'Write a time letter'), 'primary')}
      <p class="u-hint">${t('按设备当地日期解锁。到期后打开请假宇宙收信，无邮件推送。', 'Opens on your device’s local date. Return here to collect it. No email is sent.')}</p>
      ${section(t('收件箱', 'Arrived'), delivered)}${section(t('航行中', 'In transit'), waiting)}
      ${saved.length ? `<div class="u-post-row"><strong>${t('已收藏的平行宇宙来信', 'Saved parallel mail')}</strong></div>${saved.map((x) => b('originalMail', `<span>${e(x.world.name)}</span> ${x.letters.length} ${I('next')}`, 'u-original', x.uid)).join('')}` : ''}`,
    )
  }
  function write() {
    const x = latest()
    rev = logOf(x).rev
    panel(
      t('写一封时光信', 'Write to the future'),
      `<div class="u-form">
      ${btnBack(t, 'post', t('回邮局', 'Post office'))}
      <label>${t('从哪颗星球寄出', 'Send from')}<select id="u-origin">${options()}</select></label>
      <label>${t('写给那天的自己', 'Dear future me')}<textarea id="u-letter" rows="5" maxlength="600" autocomplete="off" placeholder="${t('希望你还记得，那天在' + e(x.world.landmarks[1]) + '……', 'I hope you still remember…')}">${e(note?.text || '')}</textarea></label>
      <label>${t('开启日期', 'Open on')}<input id="u-date" type="date" min="${zone()}" max="9999-12-31" value="${note?.day || zone(7)}"></label>
      <div class="u-row">${[t('今天', 'Today'), t('一周后', 'In a week'), t('30 天后', '30 days'), t('一年后', 'In a year')].map((v, i) => b('when', v, 'vlink', i)).join('')}</div>
      <p>${t('日期封存只控制界面展示。浏览器数据与备份中的信件是明文，共用设备请谨慎。', 'The date controls display. Letters are plain text in browser storage and backups. Take care on shared devices.')}</p>
      ${b('sealPreview', t('核对邮戳', 'Review letter') + I('arrow'), 'primary')}</div>`,
    )
    $('#u-origin').onchange = () => {
      const x = desk.find($('#u-origin').value)
      rev = logOf(x).rev
      $('#u-letter').placeholder = t(
        '希望你还记得，那天在' + x.world.landmarks[1] + '……',
        'I hope you still remember…',
      )
    }
  }
  const mailpaper = (x, m) => `<div class="airmail u-writing">
    <small>${e(x.world.name)}　/　${m.day}</small><p>${e(m.text)}</p>
    <strong>— ${t('来自', 'From')} ${showDate(m.at, t)}</strong></div>`
  function read(id) {
    const record = boxes().find((x) => x.m.id === id)
    if (!record) throw Error('conflict')
    select(record.x.uid)
    rev = logOf(latest()).rev
    return record
  }
  function delivered(x, m) {
    panel(
      t('时光来信', 'A letter through time'),
      `${mailpaper(x, m)}
      <div class="u-row">${btnBack(t, 'post', t('回邮局', 'Inbox'))}${b('history', t('去看这颗星', 'Visit this planet') + ' ↗', 'vlink') + b('withdraw', t('删除', 'Delete'), 'u-danger', m.id)}</div>`,
    )
  }
  return {
    post,
    write,
    originalMail(uid) {
      select(uid)
      ctx.land()
      ctx.readSaved()
    },
    when(i) {
      if (i === '3') {
        const now = new Date()
        now.setFullYear(now.getFullYear() + 1)
        $('#u-date').value = localDay(now)
      } else $('#u-date').value = zone([0, 7, 30][i])
    },
    sealPreview() {
      const id = $('#u-origin').value
      const x = desk.find(id)
      if (!x) throw Error('conflict')
      if (logOf(x).mail.length >= MAX_MAIL) throw Error('full')
      select(id)
      note = {
        text: prose($('#u-letter').value, 600),
        day: validDay($('#u-date').value),
        at: Date.now(),
      }
      if (note.day < zone()) throw Error('invalid')
      panel(
        t('核对邮戳', 'Check postmark'),
        `${mailpaper(x, note)}
        <div class="u-row">${btnBack(t, 'write', t('继续写', 'Edit'))}
        ${b('seal', I('mail') + t('确认封存', 'Seal letter'), 'primary')}</div>`,
      )
    },
    async seal() {
      await change({ type: 'write', ...note }, rev)
      post()
      announce(t('已贴上时光邮票', 'Postmarked'))
    },
    async openSeal(id) {
      const { x, m } = read(id)
      if (m.day > zone()) {
        panel(
          t('还在航行中', 'Still in transit'),
          `<div class="u-sealed">${I('lock')}<small>${m.day}</small><strong>${e(x.world.name)}</strong></div>
          <p>${t('在这一天或之后，回到这里拆信。', 'Return on or after this date to open it.')}</p>${btnBack(t, 'post', t('回邮局', 'Back to post'))}`,
        )
        return
      }
      if (!m.opened) await change({ type: 'open', id }, rev)
      delivered(x, m)
    },
    withdraw(id) {
      const { x, m } = read(id)
      letter = id
      dest = x.uid
      panel(
        t('删除时光信？', 'Delete letter?'),
        `<p>${e(x.world.name)} · ${m.day}<br>${t('删除后将无法在这里找回。', 'This cannot be undone here.')}</p>
        <div class="u-row">${b('post', t('取消', 'Cancel'), 'vbtn')}${b('dropSeal', t('确认删除', 'Delete letter'), 'primary')}</div>`,
      )
    },
    async dropSeal() {
      if (selected() !== dest) throw Error('conflict')
      await change({ type: 'delete', field: 'mail', id: letter }, rev)
      post()
    },
  }
}
