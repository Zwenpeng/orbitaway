import { art, site } from './assets.js'
import model from './model.js'
import { worlds } from './worlds.js'
import { plan, manifest, invitation, readInvitation, radio } from './flight.js'
import { icon as I, picture, seal, tags } from './ui.js'
import { exportPass } from './poster.js'

const $ = (sel) => document.querySelector(sel)
const app = $('#app')
const modal = $('#modal')
const params = new URLSearchParams(location.search)
let lang =
  params.get('lang') === 'zh' || (params.get('lang') !== 'en' && navigator.language.startsWith('zh'))
    ? 'zh'
    : 'en'
const t = (zh, en) => (lang === 'zh' ? zh : en)
// A separate key per planet prevents stale tabs from overwriting other visits.
const previousPassport = 'orbitaway.stamps.1'
const stampPrefix = 'orbitaway.stamp.2.'
let stamps = []
function loadPassport() {
  try {
    let previous = []
    try {
      const saved = JSON.parse(localStorage.getItem(previousPassport))
      if (Array.isArray(saved)) previous = saved
    } catch {}
    stamps = worlds
      .map((w) => w.code)
      .filter((code) => previous.includes(code) || localStorage.getItem(stampPrefix + code) === '1')
  } catch {
    // Storage is optional. Keep in-memory stamps in restricted browsers.
  }
}
loadPassport()

function refreshCounts() {
  const nav = $('nav [data-do="passport"]')
  nav.querySelector('b')?.remove()
  if (stamps.length) {
    const badge = document.createElement('b')
    badge.textContent = stamps.length
    nav.append(badge)
  }
  const count = $('#stamp-count')
  if (count) count.textContent = stamps.length
}

