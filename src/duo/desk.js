import { predict } from '../router.js'
import model from '../model.js'
import { site } from '../assets.js'
import { terrains, rituals, makePlanet, withSeat } from './planet.js'
import { preview, snapshot } from './photo.js'
import { api, online } from './api.js'
import * as relay from './relay.js'
import { details } from '../voyage/world.js'
import { escape as e } from '../voyage/ui.js'
import { download } from '../desk.js'
import qrcode from '../qrcode.mjs'

const $ = (s) => document.querySelector(s)
const btn = (op, label, kind = 'mini', n = '') =>
  `<button type="button" data-duo="${op}" data-index="${n}" class="${kind}">${label}</button>`
const prefix = 'oa-duo-25'
function remember(data) {
  try {
    if (!data) sessionStorage.removeItem(prefix)
    else sessionStorage.setItem(prefix, JSON.stringify(data))
  } catch {}
}
function recall() {
  try {
    return JSON.parse(sessionStorage.getItem(prefix))
  } catch {
    return null
  }
}
const paths = ['#create/', '#air/']
export function duo({ t, locale, modal, show, open, current, find }) {
  let shared,
    mode,
    a = 2,
    b = 1,
    pass,
    link,
    issued,
    seat,
    stage,
    room,
    photo,
    photoURL,
    busy = false,
    timer,
    epoch = 0
  const startUrl = () => location.origin + location.pathname + '?lang=' + locale()
  const title = () => t('双人航线', 'Fly together')
  const loopback = ['localhost', '127.0.0.1'].includes(location.hostname)
  function hero() {
    return `<button type="button" data-duo="start" class="duo-banner"><span class="orbit-emblem"><i></i><i></i></span><span><small>PAIR FLIGHT　/　02</small><b>${t('双人航线', 'Fly together')}</b></span><em>${t('你挑一片风景，朋友带来一个心愿。', 'Choose the view. A friend brings a wish.')}</em><strong>${t('一起造星', 'Build a planet')}　↗</strong></button>`
  }
  function pane(content, illustration = false) {
    clearTimeout(timer)
    epoch++
    show(
      title(),
      `<div class="duo-body">${illustration ? `<div class="duo-view"><canvas width="900" height="546" aria-label="${title()}"></canvas><small>ORBITAWAY　✦　A + B</small></div>` : ''}<div class="duo-content">${content}<div role="status" id="duo-message"></div></div></div>`,
      'duo-dialog' + (illustration ? ' panoramic' : ''),
    )
    if (illustration) preview($('.duo-view canvas'), a, b, locale())
  }
  function picker(index, options, op) {
    return `<div class="duo-options">${options.map((x, i) => btn(op, t(x[0], x[1]), i === index ? 'chosen' : '', i)).join('')}</div>`
  }
  function choose(side) {
    const first = side === 'A'
    stage = first ? 'pickA' : 'pickB'
    const next = first ? 'pickA' : 'pickB'
    pane(
      `<small>${side}　/　${first ? '01' : '02'}　✦　${mode === 'same' ? t('同屏旅行', 'Shared screen') : mode === 'live' ? t('实时房间', 'Live room') : t('往返信笺', 'Letter exchange')}</small>
    <h3>${first ? t('你想带 TA 去哪里？', 'Where would you go?') : t('到了那里，一起做什么？', 'What will you do there?')}</h3>
    ${!first ? pairLine(a, null) : ''}
    ${picker(first ? a : b, first ? terrains : rituals, 'pick')}
    <details class="duo-ai"><summary>${t('让本机 AI 帮我选', 'Let local AI choose')}</summary>
    <input id="pair-note" maxlength="160" autocomplete="off" placeholder="${t('用一句话描述今天，仅在本机分析', 'Describe your day · on device only')}">
    ${btn('suggest', t('推荐一个选项', 'Suggest one'))}</details>
    <p>${t('只分享所选的风景与心愿。烦恼、档案和私人来信留在各自的设备上。', 'Only scenery and a wish are shared. Worries, profiles and letters stay private.')}</p>
    ${btn(next, first ? (mode === 'same' ? t('交给 B 座选择', 'Pass to seat B') : t('预览邀请', 'Preview invitation')) : t('核对双人行程', 'Review route'), 'primary')}
    ${btn('start', t('返回', 'Back'))}`,
      true,
    )
  }
  function pairLine(x, y) {
    return `<div class="pairline"><b>A</b>${t(...terrains[x].slice(0, 2))}<i>✦</i><b>B</b>${y == null ? t('等待选择', 'Pending') : t(...rituals[y].slice(0, 2))}</div>`
  }
  function start() {
    let saved = recall()
    if (
      saved?.room?.expires < Date.now() ||
      (saved?.raw && Number(saved.raw.split('.')[1]) + 86400000 < Date.now())
    ) {
      remember(null)
      saved = null
    }
    pane(
      `<small>02　/　PAIR FLIGHT</small><h3>${t('两张票，一颗星。', 'Two seats, one planet.')}</h3><p>${t('一人选风景，一人选心愿。登机后记得一起拍张合照。', 'One picks the view, one picks a wish. Take a photo together on arrival.')}</p>
  ${saved ? btn('resume', t('继续上一趟双人航线', 'Resume last flight'), 'primary') : ''}
  ${loopback ? `<a class="duo-choice" target="_blank" rel="noopener noreferrer" href="${site}?lang=${locale()}#together">${t('发给异地朋友 · 打开公开版 ↗', 'Remote friend · public site ↗')}</a>` : ''}
  ${location.protocol !== 'file:' ? btn('relay', loopback ? t('在本机交换链接', 'Local link exchange') : t('发给异地朋友　↗', 'Invite by link　↗'), 'duo-choice') : ''}
  ${btn('same', t('两人同屏选座', 'Share this screen'), 'duo-choice')}
  ${online ? btn('live', t('创建实时房间', 'Create live room'), 'duo-choice') : ''}
  <p>${location.protocol === 'file:' ? t('离线同屏模式。联网版支持异地邀请。', 'Offline edition · open the website for remote invitations.') : t('异地邀请需要互传回执，无需账号。限时 24 小时。', 'Swap links within 24 hours. No login required.')}</p>`,
      true,
    )
  }
  function review() {
    pane(
      `<small>${t('共享预览', 'Shared preview')}</small><h3>${t('约好在双子桥碰面。', 'Meet on Twin Bridge.')}</h3>${pairLine(a, b)}
   <p>${t('将共同生成一颗星球、两张邻座票和一张合照。双方均可下载。', 'Both travelers can save the planet, adjacent boarding passes and photo.')}</p>
   ${mode === 'same' ? `<label><input type="checkbox" id="both"> ${t('我们两人都同意这份行程', 'We both approve this route')}</label>` : ''}
   ${btn('agree', mode === 'same' ? t('共同签发', 'Issue both passes') : pass.friend ? t('确认并签发两席', 'Approve both seats') : t('确认并生成回执', 'Confirm & reply'), 'primary')}
   ${mode === 'same' ? btn('editA', t('改风景', 'Edit view')) : ''}
   ${mode === 'same' || !pass.friend ? btn('editB', t('改心愿', 'Edit wish')) : btn('start', t('暂不签发', 'Not now'))}`,
      true,
    )
  }
  function linkBox() {
    return `<div class="duo-share"><div id="duo-qr"></div><div><input readonly id="duo-url" aria-label="URL" value="${e(link)}">${btn('copy', t('复制链接', 'Copy link'), 'duo-choice')}</div></div>`
  }
  function qr() {
    const code = qrcode(0, 'M')
    code.addData(link)
    code.make()
    $('#duo-qr').innerHTML = code.createSvgTag({ cellSize: 3, margin: 12, scalable: true })
  }
  function outgoing() {
    link = startUrl() + '#air/' + pass.raw
    const done = !!pass.signature,
      reply = !done && !!pass.friend
    remember({ mode: 'relay', raw: pass.raw })
    pane(`<small>${done ? '03' : reply ? '02' : '01'}　/　03　✦　24 H</small>
    <h3>${done ? t('把 B 座登机牌发给朋友', 'Send the B ticket') : reply ? t('把回执发回给 A 座', 'Return the reply to A') : t('把邀请发给一位朋友', 'Send one invitation')}</h3>
    ${pairLine(pass.a, pass.b)}${linkBox()}
    <p>${done ? t('朋友需在选择心愿的浏览器中打开。已签发的票和下载副本无法撤回。', 'Open in the browser that chose the wish. Issued tickets and downloads cannot be revoked.') : reply ? t('请用当前浏览器打开朋友发回的最终登机牌。', 'Use this browser for the final ticket.') : t('朋友选好心愿后会发回回执。请用当前浏览器打开回执，只能签给一位朋友。', 'Open the reply here to approve just one friend.')}</p>
    ${!done ? `<details class="duo-ai"><summary>${t('已收到链接？在这里粘贴', 'Received a link? Paste here')}</summary><input id="paste-link" autocomplete="off" placeholder="https://…">${btn('paste', t('打开回信', 'Open reply'))}</details>` : ''}
    ${done ? btn('boardA', t('打开 A 座登机牌', 'Open seat A'), 'primary') : !reply ? btn('cancelInvite', t('取消邀请', 'Cancel invitation')) : ''}`)
    qr()
  }
  function ready(x, s) {
    if (!s) shared = x
    issued = x
    seat = s
    const row = details(x).seat.slice(0, -1)
    pane(
      `<small>${e(details(x).flight)}　/　${row}A + ${row}B</small><h3>${e(x.world.name)}</h3>${pairLine(x.pair.a, x.pair.b)}
   <p>${t('纪念品', 'Souvenir')} · ${e(x.world.gift)}</p>
   ${btn('photo', t('预览双人合照', 'Preview photo'), 'duo-choice')}
   ${['A', 'B']
     .filter((k) => !s || k === s)
     .map((k) => btn('board' + k, t('打开登机牌', 'Board') + '　' + row + k, 'primary'))
     .join('')}
   ${mode === 'live' ? btn('revoke', t('撤销房间', 'Revoke room')) : ''}`,
      true,
    )
  }
  async function makePhoto(x) {
    const gen = epoch
    const file = await snapshot(x)
    if (gen !== epoch) return
    if (photoURL) URL.revokeObjectURL(photoURL)
    photo = file
    photoURL = URL.createObjectURL(file)
    pane(`<img src="${photoURL}" class="duo-proof" alt="${t('双人合照', 'Photo')}"><p>${t('方形合照只印共同选择与座位，不包含私信或邀请凭证。', 'Only shared choices and seats appear. No letters or access codes.')}</p>
   ${btn('download', t('保存合照', 'Save photo') + '　↓', 'primary')}${x === current() ? '' : btn('backPhoto', t('返回登机牌', 'Back to tickets'))}`)
  }
  const call = (op, data = {}, key = room?.secret) => api('room/' + op, data, key)
  function keep(r) {
    if (r.joined) delete r.invite
    room = r
    const { planet, ...resume } = r
    remember({ mode: 'live', room: resume })
  }
  function live() {
    mode = 'live'
    const x = room
    a = x.a
    b = x.b ?? 1
    if (x.planet) return ready(x.planet, x.seat)
    const isA = x.seat === 'A',
      vote = x.confirmed.includes(x.seat)
    link = startUrl() + '#create/' + x.id + '/' + x.invite
    const share = isA && !x.joined
    pane(`<small>LIVE　/　${x.seat}　·　R${x.revision}</small><h3>${share ? t('邀请一位朋友', 'Invite a friend') : t('核对共同航线', 'Review together')}</h3>
    ${pairLine(x.a, x.b)}
    ${share ? linkBox() : picker(isA ? x.a : x.b, isA ? terrains : rituals, 'change')}
    <p>${share ? t('链接仅能领取一次。', 'Single claim only.') : t('确认情况', 'Confirmed') + ' · ' + (x.confirmed.join(' + ') || '—') + '　' + t('修改将重置双方确认。', 'Edits reset both votes.')}<br>${t('失效时间', 'Expires')} · ${new Date(x.expires).toLocaleString()}</p>
    ${!vote && x.b !== null ? btn('confirm', t('确认这一版', 'Confirm this revision'), 'primary') : ''}
    ${btn('revoke', t('撤销房间', 'Revoke room'))}`)
    if (share) qr()
    const gen = epoch
    async function poll() {
      if (gen !== epoch || !modal.open) return
      if (!busy && !document.hidden)
        try {
          const next = await call('read', { id: x.id }, x.secret)
          if (gen !== epoch || !modal.open) return
          if (busy) {
            timer = setTimeout(poll, 1700)
            return
          }
          $('#duo-message').textContent = ''
          if (
            next.revision !== x.revision ||
            next.joined !== x.joined ||
            next.confirmed.length !== x.confirmed.length
          ) {
            keep({ ...x, ...next })
            return live()
          }
        } catch (err) {
          if (gen !== epoch || !modal.open) return
          if (['gone', 'denied'].includes(err.message)) return fail(err)
          $('#duo-message').textContent = t('连接中断，正在重连…', 'Reconnecting…')
        }
      if (gen === epoch) timer = setTimeout(poll, 1700)
    }
    timer = setTimeout(poll, 1400)
  }
  async function update(op, data = {}) {
    try {
      const next = await call(op, { id: room.id, revision: room.revision, ...data })
      keep({ ...room, ...next })
      live()
    } catch (err) {
      if (err.message !== 'stale') throw err
      await update('read')
      $('#duo-message').textContent = t(
        '选择已更新，请重新核对。',
        'Choices changed. Review again.',
      )
    }
  }
  function fail(err) {
    const msg =
      {
        taken: t('B 座已被领取。', 'Seat B is already claimed.'),
        original: t('请使用当初发出邀请或回执的浏览器打开。', 'Use the original browser.'),
        gone: t('航线已到期或撤销。', 'This route expired or was revoked.'),
        storage: t(
          '请允许浏览器存储，或选择同屏旅行。',
          'Enable browser storage or share one screen.',
        ),
        invalid: t('邀请内容无效，请检查链接。', 'Invalid invitation.'),
      }[err.message] ||
      t('暂时无法完成，请检查网络或重新进入。', 'Please check your connection and try again.')
    if (err.message === 'gone') remember(null)
    pane(`<h3>${msg}</h3>${btn('start', title(), 'primary')}`)
  }
  function follow() {
    const hash = location.hash
    if (hash === '#together' && location.protocol !== 'file:') {
      history.replaceState(null, '', location.pathname + location.search)
      mode = 'relay'
      choose('A')
      return true
    }
    if (location.protocol === 'file:' || !paths.some((p) => hash.startsWith(p))) return false
    history.replaceState(null, '', location.pathname + location.search)
    try {
      if (hash.startsWith('#create/')) {
        if (!online) throw Error('invalid')
        const [, id, key] = hash.split('/')
        if (!/^[a-f0-9-]{36}$/.test(id) || !/^[-\w]{43}$/.test(key)) throw Error('invalid')
        room = { id, invite: key }
        pane(
          `<h3>${t('B 座，等你入座', 'Seat B awaits')}</h3><p>${t('持链接者可领取唯一席位。仅共享预设选项，不分享烦恼和信件。', 'The first claimant gets the seat. Only selected tags are shared.')}</p>${btn('claim', t('领取 B 座', 'Claim seat B'), 'primary')}`,
        )
      } else {
        mode = 'relay'
        pass = relay.parsePass(hash.slice(5))
        a = pass.a
        b = pass.b ?? 1
        if (pass.signature)
          pane(
            `<h3>${t('收到双人登机牌', 'Your boarding pass')}</h3>${pairLine(a, b)}${btn('redeem', t('核验并登机', 'Verify & board'), 'primary')}`,
          )
        else if (pass.friend) review()
        else choose('B')
      }
    } catch (err) {
      fail(err)
    }
    return true
  }
  const actions = {
    start,
    suggest() {
      const input = $('#pair-note')
      const index = predict(input.value, model).best
      if (index === null) {
        $('#duo-message').textContent = t(
          '暂时没听懂，换个说法或自己选一项。',
          'Try another phrase, or pick an option.',
        )
        return
      }
      actions.pick(
        (stage === 'pickA' ? [3, 2, 1, 0, 2, 3, 0, 1, 3] : [2, 3, 2, 1, 0, 2, 1, 3, 3])[index],
      )
      $('#duo-message').textContent = t(
        '已选中推荐项，可直接换选。原文不会发给朋友。',
        'Suggestion selected. Change it freely. Your text stays private.',
      )
    },
    paste() {
      const hash = $('#paste-link').value.trim().split('#')[1] || ''
      try {
        if (!hash.startsWith('air/')) throw Error()
        const x = relay.parsePass(hash.slice(4))
        if (x.invite !== pass.invite || !x.friend || Boolean(x.signature) !== Boolean(pass.friend))
          throw Error()
        history.replaceState(null, '', '#' + hash)
        follow()
      } catch {
        $('#duo-message').textContent = t(
          '请粘贴这趟旅行对应的完整链接。',
          'Paste the full matching link.',
        )
      }
    },
    relay() {
      mode = 'relay'
      choose('A')
    },
    same() {
      mode = 'same'
      choose('A')
    },
    live() {
      mode = 'live'
      choose('A')
    },
    editA: () => choose('A'),
    editB: () => choose('B'),
    pick(n) {
      if (stage === 'pickA') a = n
      else b = n
      choose(stage === 'pickA' ? 'A' : 'B')
    },
    pickA() {
      if (mode === 'same') return choose('B')
      const loop = ['localhost', '127.0.0.1'].includes(location.hostname)
      pane(`<h3>${t('邀请预览', 'Preview')}</h3>${pairLine(a, null)}<p>${loop ? t('仅在这台电脑上使用，请在另一浏览器或隐私窗口领取。要发给异地朋友，请从公开版邀请。', 'Use another browser on this PC. Invite remote friends from the public site.') : t('朋友可以看见你的风景。只发送给一位朋友，有效期 24 小时。', 'Only the scenery is visible. Invite one friend within 24 hours.')}</p>
    ${btn('create', t('生成邀请', 'Create invitation'), 'primary')}${btn('editA', t('修改', 'Edit'))}`)
    },
    pickB: review,
    async create() {
      if (mode === 'live') {
        keep(await call('create', { locale: locale(), value: a }, ''))
        live()
      } else {
        pass = await relay.invite(a, locale())
        outgoing()
      }
    },
    async agree() {
      if (mode === 'same') {
        if (!$('#both').checked) {
          $('#duo-message').textContent = t('请双方确认后再签发。', 'Please both confirm.')
          return
        }
        return ready(
          makePlanet({
            id: crypto.randomUUID(),
            a,
            b,
            locale: locale(),
            created: Date.now(),
            seed: crypto.getRandomValues(new Uint32Array(1))[0],
          }),
          null,
        )
      }
      pass = pass.friend ? await relay.approve(pass) : await relay.respond(pass, b)
      outgoing()
    },
    async cancelInvite() {
      await relay.forget(pass.id)
      remember(null)
      start()
    },
    async redeem() {
      ready(await relay.redeem(pass), 'B')
    },
    boardA: () => open(withSeat(mode === 'relay' ? relay.world(pass) : issued, 'A')),
    boardB: () => open(withSeat(issued, 'B')),
    switchSeat() {
      const x = current()
      if (!shared || withSeat(shared, x.pair.seat).uid !== x.uid) return
      const next = withSeat(shared, x.pair.seat === 'A' ? 'B' : 'A')
      open(structuredClone(find(next.uid) || next))
    },
    photo: () => makePhoto(issued),
    portrait: () => makePhoto(current()),
    backPhoto: () => ready(issued, seat),
    download: () => download(photo, 'OrbitAway-Pair.png'),
    async copy() {
      try {
        await navigator.clipboard.writeText(link)
        $('#duo-message').textContent = t('已复制', 'Copied')
      } catch {
        $('#duo-url').select()
      }
    },
    async claim() {
      keep(await call('claim', { id: room.id }, room.invite))
      live()
    },
    change: (n) => update('choose', { value: n }),
    confirm: () => update('confirm'),
    revoke() {
      pane(
        `<p>${t('双方将无法再访问房间。已保存的副本仍会保留。', 'Ends room access for both. Saved copies remain.')}</p>${btn('end', t('确认撤销', 'Revoke'), 'primary')}${btn('resume', t('返回', 'Back'))}`,
      )
    },
    async end() {
      await call('revoke', { id: room.id })
      remember(null)
      start()
    },
    async resume() {
      const x = recall()
      mode = x.mode
      if (mode === 'live') {
        room = x.room
        await update('read')
      } else {
        pass = relay.parsePass(x.raw)
        outgoing()
      }
    },
  }
  modal.addEventListener('close', () => {
    if (!modal.open) {
      clearTimeout(timer)
      epoch++
      if (photoURL) URL.revokeObjectURL(photoURL)
      photo = null
    }
  })
  document.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-duo]')
    if (!button || busy) return
    busy = true
    button.disabled = true
    try {
      await actions[button.dataset.duo](Number(button.dataset.index))
    } catch (err) {
      fail(err)
    } finally {
      busy = false
      button.disabled = false
    }
  })
  return {
    hero,
    follow,
    alternate(x) {
      return shared && withSeat(shared, x.pair.seat).uid === x.uid
        ? btn('switchSeat', t('查看邻座', 'Other seat'))
        : ''
    },
  }
}
