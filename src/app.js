import { details } from './voyage/world.js'
import { studio } from './voyage/studio.js'
import { art, site } from './assets.js'
import model from './model.js'
import { worlds } from './worlds.js'
import { plan, manifest, invitation, readInvitation, radio, swapStop, dailyTrip } from './flight.js'
import { icon as I, picture, seal, tags } from './ui.js'
import { exportPass } from './poster.js'
import { services, compose, download } from './desk.js'
import { isPassportKey, passport, ticketKey } from './passport.js'
import { openLounge } from './lounge.js'
import qrcode from './qrcode.mjs'

const $ = (sel) => document.querySelector(sel)
const app = $('#app')
const modal = $('#modal')
const params = new URLSearchParams(location.search)
let lang =
  params.get('lang') === 'zh' ||
  (params.get('lang') !== 'en' && navigator.language.startsWith('zh'))
    ? 'zh'
    : 'en'
const t = (zh, en) => (lang === 'zh' ? zh : en)
const wallet = passport()
const saved = wallet.state

function bookmarkText() {
  return (
    I('bookmark') + (wallet.has(trip) ? t('已收藏', 'Bookmarked') : t('收藏此票', 'Bookmark pass'))
  )
}

function refreshCounts() {
  const nav = $('nav [data-do="passport"]')
  nav.querySelector('b')?.remove()
  if (saved.stamps.length) {
    const badge = document.createElement('b')
    badge.textContent = saved.stamps.length
    nav.append(badge)
  }
  const count = $('#stamp-count')
  if (count) count.textContent = saved.stamps.length
  const btn = $('[data-do="keep"]')
  if (btn) {
    btn.innerHTML = bookmarkText()
    btn.setAttribute('aria-pressed', String(wallet.has(trip)))
  }
}

window.addEventListener('storage', ({ key }) => {
  if (!isPassportKey(key)) return
  wallet.refresh()
  refreshCounts()
  if (modal.open && modal.classList.contains('passport')) openPassport(true)
})

let text = '',
  trip = null,
  used = [],
  suggestion = 0,
  board = 0