window.addEventListener('storage', ({ key }) => {
  if (key !== null && key !== previousPassport && !key.startsWith(stampPrefix)) return
  loadPassport()
  refreshCounts()
  if (modal.open && modal.querySelector('.collection')) openPassport()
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
function brand() {
  return `<button class="brand" data-do="home" aria-label="OrbitAway · ${t('首页', 'Home')}"><img src="${art.logo}" alt=""><b>OrbitAway</b><span>请假宇宙</span></button>`
}
function header() {
  return `<header>${brand()}<nav>
  <button data-do="atlas" aria-label="${t('星球图鉴', 'Destinations')}">${I('planet')}<span>${t('星球图鉴', 'Destinations')}</span></button>
  <button data-do="passport" aria-label="${t('旅行护照', 'Passport')}">${I('book')}<span>${t('旅行护照', 'Passport')}</span>${stamps.length ? '<b>' + stamps.length + '</b>' : ''}</button>
  <i></i><button data-do="lang" aria-label="${t('Switch to English', '切换到中文')}">${I('globe')}${t('EN', '中文')}</button>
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
        <p class="subtitle">${t('写下一件烦心事，AI 送你一张飞往别处的登机牌。', 'Tell us what’s bothering you. Our little AI will book a flight to another planet.')}</p>
        <form id="checkin">
          <div class="entry"><textarea id="worry" aria-label="${t('你的烦心事', 'Your worry')}" maxlength="160" spellcheck="false" autocomplete="off" placeholder="${t('比如，快下班了，老板说再开个会……', 'My boss just scheduled another 5 pm meeting…')}"></textarea>
          <div><button type="button" data-do="shuffle">${I('die')}${t('随机烦恼', 'Surprise me')}</button><small id="count">${text.length} / 160</small></div></div>
          <div class="suggestions">${[0, 1, 2].map((i) => `<button type="button" data-sample="${i}">${tags[lang][i]}</button>`).join('')}</div>
          <button class="primary" type="submit">${I('plane')}${t('签发我的登机牌', 'Get my boarding pass')}${I('arrow')}</button>
          <div class="private">${I('lock')}${t('本地 AI 匹配，烦心事只留在此页', 'On-device AI. Your words stay on this page.')}</div>
        </form>
      </section>
      <figure><div class="art"><img src="${art.cover}" alt="${t('一只猫宇航员坐在红色行李箱旁，仰望橙色星球。', 'A space cat and its red suitcase look out across a distant ocean.')}"></div>
      <figcaption><span>${I('star')} ORBITAWAY &nbsp; / &nbsp; VOYAGE 01</span><span>EARTH &nbsp; → &nbsp; ∞</span></figcaption>
      <div class="postmark">${seal()}</div></figure>
    </div>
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
  const d = manifest(trip, lang)
  const mode =
    trip.seat === 'B'
      ? t('同行票 · 已入座', 'Travel buddy · Seat claimed')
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
    <div class="resultnav"><button data-do="home">${I('back')}${t('回到地球', 'Back to Earth')}</button><small>OA &nbsp; / &nbsp; ${mode}</small></div>
    <h1>${t('下一站，', 'Next stop, ')}<span>${d.name}${t('。', '.')}</span></h1>
    <p class="dispatch">${status}</p>
    ${pass(d)}
    <div class="actions"><button class="primary" data-do="save">${I('save')}${t('保存登机牌和攻略', 'Save pass & guide')}</button>
    ${trip.seat === 'A' ? `<button class="secondary" data-do="share">${I('pair')}${t('约朋友坐邻座', 'Invite a seatmate')}</button>` : ''}
    <button class="plain" data-do="reroute">${I('refresh')}${t('换个星球', 'Fly elsewhere')}</button></div>
    <div class="sectiontitle">${I('planet')}<h2>${t('一日旅行攻略', 'Your day away')}</h2><small>FIELD GUIDE</small><i></i></div>
    <div class="stops">${d.stops.map((stop, j) => `<article><b>${I('star')} ${['09:00', '14:00', '19:30'][j]}</b><p>${stop}</p></article>`).join('')}</div>
    <div class="customs"><div><b>${t('当地规定', 'Local law')}</b>${d.law}</div><div><b>${t('返程纪念品', 'Take home')}</b>${d.gift}</div></div>
    <button class="stamped" data-do="passport">${I('book')}${t('查看护照', 'Open passport')} · <span id="stamp-count">${stamps.length}</span>/9 ${I('arrow')}</button>
  </main>`
}
function render(scroll = true) {
  document.documentElement.lang = t('zh-CN', 'en')
  document.title = t('请假宇宙 · OrbitAway — 向地球请个假', 'OrbitAway · Take a break from Earth')
  app.innerHTML =
    header() +
    (trip ? result() : counter()) +
    `<footer><span>© ORBITAWAY &nbsp; ✦ &nbsp; ${t('虚构航班，仅供娱乐', 'FICTIONAL FLIGHTS ONLY')}</span><button data-do="about">${t('关于本次航行', 'About the flight')}</button></footer>`
  if (!trip) $('#worry').value = text
  if (scroll) window.scrollTo(0, 0)
}
function show(title, body, style = '') {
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
function openPassport() {
  show(
    t('我的星际护照', 'My passport') + ' · ' + stamps.length + '/9',
    `<p>${t('每次登机都会留下一枚印章，点亮的印章可以重游。', 'Each destination leaves a stamp. Choose a collected stamp to return.')}</p>
    <div class="collection">${worlds.map((w) => `<button style="--accent:${w.color}" data-flight="${w.i}" ${stamps.includes(w.code) ? '' : 'disabled'}><b>${I('star')}${w.code}${I('star')}</b>${w[lang][0]}</button>`).join('')}</div>
    <div class="manage"><span>${t('只在此浏览器保存星球代码', 'Only planet codes are saved here')}</span>
    ${stamps.length ? `<button data-do="clear">${t('清空记录', 'Clear stamps')}</button>` : ''}</div>`,
  )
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
function issue(next) {
  if (modal.open) modal.close()
  clearHash()
  trip = next
  used.push(next.i)
  const code = worlds[next.i].code
  if (!stamps.includes(code)) stamps.push(code)
  try {
    localStorage.setItem(stampPrefix + code, '1')
    loadPassport()
  } catch {}
  render()
}
function share() {
  const url =
    (location.protocol === 'file:' ? site : location.origin + location.pathname) + invitation(trip)
  const d = manifest(trip, lang)
  show(
    t('给朋友留个座', 'Save a seat'),
    `<p>${t('把链接发给朋友。打开后，朋友可以领取同一航班的 ' + d.neighbor + ' 座登机牌。', 'Send this link to a friend to claim seat ' + d.neighbor + ' on your flight.')}</p>
    <div class="postcard-copy" id="share-copy"></div>
    <input aria-label="URL" id="share-url" readonly>
    <p class="fine">${I('lock')}${t('链接只有星球代码和随机票号。持链接的人都可以领票。', 'Only a destination and random trip ID are shared. Anyone with the link can claim a pass.')}</p>
    <button class="primary" data-do="copy">${t('复制邀请函和链接', 'Copy invite & link')}</button>
    <button class="linkonly" data-do="linkonly">${t('仅复制链接', 'Copy just the link')}</button>`,
  )
  $('#share-url').value = url
  $('#share-copy').textContent = t(
    '本人已向地球请假，正在' + d.name + '度假。' + d.tag + ' 给你留了 ' + d.neighbor + ' 座，一起走吗？',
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
  issue(plan(text, model, seed()))
}
const actions = {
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
      `<p>${t('本机的星球印章将被移除。', 'The stamps in this browser will be removed.')}</p><button class="primary" data-do="erase">${t('确认清空', 'Clear stamps')}</button>`,
    )
  },
  erase() {
    stamps = []
    try {
      localStorage.removeItem(previousPassport)
      for (const w of worlds) localStorage.removeItem(stampPrefix + w.code)
    } catch {}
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
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = 'OrbitAway-' + d.code + '-' + d.seat + '.png'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 60000)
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
      `<p>${t('这是一家虚构的星际旅行社。我们用 592 条中英文短句训练了一个小型分类模型，在你的浏览器里匹配九颗星球，再从写好的故事中组合行程。没有明显线索时，塔台会派出惊喜航班。', 'A fictional travel agency. A small classifier trained on 592 English and Chinese phrases picks a planet in your browser. Your trip combines written scenes. Weak signals get a mystery flight.')}</p>
    <p>${t('原文不上传，不写入护照，也不会印在图片上。主票上的二维码可以领取同行票。护照只在本机保存到过的星球代码。同行票是虚构纪念品，可以重复领取。', 'Your words stay in page memory, off the network and off the poster. The main poster’s QR code issues a companion pass. The passport stores only destination codes in this browser. Companion passes are fictional and reusable.')}</p>
    <a href="${github}" target="_blank" rel="noopener noreferrer">${I('github')} ${t('在 GitHub 查看源码', 'Explore on GitHub')} ${I('arrow')}</a>`,
    )
  },
}
document.addEventListener('click', (e) => {
  const btn = e.target.closest('button')
  if (!btn || btn.disabled) return
  const { do: action, sample, flight } = btn.dataset
  if (sample !== undefined) setText(tags[lang][Number(sample)])
  if (flight !== undefined) {
    text = ''
    used = []
    issue({ i: Number(flight), seed: seed(), seat: 'A' })
  }
  if (action) actions[action](btn)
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
  if (invite) clearHash()
})
window.addEventListener('hashchange', () => {
  invite = readInvitation(location.hash)
  if (invite) showInvite()
})
render()
if (invite) showInvite()
