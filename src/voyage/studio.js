import { effectsAt, logOf } from '../universe/journal.js'
import { universe as createUniverse } from '../universe/index.js'
import { vault } from '../duo/vault.js'
import { duo as createDuo } from '../duo/desk.js'
import { icon as I, tags } from '../ui.js'
import { baggage, moods, roles, localWorld, localLetter } from './local.js'
import { validateTrip, details, props } from './world.js'
import { landscape, interaction } from './scene.js'
import { escape as e, say, stamp, cat, iconSettings } from './ui.js'
import { control, button as b } from './control.js'
import { profileDesk } from './profile.js'
import { cabinSound } from '../lounge.js'
import { exportPass } from '../poster.js'
import { download } from '../desk.js'

const $ = (s) => document.querySelector(s)
export function studio(ctx) {
  const { t, locale, seed, show, modal, open, current, render, toast } = ctx
  let classic = false,
    flight,
    custom,
    letter,
    lit = false,
    sceneId,
    silence,
    printURL
  const recent = []
  const desk = profileDesk({ ...ctx, refresh })
  vault(ctx, desk)
  const duo = createDuo({ ...ctx, find: desk.find })
  const ai = control({ ...ctx, refresh })
  const universe = createUniverse({ ...ctx, ai, desk, readSaved: mail })
  const source = (x) =>
    x === 'secret'
      ? t('隐藏航线', 'Secret route')
      : x === 'duo'
        ? t('双人航线', 'Pair flight')
        : x === 'local'
          ? t('基础模式', 'On device')
          : e(x)
  function refresh() {
    ctx.refresh()
    const chip = $('#vmodel')
    if (chip) chip.textContent = ai.label()
    const save = $('[data-v="saveWorld"]')
    if (save && current()?.world) {
      const x = current(),
        saved = desk.find(x.uid)
      if (saved) x.wasSaved = true
      if (x.wasSaved && !saved && !desk.library.state.locked) {
        ctx.home()
        return
      }
      if (saved) {
        x.letters = structuredClone(saved.letters)
        if (!x.viewing && (x.stage !== undefined || saved.orbit)) {
          const before = (x.effects || []).join()
          x.effects = effectsAt(saved)
          x.stage = logOf(saved).events.length
          if (before !== x.effects.join()) draw()
        }
      }
      save.innerHTML = kept(x)
    }
  }
  function nav() {
    return `<button data-v="settings" aria-label="${t('航行控制台', 'Flight controls')}" title="${t('航行控制台', 'Flight controls')}">${iconSettings}<span id="vmodel">${e(ai.label())}</span></button>
  <button data-v="profile" aria-label="${t('旅行者档案', 'Traveler profile')}">${desk.avatar()}</button>`
  }
  function tabs() {
    return `<div class="vtabs">${[t('✦ 专属星球', '✦ My planet'), t('经典航线', 'Classic routes')].map((x, i) => `<button type="button" data-v="mode" data-n="${i}" aria-pressed="${Number(classic) === i}">${x}</button>`).join('')}<button class="quick-duo" type="button" data-duo="start">${I('pair')}${t('双人航线', 'Duo')}</button></div>`
  }
  const base = () => {
    const { i, locale, mood } = flight
    return {
      locale,
      theme: tags[locale][i],
      mood: moods[locale][mood],
      item: baggage(i, locale).item,
    }
  }
  function customs() {
    const { item, actions } = baggage(flight.i, flight.locale)
    const question =
      custom?.question ||
      (flight.quiet
        ? t(
            '靠窗的座位给你留好了。你可以直接登机，安静地待一会儿。',
            'A window seat is yours. Skip ahead and take a quiet moment.',
          )
        : t(
            '这件行李有点重。' + item + '，要先寄存在我这儿吗？',
            'That ' + item + ' looks heavy. Shall I keep it for you?',
          ))
    const opts = custom?.options || [t('寄存', 'Leave it'), t('随身带', 'Take it')]
    show(
      t('地球出境处', 'Earth customs'),
      `<div class="vform">
   ${say(t, question)}
   <div class="vmoods">${moods[flight.locale].map((x, i) => `<button data-v="mood" data-n="${i}" aria-pressed="${i === flight.mood}">${['☽', '✺', '✧'][i]} ${x}</button>`).join('')}</div>
   ${opts.map((x, i) => b('pick', `<strong>${e(x)}${custom ? '' : ' · ' + actions[i]}</strong>${I('arrow')}`, 'vchoice', i)).join('')}
   <div class="vrow">${b('pick', t('直接登机', 'Skip customs'), 'vlink', 2)}</div>
   ${
     ai.active() && !custom && !flight.quiet
       ? `<details><summary>${t('和宇航猫多聊一句', 'One extra question')}</summary>
    <label>${t('想怎么安置行李？选填', 'Any packing requests? Optional')}<input id="answer" maxlength="80" autocomplete="off"></label>${b('question', t('让模型提问', 'Ask model'), 'vlink')}</details>`
       : ''
   }
   <small>${flight.quiet ? t('基础模式', 'On device') : e(ai.label())} · ${t('选择后前往造星中心', 'Next · Planet studio')}</small></div>`,
      'vmodal borderdesk',
    )
  }
  function launch(i, note, mood = 0) {
    flight = {
      i,
      note,
      locale: locale(),
      mood,
      quiet:
        /去世|过世|丧亲|自杀|想死|不想活|抑郁|去死|自残|passed away|grief|suicid|kill myself|want to die/i.test(
          note,
        ),
    }
    if (flight.quiet) {
      flight.i = 2
      flight.mood = 0
    }
    custom = null
    customs()
  }
  function issue(world, origin = 'local') {
    const { note, quiet, ...meta } = flight
    const trip = validateTrip({
      ...meta,
      source: origin,
      world,
      created: Date.now(),
      schemaVersion: 1,
      rendererVersion: 1,
      letters: [],
      swap: 0,
      uid: crypto.randomUUID(),
    })
    recent.unshift(world.name)
    recent.length = Math.min(12, recent.length)
    lit = false
    open(trip)
  }
  function pick(n) {
    const { item, actions } = baggage(flight.i, flight.locale)
    flight.choice = Number(n)
    flight.seed = seed()
    flight.action =
      n === '2' ? t('轻装出发', 'Travel light') : item + ' · ' + (custom?.options[n] || actions[n])
    const local = () =>
      issue(
        localWorld(flight, [
          ...recent,
          ...desk.library.state.trips.slice(0, 10).map((x) => x.world.name),
        ]),
      )
    if (ai.active() && !flight.quiet)
      ai.ask('worlds', { ...base(), choice: flight.action }, issue, local, customs, flight.note)
    else local()
  }
  const interactionFor = (x) => interaction[props.indexOf(x.world.scene.landmark)]
  const kept = (x) =>
    I('bookmark') + (desk.find(x.uid) ? t('已收藏', 'Saved') : t('收藏星球', 'Save planet'))
  function page(x) {
    if (sceneId !== x.uid) {
      sceneId = x.uid
      lit = false
    }
    if (desk.find(x.uid)) x.wasSaved = true
    const d = details(x),
      [zh, en] = interactionFor(x)
    return `<main class="voyage" style="--accent:${d.color}">
    <div class="resultnav"><button data-do="home">${I('back')}${t('回到地球', 'Earth')}</button><small>${source(d.source)}</small>${b('saveWorld', kept(x), 'vlink')}</div>
    <section class="vista">
     <div class="window"><canvas id="planet" width="1120" height="680" role="img" aria-label="${e(d.name)} · ${e(d.world.scene.landmark)}"></canvas>
     <div class="lights">${b('light', '✦ ' + t(zh, en), 'vglass')}${b('sound', '♫ ' + t('环境声', 'Ambience'), 'vglass')}</div></div>
     <div class="vstub"><div class="vrow"><small>EAR → ${d.code} &nbsp; / &nbsp; ${d.flight}</small>${stamp(t)}</div>
     <h1 lang="${d.locale}">${e(d.name)}</h1><p>${e(d.tag)}</p>
     <div class="vfacts">${[
       [t('登机口', 'Gate'), d.gate],
       [t('座位', 'Seat'), d.seat],
       [t('星际时', 'Time'), d.boarding],
     ]
       .map(([k, v]) => `<span>${k}<b>${v}</b></span>`)
       .join('')}</div>
     <div class="vbottom">${b('mail', t('拆一封平行宇宙来信', 'Parallel universe mail') + I('arrow'), 'primary')}</div>
     </div>
    </section>
    ${universe.life()}
    ${x.pair ? `<div class="pair-ribbon"><span>${e(d.action)}　·　${d.seat.slice(0, -1)}A + ${d.seat.slice(0, -1)}B</span>${duo.alternate(x)}<button data-duo="portrait">◎　${t('双人合照', 'Photo booth')}　↗</button></div>` : ''}
    <div class="guide">${cat()}<div aria-live="polite" id="catline">${t('当地规定', 'Local law')} · ${e(d.law)}</div>
    <div class="vtools">${b('guide', t('找宇航猫', 'Ask Cat'), 'vlink')}${b('print', I('save') + t('登机牌', 'Poster'), 'vlink')}<button data-do="postcard">${t('写张明信片', 'Postcard')}</button>${b('another', I('refresh') + t('换个星球', 'Another trip'), 'vlink')}</div></div>
    <div class="sectiontitle">${I('planet')}<h2>${t('星际漫游', 'Planet walk')}</h2><small>FIELD GUIDE</small><i></i></div>
    <div class="stops">${d.stops.map((stop, j) => `<article><b>${I('star')} ${['09:00', '14:00', '19:30'][j]}</b>${b('swap', I('refresh') + ((x.swap >> j) & 1 ? t('换回来', 'Undo') : t('换一站', 'Swap')), 'vlink', j)}<p>${e(stop)}</p></article>`).join('')}</div>
    <div class="customs"><div><b>${t('当地居民', 'Resident')}</b>${e(d.world.resident)}</div><div><b>${t('返程纪念品', 'Souvenir')}</b>${e(d.gift)}</div></div>
    <button class="stamped" data-do="passport">${I('book')}${t('星际护照', 'Passport')} ${I('arrow')}</button>
   </main>`
  }
  function draw() {
    const x = current()
    if (!x?.world) return
    landscape($('#planet'), x, lit)
    const fixed = x.effects?.includes('beacon')
    const active = fixed ? !lit : lit
    const lantern = $('[data-v="light"]')
    lantern.setAttribute('aria-pressed', String(active))
    const [a, b] = interactionFor(x)
    lantern.textContent = '✦ ' + (active ? t('暂时熄灯', 'Dim the lights') : t(a, b))
    if (active) {
      const [, , zh, en] = interactionFor(x)
      $('#catline').textContent = t(zh, en)
    } else $('#catline').textContent = t('当地规定', 'Local law') + ' · ' + x.world.law
  }
  function saveWorld() {
    const x = current()
    if (desk.find(x.uid)) return ctx.passport()
    show(
      t('收藏到星际护照', 'Save to passport'),
      say(t, t('每一次出发，都是一颗星球的诞生。', 'Every departure is the birth of a planet.')) +
        `<p>${e(x.world.name)} · ${t('在此浏览器保存星球、行李选择、当前行程和后续换站。来信可另选保存。请先检查作品中的个人细节。', 'Saves the world, baggage choice and route including future edits in this browser. Letters are optional. Check for personal details.')}</p>` +
        b('store', t('确认收藏', 'Confirm save'), 'primary'),
      'vmodal',
    )
  }
  async function store(message) {
    const x = current()
    if (!desk.find(x.uid) && desk.library.state.trips.length >= 500)
      return show(
        t('护照已满', 'Passport full'),
        t('请先导出备份，再整理收藏。', 'Back up and make room first.'),
      )
    const fresh = !desk.find(x.uid)
    const ok = message
      ? await desk.library.letter(x, message, desk.profile())
      : await desk.library.save(x, false, desk.profile())
    x.letters = structuredClone(desk.find(x.uid)?.letters || [])
    modal.close()
    desk.notify(ok)
    if (fresh) universe.birth(x, ok)
  }
  function mail() {
    const x = current()
    show(
      t('平行宇宙邮局', 'Interstellar post'),
      `<div class="vform">${say(t, t('哪一个宇宙的邮戳，才是你想看的？', 'Which universe should I check?'))}
    ${roles[x.locale].map((v, i) => b('send', e(v) + I('arrow'), 'vchoice', i)).join('')}
    <small>${e(ai.label())} · ${t('虚构来信，沿用本次故事的语言', 'Fiction · in the original language')}</small>
    ${x.letters.map((v, i) => b('read', '✉ ' + roles[x.locale][v.role] + ' · ' + e(v.text.slice(0, 16)) + '…', 'vlink', i)).join('')}</div>`,
      'vmodal',
    )
  }
  function read(l, index) {
    letter = l
    const x = current()
    const receipt = details({ ...x, swap: l.swap })
    show(
      t('平行宇宙来信', 'Parallel universe mail'),
      `<div class="airmail">
    <small>${e(x.world.name)} &nbsp; / &nbsp; ${receipt.flight}</small>
    <p>${e(l.text)}</p><strong>— ${roles[x.locale][l.role]}</strong></div>
    <p>${source(l.source)} · ${t('虚构作品', 'Fiction')} · ${t('寄出时的下午站', 'Afternoon stop')}<br>${e(receipt.stops[1])}</p>
    <div class="vrow">${b('mail', t('返回邮局', 'Back'), 'vlink')}${b('shareLetter', t('编辑副本', 'Edit a copy'), 'vlink')}${index === undefined ? (x.letters.length >= 12 ? t('已存满 12 封', '12 saved letters') : b('keepLetter', t('收藏星球和这封信', 'Save planet & letter'))) : b('deleteLetter', t('删除来信', 'Remove letter'), 'vbtn', index)}</div>`,
      'vmodal',
    )
  }
  function send(n) {
    const x = current(),
      role = Number(n)
    const accept = ({ text }, source = 'local') => read({ text, source, role, swap: x.swap })
    const local = () => accept({ text: localLetter(x, role) })
    if (ai.active())
      ai.ask(
        'letters',
        {
          locale: x.locale,
          role: roles[x.locale][role],
          planet: x.world.name,
          resident: x.world.resident,
          stops: details(x).stops,
          choice: x.action || '—',
        },
        accept,
        local,
        mail,
      )
    else local()
  }
  let print
  function cleanup() {
    silence?.()
    silence = null
  }
  window.addEventListener('pagehide', cleanup)
  modal.addEventListener('close', () => {
    if (!modal.open) {
      if (printURL) URL.revokeObjectURL(printURL)
      print = letter = undefined
      flight = custom = null
    }
  })
  const actions = {
    ...desk.actions,
    ...ai.actions,
    mode: (n) => {
      classic = n === '1'
      render(false)
    },
    mood: (n) => {
      flight.mood = Number(n)
      custom = null
      customs()
    },
    question: () =>
      ai.ask(
        'customs',
        { ...base(), answer: $('#answer')?.value.trim() },
        (x) => {
          custom = x
          customs()
        },
        customs,
        customs,
        flight.note,
      ),
    pick,
    saveWorld,
    store: () => store(),
    mail,
    send,
    read: (n) => read(current().letters[n], n),
    shareLetter() {
      show(
        t('分享来信副本', 'Share a copy'),
        `<div class="vform"><p>${t('可删改私人细节和署名，只复制以下内容，原信保持不变。', 'Edit private details and signature below. The original stays intact.')}</p>
    <textarea id="letter-text" maxlength="800" aria-label="${t('来信副本', 'Copy of letter')}">${e(letter.text)}&#10;&#10;— ${roles[current().locale][letter.role]}</textarea>
    ${b('copyLetter', t('复制文字', 'Copy text'), 'primary')}</div>`,
        'vmodal',
      )
    },
    async copyLetter() {
      const input = $('#letter-text')
      try {
        await navigator.clipboard.writeText(input.value)
        mail()
      } catch {
        input.select()
      }
    },
    keepLetter: () => store(letter),
    deleteLetter: (n) =>
      show(
        t('删除这封信？', 'Remove letter?'),
        b('confirmDelete', t('确认删除', 'Confirm'), 'primary', n),
      ),
    confirmDelete: (n) => {
      const x = current()
      return desk.library.letter(x, x.letters[n], desk.profile(), Number(n)).then(() => {
        x.letters = structuredClone(desk.find(x.uid).letters)
        mail()
      })
    },
    another: () => launch(current().i, '', current().mood),
    light() {
      lit = !lit
      draw()
    },
    sound() {
      const btn = $('[data-v="sound"]')
      const fail = () => {
        cleanup()
        btn.setAttribute('aria-pressed', 'false')
        toast(t('声音不可用', 'Sound unavailable'))
      }
      if (silence) cleanup()
      else
        try {
          silence = cabinSound(window.AudioContext, current().i, fail)
        } catch {
          fail()
        }
      btn.setAttribute('aria-pressed', !!silence)
    },
    guide: () => universe.actions.guide(),
    swap: async (n) => {
      const x = current()
      const old = x.swap,
        next = old ^ (1 << Number(n))
      if (!x.viewing && (desk.find(x.uid) || x.wasSaved)) {
        const ok = await desk.library.save({ ...x, swap: next }, true, undefined, old)
        if (!ok) desk.notify(false)
      }
      if (current() !== x) return
      x.swap = next
      render(false)
      $('[data-v="swap"][data-n="' + n + '"]').focus({ preventScroll: true })
    },
    async print() {
      const x = details(current())
      show(t('预览登机牌', 'Preview pass'), `<div id="print">…</div>`, 'vmodal')
      const area = $('#print')
      const blob = await exportPass(x, x.locale)
      if (!area.isConnected) return
      print = blob
      printURL = URL.createObjectURL(blob)
      area.innerHTML = `<img class="proof" src="${printURL}" alt="${e(x.name)}"><p>${t('二维码仅前往首页。请检查作品，确认没有私人细节。', 'QR opens the homepage only. Check personal details before sharing.')}</p>${b('download', t('下载登机牌与攻略', 'Download PNG'), 'primary')}`
    },
    download: () => download(print, 'OrbitAway-' + details(current()).id + '.png'),
  }
  document.addEventListener('click', async (ev) => {
    const btn = ev.target.closest('[data-v]')
    if (!btn || btn.disabled) return
    const { v, n } = btn.dataset
    try {
      btn.disabled = true
      await actions[v](n)
    } catch (err) {
      if (['full', 'conflict', 'locked'].includes(err.message)) return universe.error(err)
      show(
        t('操作未完成', 'Could not finish'),
        `<p>${t('请稍后再试，或改用基础模式。', 'Please retry or use on-device mode.')}</p>`,
      )
    } finally {
      btn.disabled = false
    }
  })
  return {
    duo,
    universe,
    count: () => desk.library.state.trips.length,
    nav,
    tabs,
    launch,
    page,
    draw,
    cleanup,
    collection: desk.collection,
    classic: () => classic,
    clear: () => desk.library.clear(),
  }
}