let invite = readInvitation(location.hash)
const seed = () => crypto.getRandomValues(new Uint32Array(1))[0]
const github = 'https://github.com/Zwenpeng/orbitaway'
let timeout
function toast(message) {
  clearTimeout(timeout)
  $('#toast').textContent = message
  $('#toast').classList.add('visible')
  timeout = setTimeout(() => $('#toast').classList.remove('visible'), 3200)
}
const voyage = studio({
  t,
  locale: () => lang,
  show,
  modal,
  wallet,
  toast,
  seed,
  github,
  refresh: refreshCounts,
  passport: openPassport,
  render,
  current: () => trip,
  home: () => {
    text = ''
    actions.home()
  },
  open: (next, revisit) => {
    if (revisit) text = ''
    modal.close()
    clearHash()
    trip = next
    render()
  },
})
function brand() {
  return `<button class="brand" data-do="home" aria-label="OrbitAway · ${t('首页', 'Home')}"><img src="${art.logo}" alt=""><b>${t('请假宇宙', 'OrbitAway')}</b><span>${t('OrbitAway', '请假宇宙')}</span></button>`
}
function header() {
  return `<header>${brand()}<nav>
  <button data-do="atlas" title="${t('星球图鉴', 'Destinations')}" aria-label="${t('星球图鉴', 'Destinations')}">${I('planet')}<span>${t('星球图鉴', 'Destinations')}</span></button>
  <button data-do="passport" title="${t('星际护照', 'Passport')}" aria-label="${t('星际护照', 'Passport')}">${I('book')}<span>${t('星际护照', 'Passport')}</span>${saved.stamps.length ? '<b>' + saved.stamps.length + '</b>' : ''}</button>
  ${voyage.universe.nav()}${voyage.nav()}<i></i><button data-do="lang" aria-label="${t('Switch to English', '切换到中文')}">${I('globe')}${t('EN', '中文')}</button>
  <a href="${github}" target="_blank" rel="noopener noreferrer" aria-label="GitHub">${I('github')}</a>
  </nav></header>`
}
function card(w) {
  return `<button class="route" data-flight="${w.i}">${picture(w.i)}
    <span><small>${t(w.code + ' &nbsp; / &nbsp; ' + w.en[0].toUpperCase(), 'EAR &nbsp; → &nbsp; ' + w.code)}</small>
    <strong>${w[lang][0]}</strong><em>${w[lang][1]}</em></span>${I('arrow')}</button>`
}
function counter() {
  return `<main class="home">
    <div class="hero">
      <section class="intro">
        <p class="kicker"><i></i> INTERSTELLAR TRAVEL AGENCY ${I('star')}</p>
        <h1>${t('向地球<br><span>请个假。</span>', 'Take a break<br><span>from Earth.</span>')}
        <svg class="loop" viewBox="0 0 150 100" aria-hidden="true">
        <path d="M4 91C42 99 98 47 61 38C35 32 35 91 98 49L119 33" stroke="currentColor" stroke-dasharray="5 6" stroke-width="2.2" fill="none" stroke-linecap="round"/>
        <g transform="translate(110,1) scale(1.5)" fill="currentColor">${I('plane').replace('<svg ', '<svg width="24" height="24" ')}</g></svg></h1>
        <p class="subtitle">${t('如果地球暂时容不下你的烦恼，那就为你创造一颗新的星球。', 'If your worries feel too big for Earth, let’s make you a planet of your own.')}</p>
        <form id="checkin">${voyage.tabs()}
          <div class="entry"><textarea id="worry" aria-label="${t('你的烦心事', 'Your worry')}" maxlength="160" spellcheck="false" autocomplete="off" placeholder="${t('今天发生了什么？说说看……', 'My boss just scheduled another 5 pm meeting…')}"></textarea>
          <div><button type="button" data-do="shuffle">${I('die')}${t('随机烦恼', 'Surprise me')}</button><small id="count">${text.length} / 160</small></div></div>
          <div class="suggestions">${[0, 2, 3].map((i) => `<button type="button" data-sample="${i}">${tags[lang][i]}</button>`).join('')}</div>
          <button class="primary" type="submit">${I('plane')}${voyage.classic() ? t('签发我的登机牌', 'Get my boarding pass') : t('为我创造一颗星球', 'Create my planet')}${I('arrow')}</button>
          <div class="private">${I('lock')}${t('默认本地生成，收藏后可在「我的宇宙」重访', 'Local by default. Revisit saved planets in My universe.')}</div>
        </form>
      </section>
      <figure><div class="art"><img src="${art.cover}" alt="${t('一只猫宇航员坐在红色行李箱旁，仰望橙色星球。', 'A space cat and its red suitcase look out across a distant ocean.')}"></div>
      <figcaption><span>${I('star')} ORBITAWAY &nbsp; / &nbsp; VOYAGE 3.5</span><span>EARTH &nbsp; → &nbsp; ∞</span></figcaption>
      <div class="postmark">${seal()}</div></figure>
    </div>
    ${voyage.duo.hero()}
    ${services(t, true)}
    <section class="board">
      <div class="sectiontitle">${I('ticket')}<h2>${t('今日航班', 'Departures')}</h2><small>${t('DEPARTURES', 'FROM EARTH')}</small><i></i>
        <button data-do="board">${I('refresh')}${t('换一批', 'Next flights')}</button>
      </div>
      <div class="routes">${[0, 1, 2].map((n) => card(worlds[[0, 2, 4, 1, 3, 5, 6, 7, 8][(board + n) % 9]])).join('')}</div>
    </section>
  </main>`
}
function bar(id) {
  return `<div aria-hidden="true" class="barcode">${Array.from(id.repeat(5), (c, i) => '<i style="flex:' + (1 + ((c.charCodeAt(0) + i) % 4)) + ';margin-right:' + (i % 3 === 0 ? 3 : 1) + 'px"></i>').join('')}</div>`
}
function pass(d) {
  const row = [
    [t('航班', 'Flight'), d.flight],
    [t('登机口', 'Gate'), d.gate],
    [t('座位', 'Seat'), d.seat],
    [t('星际时', 'Local time'), d.boarding],
  ]
  return `<div class="pass" style="--accent:${d.color}">
    ${picture(d.i)}
    <div class="ticketmain">
      <div class="tickethead"><b><img src="${art.logo}" alt="">OrbitAway</b><small>BOARDING PASS</small></div>
      <div class="codes"><div>EAR<span>${t('地球', 'Earth')}</span></div><i></i>${I('plane')}<i></i><div>${d.code}<span>${d.name}</span></div></div>
      <div class="facts">${row.map(([label, val]) => `<div><span>${label}</span><b>${val}</b></div>`).join('')}</div>
    </div><div class="stub">${seal('CLEARED • TO • LEAVE • EARTH •')}${bar(d.id)}<small>OA / ${d.id}</small></div></div>`
}
function result() {
  if (trip.world) return voyage.page(trip)
  const d = manifest(trip, lang)
  const mode =
    trip.seat === 'B'
      ? t('同行票 · 已入座', 'Travel buddy · Seat claimed')
      : trip.daily
        ? t('今日盲航', 'Flight of the day')
        : trip.surprise
          ? t('惊喜航班', 'Mystery flight')
          : t('已签发', 'Cleared for takeoff')
  const status =
    trip.seat === 'B'
      ? t(
          '你和朋友分别坐在 ' + d.seat + ' 和 ' + d.neighbor + '。',
          'You and your friend have seats ' + d.seat + ' and ' + d.neighbor + '.',
        )
      : radio(text, lang, d)
  return `<main class="result">
    <div class="resultnav"><button data-do="home">${I('back')}${t('回到地球', 'Back to Earth')}</button><small>${mode}</small><button data-do="keep" aria-pressed="${wallet.has(trip)}">${bookmarkText()}</button></div>
    <h1>${t('下一站，', 'Next stop, ')}<span>${d.name}${t('。', '.')}</span></h1>
    <p class="dispatch">${status}</p>
    ${pass(d)}
    <div class="actions"><button class="primary" data-do="save">${I('save')}${t('保存登机牌和攻略', 'Save pass & guide')}</button>
    ${trip.seat === 'A' ? `<button class="secondary" data-do="share">${I('pair')}${t('约朋友坐邻座', 'Invite a seatmate')}</button>` : ''}
    <button class="plain" data-do="reroute">${I('refresh')}${t('换个星球', 'Fly elsewhere')}</button></div>
    ${services(t)}
    <div class="sectiontitle">${I('planet')}<h2>${t('一日旅行攻略', 'Your day away')}</h2><small>FIELD GUIDE</small><i></i></div>
    <div class="stops">${d.stops.map((stop, j) => `<article><b>${I('star')} ${['09:00', '14:00', '19:30'][j]}</b><button data-swap="${j}"></button><p aria-live="polite">${stop}</p></article>`).join('')}</div>
    <div class="edit-note" ${d.swap ? '' : 'hidden'}>${t('行程已调整。旧邀请不变，需要同行时请重新分享。', 'The old invite still shows the previous plan. Share again for this version.')}<button data-do="restore">${I('reset')}${t('恢复原行程', 'Reset stops')}</button></div>
    <div class="customs"><div><b>${t('当地规定', 'Local law')}</b>${d.law}</div><div><b>${t('返程纪念品', 'Take home')}</b>${d.gift}</div></div>
    <button class="stamped" data-do="passport">${I('book')}${t('查看护照', 'Open passport')} · <span id="stamp-count">${saved.stamps.length}</span>/9 ${I('arrow')}</button>
  </main>`
}
function render(scroll = true) {
  voyage.cleanup()
  document.documentElement.lang = t('zh-CN', 'en')
  document.title = t('请假宇宙 · OrbitAway — 向地球请个假', 'OrbitAway · Take a break from Earth')
  app.innerHTML =
    header() +
    (trip ? result() : counter()) +
    `<footer><span>© ORBITAWAY &nbsp; ✦ &nbsp; ${t('虚构航班，仅供娱乐', 'FICTIONAL FLIGHTS ONLY')}</span>
      <div><a href="${site}watch.html" target="_blank" rel="noopener noreferrer">▶ ${t('观看短片', 'Short film (中文)')} · 01:05</a>
      <button data-do="about">${t('关于本次航行', 'About the flight')}</button></div></footer>`
  if (!trip) $('#worry').value = text
  else if (trip.world) voyage.draw()
  else editItinerary(trip, false)
  voyage.universe.update()
  if (scroll) window.scrollTo(0, 0)
}
function show(title, body, style = '') {
  modal.dispatchEvent(new Event('oa:replace'))
  modal.className = style
  modal.innerHTML = `<div class="modalbar"><h2 id="dialog-title">${title}</h2><button data-do="close" aria-label="${t('关闭', 'Close')}">${I('close')}</button></div>${body}`
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
function showInvite() {
  const d = manifest(invite, lang)
  show(
    t('朋友给你留了一个邻座', 'A friend saved you a seat'),
    `${picture(d.i)}<h3>${d.name} · ${d.flight}</h3>
    <p>${d.tag} ${t('朋友在 ' + d.neighbor + '，你的座位是 ' + d.seat + '。', 'Your friend is in ' + d.neighbor + '. You get ' + d.seat + '.')}</p>
    <button class="primary" data-do="claim">${I('ticket')}${t('领取同行登机牌', 'Claim my seat')}</button>`,
    'join',
  )
}
function openPassport(preserve = false) {
  const before = preserve === true ? modal.scrollTop : 0
  const { stamps, stars, tickets, persistent } = saved
  const rows = tickets
    .map((ticket) => {
      const d = manifest(ticket, lang)
      return `<li><button data-reopen="${ticketKey(ticket)}">${picture(d.i)}
      <span><strong>${d.name}</strong><small>${d.flight} · ${d.seat} · ${d.id}</small></span>${I('arrow')}</button>
      <button data-forget="${ticketKey(ticket)}" aria-label="${t('取消收藏', 'Remove bookmark')} ${d.flight} ${d.seat}">${I('remove')}</button></li>`
    })
    .join('')
  show(
    t('我的星际护照', 'My passport') + ' · ' + stamps.length + '/9',
    `${voyage.collection()}<div class="achievements"><span>★ ${t('休息星章', 'Rest stars')} ${stars.length}/9</span><span>${stars.length === 9 ? t('九星领航员', 'Star navigator') : t('完成一次休息，为星球点亮星章', 'Finish a break to light up a planet')}</span></div>
    <div class="collection">${worlds
      .map(
        (
          w,
        ) => `<button style="--accent:${w.color}" data-flight="${w.i}" ${stamps.includes(w.code) ? '' : 'disabled'}>
    <b>${I('star')}${w.code}${I('star')}${stars.includes(w.code) ? '<i aria-label="' + t('已获得休息星章', 'Rest star earned') + '">★</i>' : ''}</b>${w[lang][0]}</button>`,
      )
      .join('')}</div>
    <section class="keeps"><h3>${I('bookmark')}${t('收藏的登机牌', 'Saved passes')} · ${tickets.length}</h3>
    ${rows ? '<ul>' + rows + '</ul>' : '<p>' + t('点亮的印章可以重游。要找回原航班和行程，请在票面上方点“收藏此票”。', 'Pick a stamp to fly again. Bookmark a pass to keep its exact seat and stops.') + '</p>'}</section>
    <div class="manage"><span>${persistent ? t('仅在此浏览器保存', 'Saved in this browser only') : t('存储不可用，仅本页有效', 'Session only. Storage unavailable.')}</span>
    ${stamps.length + stars.length + tickets.length + voyage.count() ? '<button data-do="clear">' + t('清空护照', 'Clear passport') + '</button>' : ''}</div>`,
    'passport',
  )
  modal.scrollTop = before
}
function setText(value) {
  text = value
  $('#worry').value = text
  $('#count').textContent = text.length + ' / 160'
}
function clearHash() {
  if (location.hash) history.replaceState(null, '', location.pathname + location.search)
  invite = null
}
function issue(next, keepModal = false) {
  if (modal.open && !keepModal) modal.close()
  clearHash()
  trip = next
  used.push(next.i)
  const code = worlds[next.i].code
  wallet.visit(code)
  render()
}
function share() {
  const url =
    (location.protocol === 'file:' ? site : location.origin + location.pathname) + invitation(trip)
  const d = manifest(trip, lang)
  show(
    t('给朋友留个座', 'Save a seat'),
    `<p>${t('把链接发给朋友。打开后，朋友可以领取同一航班的 ' + d.neighbor + ' 座登机牌。', 'Send this link to a friend to claim seat ' + d.neighbor + ' on your flight.')}</p>
    <div id="live-qr"></div>
    <div class="postcard-copy" id="share-copy"></div>
    <input aria-label="URL" id="share-url" readonly>
    <p class="fine">${I('lock')}${t('二维码和链接包含目的地、票号和行程选项。任何人都能领票。', 'Anyone with this link or QR can claim a seat. It carries a destination, ticket ID and stop choices.')}</p>
    <button class="primary" data-do="copy">${t('复制邀请函和链接', 'Copy invite & link')}</button>
    <button class="linkonly" data-do="linkonly">${t('仅复制链接', 'Copy just the link')}</button>`,
  )
  const qr = qrcode(0, 'M')
  qr.addData(site + invitation(trip))
  qr.make()
  $('#live-qr').innerHTML = qr.createSvgTag({
    cellSize: 4,
    margin: 16,
    scalable: true,
    alt: t('扫码领取邻座', 'Scan for the next seat'),
  })
  $('#share-url').value = url
  $('#share-copy').textContent = t(
    '本人已向地球请假，正在' +
      d.name +
      '度假。' +
      d.tag +
      ' 给你留了 ' +
      d.neighbor +
      ' 座，一起走吗？',
    'Out of office, off Earth. I’m visiting ' +
      d.name +
      '. ' +
      d.tag +
      ' Saved you seat ' +
      d.neighbor +
      '. Coming?',
  )
}
function launch() {
  if (!text.trim()) {
    $('#worry').focus()
    toast(t('写一句烦恼，或者挑一个下面的例子。', 'Write a worry or pick an example below.'))
    return
  }
  used = []
  const next = plan(text, model, seed())
  if (!voyage.classic()) return voyage.launch(next.i, text)
  issue(next)
}
function editItinerary(updated, persist = true) {
  const kept = wallet.has(trip)
  trip = updated
  if (kept && persist) wallet.keep(trip)
  const d = manifest(trip, lang)
  document.querySelectorAll('.stops article').forEach((article, n) => {
    const changed = Boolean(d.swap & (1 << n))
    const btn = article.querySelector('button')
    btn.innerHTML =
      I(changed ? 'reset' : 'refresh') + (changed ? t('换回来', 'Undo') : t('换一个', 'Swap'))
    btn.setAttribute('aria-pressed', String(changed))
    btn.setAttribute(
      'aria-label',
      (changed ? t('恢复行程', 'Undo edit') : t('替换行程', 'Swap activity')) +
        ' ' +
        ['09:00', '14:00', '19:30'][n],
    )
    const p = article.querySelector('p')
    if (p.textContent !== d.stops[n]) p.textContent = d.stops[n]
  })
  $('.edit-note').hidden = !d.swap
}
function activity(kind) {
  if (!trip) {
    show(
      kind === 'lounge'
        ? t('想去哪里歇一会儿？', 'Where will you take a break?')
        : t('想从哪里寄出？', 'Where are you writing from?'),
      `<div class="picker">${worlds.map((w) => `<button data-activity="${kind}" data-place="${w.i}">${picture(w.i)}<span>${w[lang][0]}</span></button>`).join('')}</div>`,
      'choose',
    )
    return
  }
  if (trip.world) return compose({ d: details(trip), lang: trip.locale, t, show })
  const d = manifest(trip, lang)
  if (kind === 'lounge') {
    openLounge({ d, lang, show, onComplete: () => wallet.rest(d.code) })
  } else compose({ d, lang, t, show })
}
const actions = {
  daily() {
    used = []
    text = ''
    issue(dailyTrip())
  },
  lounge() {
    activity('lounge')
  },
  postcard() {
    activity('postcard')
  },
  restore() {
    editItinerary({ ...trip, swap: 0 })
  },
  keep() {
    const removing = wallet.has(trip)
    if (removing) wallet.forget(trip)
    else wallet.keep(trip)
    refreshCounts()
    toast(
      removing
        ? t('已取消收藏', 'Bookmark removed')
        : !saved.persistent
          ? t('本次访问期间保留', 'Saved for this session only')
          : t('已收藏，修改行程也会同步保存', 'Saved to your passport with future edits'),
    )
  },
  close: () => modal.close(),
  home() {
    trip = null
    used = []
    clearHash()
    render()
  },
  lang() {
    const old = tags[lang].indexOf(text)
    lang = t('en', 'zh')
    if (old >= 0) text = tags[lang][old]
    history.replaceState(null, '', '?lang=' + lang + location.hash)
    render(false)
  },
  board() {
    board = (board + 3) % 9
    $('.routes').innerHTML = [0, 1, 2]
      .map((n) => card(worlds[[0, 2, 4, 1, 3, 5, 6, 7, 8][board + n]]))
      .join('')
  },
  shuffle() {
    suggestion = (suggestion + 1 + (seed() % 8)) % 9
    if (tags[lang][suggestion] === text) suggestion = (suggestion + 1) % 9
    setText(tags[lang][suggestion])
  },
  atlas() {
    show(
      t('星球图鉴', 'Destinations'),
      '<div class="atlas">' + worlds.map(card).join('') + '</div>',
      'wide',
    )
  },
  passport: openPassport,
  clear() {
    show(
      t('清空护照？', 'Clear passport?'),
      `<p>${t('将清除本机星球、信件、记忆、年度手记、回访、印章和收藏的登机牌。未备份内容无法找回。账号副本另行处理。', 'Removes local planets, letters, memories, year notes, returns, stamps and passes. Unbacked data is lost. Account copies remain.')}</p><button class="primary" data-do="erase">${t('确认清空', 'Clear stamps')}</button>`,
    )
  },
  async erase() {
    await voyage.clear()
    wallet.clear()
    refreshCounts()
    openPassport()
  },
  claim() {
    text = ''
    used = []
    issue(invite)
  },
  reroute() {
    if (used.length >= worlds.length) used = [trip.i]
    issue(plan(text, model, seed(), used))
  },
  share,
  linkonly() {
    return actions.copy(null, true)
  },
  async copy(btn, only = false) {
    const input = $('#share-url')
    input.select()
    try {
      await navigator.clipboard.writeText(
        (only ? '' : $('#share-copy').textContent + '\n') + input.value,
      )
      modal.close()
      toast(t('已复制同行链接', 'Invitation copied'))
    } catch {
      input.focus()
      input.select()
      $('.fine').textContent = t(
        '链接已选中，请长按或按 Ctrl+C 复制。',
        'Long press or use Ctrl+C to copy the selected link.',
      )
    }
  },
  async save(el) {
    const label = el.innerHTML
    el.disabled = true
    el.textContent = t('正在印制…', 'Printing…')
    try {
      const d = manifest(trip, lang)
      const blob = await exportPass(d, lang)
      download(blob, 'OrbitAway-' + d.code + '-' + d.seat + '.png')
    } catch (err) {
      console.error(err)
      toast(t('印制失败，请重新加载后再试。', 'Printing failed. Reload and try again.'))
    } finally {
      el.disabled = false
      el.innerHTML = label
    }
  },
  about() {
    show(
      t('关于请假宇宙', 'About OrbitAway'),
      `<p>${t('这是一家虚构的星际旅行社。我们用 ' + model.rows + ' 条中英文短句训练了一个小型分类模型，在你的浏览器里匹配九颗星球，再从写好的故事中组合行程。没有明显线索时，塔台会派出惊喜航班。', 'A fictional travel agency. A small classifier trained on ' + model.rows + ' English and Chinese phrases picks a planet in your browser. Your trip combines written scenes. Weak signals get a mystery flight.')}</p>
    <p>${t('专属星球默认在本地组合故事和绘制场景。本机版可另选模型，逐次确认发送内容。护照保存在本浏览器，可在档案里备份。作品可能包含个人细节，请先预览。只有经典主票的二维码可以领取同行票。明信片会印上你填写的内容，关闭后不保留草稿。同行票是虚构纪念品，可以重复领取。', 'Personal planets use local stories and procedural art by default. Confirm each optional model request. Inspect your work for personal details. Classic passes can issue companion seats. Back up browser data from your profile. Postcards print what you enter. Drafts are discarded on close. Companion passes are fictional and reusable.')}</p>
    <a href="${github}" target="_blank" rel="noopener noreferrer">${I('github')} ${t('在 GitHub 查看源码', 'Explore on GitHub')} ${I('arrow')}</a>`,
    )
  },
}
document.addEventListener('click', (e) => {
  const btn = e.target.closest('button')
  if (!btn || btn.disabled) return
  const { do: action, sample, flight, swap, activity: kind, place, reopen, forget } = btn.dataset
  if (kind) {
    text = ''
    used = []
    issue({ i: Number(place), seed: seed(), seat: 'A' }, true)
    activity(kind)
    return
  }
  if (swap !== undefined) editItinerary(swapStop(trip, Number(swap)))
  if (reopen || forget) {
    const item = saved.tickets.find((ticket) => ticketKey(ticket) === (reopen || forget))
    if (!item) return openPassport()
    if (reopen) {
      text = ''
      used = []
      issue({ ...item })
    } else {
      wallet.forget(item)
      refreshCounts()
      openPassport(true)
    }
  }
  if (sample !== undefined) setText(tags[lang][Number(sample)])
  if (flight !== undefined) {
    text = ''
    used = []
    issue({ i: Number(flight), seed: seed(), seat: 'A' })
  }
  if (action) Promise.resolve(actions[action](btn)).catch(voyage.universe.error)
})
app.addEventListener('input', (e) => {
  if (e.target.id === 'worry') {
    text = e.target.value
    $('#count').textContent = text.length + ' / 160'
  }
})
app.addEventListener('keydown', (e) => {
  if (e.target.id === 'worry' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault()
    launch()
  }
})
app.addEventListener('submit', (e) => {
  e.preventDefault()
  launch()
})
modal.addEventListener('click', (e) => {
  if (e.target === modal) {
    const r = modal.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      modal.close()
  }
})
modal.addEventListener('close', () => {
  if (modal.open) return
  if (invite) clearHash()
  modal.replaceChildren()
})
function followLink() {
  if (voyage.duo.follow() || voyage.universe.follow()) return
  invite = readInvitation(location.hash)
  if (invite) return showInvite()
  if (location.hash === '#daily') return actions.daily()
  if (location.hash === '#postcard' || location.hash === '#lounge') {
    const kind = location.hash.slice(1)
    clearHash()
    activity(kind)
  } else if (modal.classList.contains('join')) modal.close()
}
window.addEventListener('hashchange', followLink)
render()
followLink()
