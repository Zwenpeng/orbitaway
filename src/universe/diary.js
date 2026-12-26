import { escape as e, cat } from '../voyage/ui.js'
import { landscape } from '../voyage/scene.js'
import { details } from '../voyage/world.js'
import { effectsAt, changes, logOf, milestones, MAX_EVENTS, MAX_VISITS } from './journal.js'
import { $, b, I, btnBack, applyName, titleName, num, showDate } from './ui.js'
const symbols = ['☼', '✿', '⛵︎', '〰', '◈', '✧']
const caption = (event, t) =>
  event.on ? applyName(event.kind, t) : t('收起', 'Remove ') + titleName(event.kind, t)
function renderScene(node, x, effects) {
  landscape(node, { ...x, effects })
}
const picture = (name, label) =>
  `<canvas id="${name}" width="840" height="510" role="img" aria-label="${e(label)}"></canvas>`
function next(saved, kind) {
  return saved.includes(kind) ? saved.filter((k) => k !== kind) : [...saved, kind]
}
export function diary(ctx) {
  const { t, panel, desk, latest, change, land, actions, announce } = ctx
  let draft, revision, step, previous, route
  function grow(kind = '') {
    const x = latest(),
      o = logOf(x),
      current = effectsAt(x)
    revision = o.rev
    const unlocked = milestones(desk.library.state.trips).at(-1) || current.includes('comet')
    draft =
      kind || changes.find((k) => !current.includes(k) && (k !== 'comet' || unlocked)) || 'beacon'
    const full = o.events.length >= MAX_EVENTS
    panel(
      t('让星球生长', 'Evolve your planet'),
      `
      <div class="u-book-head">${btnBack(t)}<small>${e(x.world.name)}　/　V.${num(o.events.length + 1)}</small></div>
      <div class="u-page-grid">
      <div><div id="u-compare">
        ${picture('u-before', t('变化前', 'Before'))}${picture('u-after', t('变化后', 'After'))}
        <span>${t('现在', 'Now')}</span><span>${t('预览', 'Preview')}</span>
        <div></div>
        <input id="u-compare-slider" type="range" min="0" max="100" value="33" aria-label="${t('拖动对比变化前后', 'Compare before and after')}">
      </div><p class="u-hint">↔　${t('拖动分界线查看变化。保存后仍可撤销。', 'Slide to compare. You can undo a change later.')}</p></div>
      <div class="u-form">
        <div class="u-catch">${cat()}<p>${t('给这里添点什么？上次离开时的风景，我也会替你留着。', 'What would you add? I’ll keep a picture of how it looked before.')}</p></div>
        <div class="u-choices">${changes.map((k, i) => b('feature', `<i>${symbols[i]}</i>${k === 'comet' && !unlocked ? t('收藏三颗解锁', 'Save 3 to unlock') : titleName(k, t)}${current.includes(k) ? I('check') : ''}`, '', k, k === 'comet' && !unlocked ? 'disabled' : '')).join('')}</div>
        <label>${t('留一句近况', 'A private note')} <small>${t('选填，仅随记录保存', 'Optional · private')}</small><textarea id="u-note" rows="2" maxlength="180" placeholder="${t('比如「论文录用了」', 'What changed back on Earth?')}" autocomplete="off"></textarea></label>
        ${full ? `<p>${t('变化记录已满，仍可查看之前的风景。', 'History full. Earlier scenes are still available.')}</p>` : b('apply', '', 'primary')}
      </div></div>`,
      'u-wide',
    )
    renderScene($('#u-before'), x, current)
    const slider = $('#u-compare-slider')
    slider.oninput = () => $('#u-compare').style.setProperty('--split', slider.value + '%')
    feature(draft)
  }
  function feature(kind) {
    const x = latest()
    const current = effectsAt(x)
    draft = kind
    document
      .querySelectorAll('[data-u="feature"]')
      .forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.key === kind)))
    renderScene($('#u-after'), x, next(current, kind))
    const apply = $('[data-u="apply"]')
    if (apply)
      apply.textContent =
        t('确认', 'Confirm · ') + caption({ on: !current.includes(kind), kind }, t)
  }
  function timeline(n, visit) {
    const x = latest(),
      o = logOf(x)
    revision = o.rev
    previous = o
    step = n === undefined ? o.events.length : Math.min(n, o.events.length)
    const v = visit && o.visits.find((v) => v.id === visit)
    if (v) step = v.stage
    route = v ? v.swap : step === 0 && o.events.length ? o.initial : x.swap
    const event = o.events[step - 1]
    const full = o.events.length >= MAX_EVENTS
    const d = details({ ...x, swap: route })
    const at = v?.at || event?.at || x.created
    const label = v
      ? t('回访票', 'Return ticket')
      : event
        ? caption(event, t)
        : t('星球诞生', 'First light')
    panel(
      t('星球时间轴', 'Planet history'),
      `
      <div class="u-book-head">${btnBack(t)}<small>${e(x.world.name)}　/　${d.flight}　${d.seat}</small></div>
      <div class="u-page-grid"><div>
        <div class="u-picture">${picture('u-history', label)}<small>V.${num(step + 1)}</small></div>
        <div class="u-row u-date"><strong>${e(label)}</strong><span>${showDate(at, t)}</span></div>
        ${event?.note ? `<blockquote>${e(event.note)}</blockquote>` : ''}
        <div class="u-row">
        ${event ? b('note', I('pen') + t('编辑近况', 'Edit note'), 'vlink', event.id) : ''}
        ${b('visitVersion', t('走进这一版', 'Open this edition') + ' ↗', 'vlink')}
        </div>
      </div>
      <div>
        <div class="u-row"><strong>${t('星球版本', 'Editions')} · ${o.events.length + 1}</strong>${o.events.length && !full ? b('undo', I('reset') + t('撤销上次变化', 'Undo last change'), 'vlink') : ''}</div>
        <div class="u-scroll">${[null, ...o.events]
          .map((a, i) =>
            b(
              'step',
              `<i>${num(i + 1)}</i><span>${a ? caption(a, t) : t('星球诞生', 'First light')}</span><small>${showDate(a?.at || x.created, t)}</small>`,
              'u-edition',
              i,
              `aria-pressed="${i === step && !v}"`,
            ),
          )
          .reverse()
          .join('')}</div>
        <div class="u-row u-tickets"><strong>${t('回访票', 'Return tickets')} · ${o.visits.length}</strong>
        ${o.visits.length < MAX_VISITS ? b('stampVisit', I('ticket') + t('盖回访戳', 'Stamp a return'), 'vlink') : ''}</div>
        ${
          o.visits.length
            ? `<div class="u-scroll">${o.visits
                .map(
                  (k) =>
                    `<div class="u-row">${b('viewVisit', `V.${num(k.stage + 1)}　 ${showDate(k.at, t)}　↗`, 'vlink', k.id)}${b('dropVisit', I('remove'), 'vlink', k.id, `aria-label="${t('删除回访票', 'Remove return')}"`)}</div>`,
                )
                .reverse()
                .join('')}</div>`
            : `<p class="u-hint">${t('主动盖戳才会把这次回访写进年度档案。', 'Only stamped returns go into your yearly count.')}</p>`
        }
        <div class="u-row">${b('grow', I('grow') + t('让它生长', 'Evolve'), 'vbtn') + b('memory', t('宇航猫记忆', 'Memory'), 'vlink') + b('deleteWorld', t('删除星球', 'Delete planet'), 'u-danger')}</div>
      </div></div>`,
      'u-wide',
    )
    const row = $('.u-edition[aria-pressed=true]')
    if (row) row.parentElement.scrollTop = row.offsetTop - row.parentElement.offsetTop
    renderScene($('#u-history'), x, effectsAt(x, step))
  }
  function confirm(label, body, op, key = '') {
    panel(
      label,
      `<p>${e(body)}</p><div class="u-row">${b('history', t('取消', 'Cancel'), 'vbtn')}${b(op, t('确认', 'Confirm'), 'primary', key)}</div>`,
    )
  }
  let noteId
  return {
    timeline,
    actions: {
      grow: () => grow(),
      feature,
      async apply() {
        await change({ type: 'change', kind: draft, note: $('#u-note').value }, revision)
        timeline()
        announce(t('新风景已收进时间轴', 'A new chapter on your timeline'))
      },
      history: () => timeline(),
      step: (key) => timeline(Number(key)),
      viewVisit: (key) => timeline(undefined, key),
      visitVersion: () => land(step, route),
      stampVisit() {
        confirm(
          t('盖一枚回访戳？', 'Stamp your return?'),
          t(
            '按今天的本地日期、最新星球版本和当前路线，保存一张新回访票。',
            'Save a dated return with the latest edition and current route.',
          ),
          'confirmVisit',
        )
      },
      async confirmVisit() {
        await change({ type: 'visit' }, revision)
        timeline(undefined, logOf(latest()).visits.at(-1).id)
        announce(t('已盖回访戳', 'Return stamped'))
      },
      dropVisit: (key) =>
        confirm(
          t('删除回访票？', 'Remove this return?'),
          t(
            '年度统计也会更新。原票和星球保持不变。',
            'The yearbook will be recalculated. The first ticket stays.',
          ),
          'eraseVisit',
          key,
        ),
      async eraseVisit(id) {
        await change({ type: 'delete', field: 'visits', id }, revision)
        timeline()
      },
      undo() {
        const last = previous.events.at(-1)
        confirm(
          t('撤销上次变化？', 'Undo the last change?'),
          t(
            '追加一个新版本，恢复「' + caption(last, t) + '」之前的景色。',
            'Add a new edition with the scene that preceded “' + caption(last, t) + '”.',
          ),
          'confirmUndo',
        )
      },
      async confirmUndo() {
        await change({ type: 'undo' }, revision)
        timeline()
      },
      note(id) {
        noteId = id
        const record = previous.events.find((v) => v.id === id)
        panel(
          t('私人近况', 'Private note'),
          `<div class="u-form"><label>${caption(record, t)}<textarea maxlength="180" id="u-edit" rows="4">${e(record.note || '')}</textarea></label>
           <p>${t('清空并保存会删除这条近况。已下载的备份和账号副本需要单独处理。', 'Save empty text to delete the note. Backups and account copies are separate.')}</p>
           ${b('saveNote', t('保存修改', 'Save changes'), 'primary') + b('history', t('取消', 'Cancel'), 'vlink')}</div>`,
        )
      },
      async saveNote() {
        await change({ type: 'editNote', id: noteId, text: $('#u-edit').value }, revision)
        timeline(step)
      },
      deleteWorld: () =>
        confirm(
          t('永久删除星球？', 'Delete planet?'),
          t(
            '这台设备上的该星球、回访、成长、来信、记忆和引用它的年度手记都会删除。备份和账号副本需单独删除。',
            'Deletes this planet, returns, changes, letters, memories and linked year notes here. External copies stay.',
          ),
          'forgetPlanet',
        ),
      async forgetPlanet() {
        const uid = latest().uid
        await desk.library.remove(uid)
        ctx.onRemoved(uid)
        actions.atlas()
      },
    },
  }
}
