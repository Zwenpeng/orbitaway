import { escape as e } from '../voyage/ui.js'
import { details } from '../voyage/world.js'
import { report, years, prose, logOf, localDay } from './journal.js'
import { I, b, btnBack, showDate, $, titleName, num } from './ui.js'

export function yearbook(ctx) {
  const { t, locale, panel, desk, select, ai, actions, announce } = ctx
  const all = () => desk.library.state.trips
  const notes = () => desk.library.state.reports
  const months = () =>
    t(
      Array.from({ length: 12 }, (_, i) => i + 1 + ' 月'),
      ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    )
  let year, model, id, chosen
  function open(y) {
    const available = years(all())
    if (!available.length) return actions.atlas()
    year = available.includes(String(y)) ? String(y) : available[0]
    model = report(all(), year)
    const { visits, events, ranking, planets, first } = model
    const high = Math.max(1, ...model.months.map((m) => m.length))
    const light = notes().filter((n) => String(n.year) === year)
    panel(
      t('年度宇宙档案', 'Yearbook'),
      `
      <div class="u-book-head">${btnBack(t)}
        <select id="u-year" aria-label="${t('年份', 'Year')}">${available.map((v) => `<option ${v === year ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
      <div class="u-year">
        <div class="u-cover"><small>ORBITAWAY　/　LOGBOOK</small>
          <strong>${e(year)}</strong>
          <p>${t('这一年，你在地球之外留下了', 'Your saved journeys this year')}</p>
          <div class="u-stat">
          ${[
            [visits.length, t('次旅行', 'Trips'), 'trips'],
            [planets, t('颗星球', 'Planets'), 'worlds'],
            [model.duo, t('次同行', 'Duo trips'), 'pair'],
            [events.length, t('次变化', 'Changes'), 'events'],
          ]
            .map(([num, label, k]) =>
              b('sources', `<strong>${num}</strong>${label}`, '', k, num ? '' : 'disabled'),
            )
            .join('')}
          </div>
        </div>
        <div>
          <div class="u-row"><strong>${t('每月航迹', 'Flights by month')}</strong>${b('sources', t('查看出处', 'Sources') + ' ↗', 'vlink', 'trips')}</div>
          <div class="u-months">${model.months.map((m, i) => b('sources', `<span>${m.length || ''}</span><i style="height:${Math.max(2, (79 * m.length) / high)}px"></i><small>${i + 1}</small>`, '', String(i), `title="${months()[i]}" aria-label="${months()[i]} · ${m.length}" ${m.length ? '' : 'disabled'}`)).join('')}</div>
          <div class="u-facts">
            ${first ? b('source', `<span>${t('最早一张票', 'First ticket')}<b>${e(first.trip.world.name)}</b></span><small>${showDate(first.at, t)} ↗</small>`, '', 0) : ''}
            ${ranking.length ? b('sources', `<span>${t('常去的星球', 'Most visited')}<b>${e(ranking[0][0].world.name)}</b></span><small>× ${ranking[0][1]} ↗</small>`, '', 'worlds') : ''}
          </div>
          <p class="u-hint">${t('按本地日期计算，包含已收藏的专属星球、双人票和主动盖戳的回访。旧版经典票没有日期，不计入。', 'Counts dated, saved personal and pair flights plus stamped returns in local time. Undated classic tickets are excluded.')}</p>
        </div>
      </div>
      <div class="u-year-actions">
        ${b('journal', I('pen') + t('写年度手记', 'Write a reflection'), 'vbtn')}
        ${visits.length ? b('annualArt', I('frame') + t('年度海报', 'Year print'), 'vbtn') + b('annualFilm', I('orbitfilm') + t('制作年度纪念片', 'Make a film'), 'primary') : ''}
      </div>
      ${light.map((n) => b('journal', `<span>${e(n.text)}</span><small>${showDate(n.at, t)} ↗</small>`, 'u-footnote', n.id)).join('')}`,
      'u-wide',
    )
    $('#u-year').onchange = (ev) => open(ev.target.value)
  }
  function dataRows(group) {
    let rows = model.visits
    let name = t('已保存的旅程', 'Saved trips')
    if (group === 'events') {
      rows = model.events
      name = t('星球变化', 'Planet changes')
    }
    if (group === 'pair') {
      rows = rows.filter((v) => v.trip.pair)
      name = t('双人航线', 'Pair flights')
    }
    if (group === 'worlds') {
      name = t('按星球统计', 'By planet')
      rows = model.ranking.map(([trip, count]) => ({ trip, count }))
    }
    if (/^\d+$/.test(group)) {
      rows = model.months[Number(group)]
      name = months()[Number(group)]
    }
    panel(
      `${year}　/　${name}`,
      `${btnBack(t, 'yearBack', t('年度档案', 'Yearbook'))}
      <div class="u-source-list">${
        rows
          .map((v) => {
            const x = v.trip
            const op = v.event ? 'fromEvent' : v.count ? 'locate' : 'source'
            const key = v.event
              ? model.events.indexOf(v)
              : v.count
                ? x.uid
                : model.visits.indexOf(v)
            return b(
              op,
              `<span><strong>${e(x.world.name)}</strong>
         <small>${v.count ? t('已保存的旅程', 'Trips') + ' × ' + v.count : showDate(v.at, t) + '　/　' + (v.event ? (v.event.on ? '+ ' : '− ') + titleName(v.event.kind, t) : details(x).flight + ' · ' + details(x).seat + '　V.' + num(v.stage + 1))}</small></span>${I('next')}`,
              'u-item',
              key,
            )
          })
          .join('') || `<p>${t('这一年没有收藏新的旅行。', 'No saved flights that year.')}</p>`
      }</div>`,
    )
  }
  function entries(record) {
    return [
      ...new Set([...model.ranking.map(([x]) => x), ...model.events.map((v) => v.trip)]),
    ].filter((x) => !record || record.ids.includes(x.uid))
  }
  function compose(key = '', draft) {
    const record = notes().find((n) => n.id === key)
    id = key
    const list = entries()
    const content = draft ?? record?.text ?? ''
    if (!draft) chosen = new Set(record?.ids || list.filter((x) => !x.pair).map((x) => x.uid))
    panel(
      t('年度手记', 'Year notes'),
      `<div class="u-form">
      ${btnBack(t, 'yearBack', t('年度档案', 'Yearbook'))}
      <strong>${year}　/　${t('选出要记下的星球', 'Choose the planets to remember')}</strong>
      <div class="u-checks">${list.map((x) => `<label><input type="checkbox" value="${x.uid}" ${chosen.has(x.uid) ? 'checked' : ''}> ${e(x.world.name)} · ${details(x).flight}</label>`).join('')}</div>
      <label>${t('我的手记', 'My reflection')}<textarea rows="5" maxlength="480" id="u-reflection" placeholder="${t('最想带回地球的，是那一刻……', 'If I could take one moment home…')}">${e(content)}</textarea></label>
      <div class="u-row">${b('template', I('pen') + t('用事实起草', 'Local draft'), 'vlink')}
      ${ai.active() ? b('polish', I('star') + t('核对后请 AI 润色', 'Review for AI rewrite'), 'vlink') : ''}</div>
      <p>${t('起草会替换当前文字。手记单独保留，删除选中的星球也会清除关联手记。分享作品不会包含这些文字。', 'Drafting replaces your text. Deleting a selected planet removes linked notes. Reflections never appear in public exports.')}</p>
      ${b('saveYear', t('保存手记', 'Save reflection'), 'primary')}
      ${record ? b('removeYear', t('删除手记', 'Delete reflection'), 'u-danger') : ''}
      </div>`,
    )
  }
  function chosenFacts() {
    chosen = new Set([...document.querySelectorAll('.u-checks input:checked')].map((n) => n.value))
    if (!chosen.size) throw Error('empty')
    const rows = entries().filter((x) => chosen.has(x.uid))
    const r = report(rows, year)
    return t(
      year +
        ' 年，我保存了 ' +
        r.visits.length +
        ' 张登机牌，确认了 ' +
        r.events.length +
        ' 次星球变化。' +
        (r.first ? '第一张票的目的地是' + r.first.trip.world.name + '。' : ''),
      'In ' +
        year +
        ', I kept ' +
        r.visits.length +
        ' boarding passes and confirmed ' +
        r.events.length +
        ' changes.' +
        (r.first ? ' My first ticket took me to ' + r.first.trip.world.name + '.' : ''),
    )
  }
  return {
    year: () => open(),
    yearBack: () => open(year),
    sources: dataRows,
    source(i) {
      const v = model.visits[i]
      select(v.trip.uid)
      ctx.land(v.stage, v.swap)
    },
    fromEvent(i) {
      const v = model.events[i]
      select(v.trip.uid)
      ctx.timeline(v.stage)
    },
    annualArt: () => ctx.annual(model, false),
    annualFilm: () => ctx.annual(model, true),
    journal: (key) => compose(key),
    template() {
      $('#u-reflection').value = chosenFacts()
    },
    polish() {
      const facts = chosenFacts()
      const value = $('#u-reflection').value
      ai.ask(
        'year',
        { locale: locale(), facts },
        (x) => compose(id, x.text),
        () => compose(id, facts),
        () => compose(id, value),
      )
    },
    async saveYear() {
      chosenFacts()
      const text = prose($('#u-reflection').value, 480)
      await desk.library.saveReport({
        id: id || crypto.randomUUID(),
        ids: [...chosen],
        year: Number(year),
        text,
        at: Date.now(),
      })
      open(year)
      announce(t('手记已保存', 'Reflection saved'))
    },
    removeYear() {
      panel(
        t('删除这篇手记？', 'Delete this reflection?'),
        `<p>${t('星球和原始票据会保留。', 'Planets and tickets will be kept.')}</p><div class="u-row">${b('journal', t('取消', 'Cancel'), 'vlink', id)}${b('dropYear', t('确认删除', 'Delete'), 'primary', id)}</div>`,
      )
    },
    async dropYear(key) {
      await desk.library.removeReport(key)
      open(year)
    },
  }
}
