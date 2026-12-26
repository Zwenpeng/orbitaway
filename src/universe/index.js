import { cinema, receive } from './cinema.js'
import { yearbook } from './year.js'
import { companion } from './cat.js'
import { postOffice } from './post.js'
import { awards } from './awards.js'
import { escape as e } from '../voyage/ui.js'
import { observatory } from './observatory.js'
import { diary } from './diary.js'
import { effectsAt, logOf, milestones, lettersDue } from './journal.js'
import { $, I, b, btnBack, isStill } from './ui.js'

export function universe(ctx) {
  const { t, desk, show, modal, open, current } = ctx
  const library = desk.library,
    actions = {}
  let uid, release, notice, birthTimer
  const selected = () => uid
  const select = (id) => {
    uid = id
  }
  const latest = () => {
    const x = desk.find(uid)
    if (!x) throw Error('conflict')
    return x
  }
  function announce(text) {
    const tag = $('.u-info')
    if (!tag || !modal.open) return ctx.toast(text)
    clearTimeout(notice)
    tag.textContent = !library.state.persistent
      ? t('仅本页有效，请导出备份。', 'Session only. Export a backup.')
      : text
    tag.hidden = false
    notice = setTimeout(() => {
      tag.hidden = true
    }, 3100)
  }
  function exit() {
    if (release) {
      release()
      release = null
    }
    clearTimeout(notice)
  }
  modal.addEventListener('oa:replace', exit)
  modal.addEventListener('close', () => {
    if (!modal.open) exit()
  })
  const closeOnExit = (fn) => {
    release = fn
  }
  function panel(title, markup, style = '') {
    show(
      title,
      markup +
        '<div class="u-info" role="status" hidden></div><div class="u-error" role="alert"></div>',
      'u-page ' + style,
    )
  }
  async function change(action, rev = logOf(latest()).rev) {
    const record = latest()
    const ok = await library.edit(record.uid, rev, action)
    if (!ok) desk.notify(false)
    update()
  }
  function land(stage, swap) {
    const x = latest()
    const active = stage === undefined ? logOf(x).events.length : stage
    open(
      {
        ...structuredClone(x),
        effects: effectsAt(x, active),
        stage: active,
        swap: swap ?? x.swap,
        viewing: stage !== undefined,
      },
      true,
    )
  }
  function onRemoved(id) {
    if (current()?.uid === id) ctx.home()
    if (id === uid) uid = null
  }
  const common = {
    ...ctx,
    selected,
    select,
    latest,
    actions,
    change,
    land,
    announce,
    panel,
    closeOnExit,
    onRemoved,
  }
  const booth = cinema(common)
  common.annual = booth.annual
  common.error = error
  const map = observatory(common)
  const book = diary(common)
  common.timeline = book.timeline
  Object.assign(
    actions,
    booth.actions,
    yearbook(common),
    map.actions,
    book.actions,
    companion(common),
    postOffice(common),
    awards(common),
    {
      launch: async (id) => {
        await library.ready
        if (id) select(id)
        map.resetFilters()
        map.open()
      },
      land: () => land(),
      depart() {
        modal.close()
        if (current()) ctx.home()
        $('#worry')?.focus()
      },
      fromTicket(id) {
        select(id)
        book.timeline()
      },
      tools: () => actions.launch(current()?.uid),
      reload: async () => {
        await library.refresh()
        map.open()
      },
    },
  )
  function update() {
    const due = lettersDue(library.state.trips)
    document.querySelectorAll('[data-u="launch"]').forEach((el) => {
      el.toggleAttribute('data-due', !!due.length)
      const k = el.querySelector('[data-tally]')
      if (k) k.textContent = library.state.trips.length
    })
    const slot = $('#star-return')
    if (slot && current()?.world) {
      const x = desk.find(current().uid)
      slot.hidden = !x
      slot.innerHTML = x
        ? `<div>${I('galaxy')}<strong>${t('我的宇宙', 'My universe')}</strong><small>${t('第 ' + ((current().stage ?? logOf(x).events.length) + 1) + ' 版', 'Edition ' + ((current().stage ?? logOf(x).events.length) + 1))}</small></div>
      <div>${b('fromTicket', I('time') + t('时间轴', 'History'), 'vlink', x.uid)}${b('launch', t('飞往星图', 'Star map') + I('arrow'), 'vlink', x.uid)}</div>`
        : ''
    }
  }
  function birth(trip, ok) {
    update()
    const tag = $('#star-return')
    if (!tag || !ok || !tag.firstElementChild) return
    const count = library.state.trips.length
    tag.classList.add('u-arrival')
    tag.firstElementChild.innerHTML =
      I('star') +
      `<strong>${t('第 ' + count + ' 颗星球诞生了', 'Planet ' + count + ' is in orbit')}</strong><small>${count === 3 ? t('流星雨已解锁', 'Meteors unlocked') : t('打开星图，让它生长', 'Open the map to evolve it')}</small>`
    if (!isStill()) {
      const flash = document.createElement('span')
      flash.className = 'u-burst'
      flash.setAttribute('aria-hidden', 'true')
      flash.innerHTML = Array.from(
        { length: 19 },
        (_, i) => `<i style="--a:${(i * 360) / 19}deg;--d:${45 + (i % 5) * 14}px"></i>`,
      ).join('')
      tag.append(flash)
    }
    clearTimeout(birthTimer)
    birthTimer = setTimeout(() => {
      tag.classList.remove('u-arrival')
      update()
    }, 5400)
  }
  library.subscribe(update)
  function error(err) {
    const stale = err.message === 'conflict'
    const msg = stale
      ? t(
          '这颗星球已在别处更新，请重新查看后再操作。',
          'Changed in another tab. Review the latest edition first.',
        )
      : err.message === 'locked'
        ? t(
            '本机档案无法识别，已暂停写入，请从档案导出原始数据。',
            'Archive unreadable. Writes paused. Export your original data in Profile.',
          )
        : err.message === 'empty'
          ? t('请至少选择一颗星球。', 'Choose at least one planet.')
          : err.message === 'full'
            ? t('收藏已满，请先备份并整理。', 'Archive full. Export and make room.')
            : err.message === 'invalid'
              ? t(
                  '请检查文字、长度或日期。不要填入链接、密钥或尖括号。',
                  'Check text, length and date. Omit links, keys or angle brackets.',
                )
              : t(
                  '操作未完成。请重新打开星图再试。',
                  'Could not complete this action. Reopen the map and retry.',
                )
    if (!['conflict', 'invalid', 'locked', 'full', 'disabled', 'empty'].includes(err.message))
      console.error('OrbitAway · universe', err.name)
    const area = $('.u-error')
    if (!stale && area && modal.open) {
      area.textContent = msg
      area.scrollIntoView({ block: 'nearest' })
    } else
      panel(
        t('航行提示', 'Travel notice'),
        `<p>${msg}</p>${b('reload', t('重新查看', 'Refresh'), 'primary')}`,
      )
  }
  document.addEventListener('click', async (ev) => {
    const btn = ev.target.closest('[data-u]')
    if (!btn || btn.disabled) return
    const op = btn.dataset.u
    if (!actions[op]) return
    try {
      btn.setAttribute('aria-busy', 'true')
      const result = actions[op](btn.dataset.key, btn)
      if (result?.then) {
        btn.disabled = true
        await result
        btn.disabled = false
      }
    } catch (err) {
      btn.disabled = false
      error(err)
    } finally {
      btn.removeAttribute('aria-busy')
    }
  })
  return {
    actions,
    update,
    birth,
    error,
    nav: () =>
      b(
        'launch',
        I('galaxy') + '<span>' + t('我的宇宙', 'My universe') + '</span>',
        'u-entry',
        '',
        `aria-label="${t('我的宇宙', 'My universe')}"`,
      ),
    life: () => `<div class="u-passage" id="star-return" hidden></div>`,
    follow() {
      if (location.hash.startsWith('#sky/')) {
        const code = location.hash.slice(5)
        history.replaceState(null, '', location.pathname + location.search)
        receive(common, code)
        return true
      }
      if (!['#universe', '#post', '#yearbook'].includes(location.hash)) return false
      const hash = location.hash
      history.replaceState(null, '', location.pathname + location.search)
      library.ready
        .then(() => {
          if (hash === '#universe' || !library.state.trips.length) return actions.launch()
          select(library.state.trips[0].uid)
          return hash === '#post' ? actions.post() : actions.year()
        })
        .catch(error)
      return true
    },
  }
}
