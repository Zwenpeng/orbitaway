import { details } from '../voyage/world.js'
import { escape as e } from '../voyage/ui.js'
import { cabinSound } from '../lounge.js'
import { backdrop, flatView } from './flat.js'
import { imprint, planetPrint } from './art.js'
import { logOf, lettersDue, lastTrip, effectsAt, catalogue, milestones } from './journal.js'
import { I, b, compact, iconButton as tool, showDate, isStill, btnBack, num, $ } from './ui.js'

function header(t, post, extras = '') {
  return `<div class="u-bar">${extras}
    <div class="u-desk">${compact('post', 'mail', t('时光邮局', 'Post office'), '', post ? 'data-unread="true"' : '')}
    ${compact('year', 'calendar', t('年度档案', 'Yearbook'))}
    ${compact('awards', 'award', t('成就', 'Badges'))}
    ${compact('theater', 'orbitfilm', t('放映厅', 'Cinema'))}</div></div>`
}
const mapTitle = (t) => I('galaxy') + t('我的宇宙', 'My universe')
function preview(node, info) {
  const c = node.getContext('2d')
  c.clearRect(0, 0, node.width, node.height)
  planetPrint(c, info, node.width / 2, node.height / 2, node.width * 0.254, { resolution: 86 })
}
export function observatory(ctx) {
  const { t, modal, desk, show, select, selected, latest, actions, closeOnExit, announce } = ctx
  let renderer,
    sound,
    flat = false,
    forced = false,
    all = false
  try {
    flat = localStorage.getItem('oa-sky-view') === '2D'
  } catch {}
  let filters = { text: '', group: '', order: 'recent' }
  let items = [],
    index = 0
  const group = () => desk.library.state.trips
  const badge = (x) => (x.pair ? t('双人航线', 'Duo') : t('专属星球', 'Solo'))
  const galaxyName = () => {
    const g = desk.profile().galaxy
    return g === '我的宇宙' || g === 'My universe' ? t('我的宇宙', 'My universe') : g
  }
  function openEmpty() {
    show(
      mapTitle(t),
      `<canvas class="u-sky" aria-hidden="true"></canvas>
      <div class="u-start"><small>ORBITAWAY　/　00</small>
      <h3>${t('你的宇宙，<br>等一颗星。', 'Every universe<br>starts with one.')}</h3>
      <p>${t('写下一件烦心事，登机去一颗新星球。点「收藏星球」，下次就能回来看看它怎样生长。', 'Turn a worry into a planet. Choose “Save planet” when you land. Come back to watch it grow.')}</p>
      ${b('depart', I('plane') + t('出发造星', 'Start a journey') + I('arrow'), 'u-main')}
      <button class="u-back" data-v="profile">${I('book')}${t('从备份恢复', 'Restore a backup')}</button></div>`,
      'observatory u-empty',
    )
    const node = $('.u-sky')
    const size = new ResizeObserver(() => backdrop(node, true))
    size.observe(node)
    closeOnExit(() => size.disconnect())
  }
  function menu(x) {
    const log = logOf(x)
    const flags = milestones(items)
    const board = all
    const long = x.world.name.length > (x.locale === 'zh' ? 6 : 14)
    const d = details(x)
    $('#u-title').innerHTML = `<div class="u-data">
      <small><i></i> ${board ? 'ORBITAWAY　/　ATLAS' : d.code + '　 /　 ' + d.flight + '　 ·　 ' + d.seat}</small>
      <h3 class="${long || board ? 'u-long' : ''}" lang="${board ? ctx.locale() : x.locale}">${e(board ? galaxyName() : x.world.name)}</h3>
      <p>${board ? t('每一次出发，都是一颗星球的诞生。', 'Every departure is the birth of a planet.') : e(x.world.tagline)}</p>
      <div class="u-meta">${board ? `<span>${items.length} ${t('颗星球', 'planets')}</span><i></i>${flags.filter(Boolean).length} / ${flags.length} ${t('枚勋章', 'badges')}` : `<span>${showDate(x.created, t)}</span><i></i>${badge(x)}<i></i>${t('第 ' + (log.events.length + 1) + ' 版', 'Ed. ' + (log.events.length + 1))}`}</div>
    </div>
    <div class="u-cta">
    ${
      board
        ? b('go', I('focus') + t('靠近星球', 'Fly closer'), 'u-main', x.uid) +
          b('artwork', I('frame') + t('宇宙海报', 'Star print'), 'u-soft', 'all')
        : b('land', I('rocket') + t('重访星球', 'Revisit'), 'u-main') +
          b('grow', I('grow') + t('让它生长', 'Evolve'), 'u-soft')
    }
    </div>
    <div class="u-minor">
      ${
        board
          ? b('library', I('lens') + t('查找星球', 'Find a planet')) +
            b('depart', I('plane') + t('再出发', 'Fly again'))
          : b('history', I('time') + t('时间轴', 'Timeline') + ' · ' + (log.events.length + 1)) +
            b('artwork', I('frame') + t('纪念品', 'Souvenirs')) +
            tool(
              'pin',
              'heart',
              log.pin ? t('取消星标', 'Unpin') : t('星标', 'Pin'),
              '',
              `aria-pressed="${log.pin}"`,
            )
      }
    </div>`
    $('.u-name').textContent = galaxyName() === t('我的宇宙', 'My universe') ? '' : galaxyName()
    $('[data-u="scope"]').innerHTML =
      I(board ? 'focus' : 'galaxy') +
      t(board ? '近景' : '全星系', board ? 'Close up' : 'All planets')
    const m = $('#u-pins')
    m.innerHTML = board
      ? b('go', `<i></i><span>${e(x.world.name)}</span>`, 'u-pin u-marker', x.uid)
      : x.world.landmarks
          .map((name, j) =>
            b(
              'place',
              `<i></i>${j === 1 ? `<span>${e(name)}</span>` : ''}`,
              'u-pin',
              j,
              `aria-label="${e(name)}" title="${e(name)}"`,
            ),
          )
          .join('')
    const list = $('#u-strip')
    const order = Array.from({ length: Math.min(7, items.length) }, (_, i) => {
      const start = Math.max(0, Math.min(index - 3, items.length - 7))
      return start + i
    })
    list.innerHTML = order
      .map((i) =>
        b(
          'go',
          `<canvas width="134" height="100" aria-hidden="true"></canvas><em>${e(items[i].world.name)}</em>`,
          'u-mini',
          items[i].uid,
          `aria-label="${e(items[i].world.name)}" aria-pressed="${index === i}" title="${e(items[i].world.name)}"`,
        ),
      )
      .join('')
    list.querySelectorAll('canvas').forEach((node, k) => preview(node, imprint(items[order[k]])))
    const current = list.querySelector('[aria-pressed=true]')
    list.scrollLeft = current.offsetLeft - list.clientWidth * 0.5 + current.offsetWidth * 0.5
    $('#u-number').textContent = num(index + 1) + ' / ' + num(items.length)
    $('#u-detail').hidden = true
    $('#u-detail').innerHTML = ''
    $('.u-world').classList.toggle('overview', board)
  }
  function locate(n, overview = false) {
    if (!items.length) return
    index = (n + items.length) % items.length
    all = overview
    const x = items[index]
    select(x.uid)
    menu(x)
    if (renderer) renderer.select(index, all)
  }
  function open() {
    if (!group().length) return openEmpty()
    items = catalogue(group())
    index = Math.max(
      0,
      items.findIndex((x) => x.uid === selected()),
    )
    select(items[index].uid)
    if (items.length === 1) all = false
    const due = lettersDue(items).length
    show(
      mapTitle(t),
      `
    <canvas class="u-sky" aria-hidden="true"></canvas>
    ${header(t, due, `<div class="u-identity"><span class="u-name"></span> <i>/</i> ${num(items.length)} ${t('颗星球', 'PLANETS')}</div>`)}
    <div class="u-world">
      <div class="u-visor">
        <div class="u-window"><canvas id="u-scene" tabindex="0" aria-label="${t('星系。方向键旋转，加减缩放。', 'Galaxy. Arrow keys to rotate, plus and minus to zoom.')}"></canvas></div>
        <div id="u-pins"></div><aside id="u-detail" hidden></aside>
        <div class="u-mode">${b('scope', I('galaxy') + t('全星系', 'All planets'))}${b('library', I('chart') + t('列表', 'List'))}</div>
        <div class="u-tools">
        ${tool('zoomin', 'zoomIn', t('放大', 'Zoom in'))}${tool('zoomout', 'zoomOut', t('缩小', 'Zoom out'))}${tool('reset', 'focus', t('复位', 'Reset view'))}
        ${tool('turn', 'rotate', t('旋转', 'Rotate'))}
        ${tool('sound', 'stopped', t('环境声', 'Ambience'), '', 'aria-pressed="false"')}
        </div>
        <div class="u-focus">${b('mode', '2D', 'u-view')}<span id="u-hint"></span></div>
      </div>
      <div id="u-title" aria-live="polite"></div>
    </div>
    <div class="u-dock">
    <div class="u-nav">${tool('prev', 'prev', t('上一颗', 'Previous'))}<b id="u-number"></b>${tool('next', 'next', t('下一颗', 'Next'))}</div>
    <div id="u-strip" role="group" aria-label="${t('切换星球', 'Select a planet')}"></div>
    ${b('depart', I('plane') + t('再出发', 'New flight'), 'u-flight')}
    </div><div class="u-info" hidden role="status"></div>`,
      'observatory',
    )
    if (items.length === 1) {
      $('.u-dock').classList.add('single')
      $('.u-nav').hidden = true
      $('[data-u="scope"]').hidden = true
      $('.u-mode').classList.add('single')
    }
    const sky = $('.u-sky')
    const bg = new ResizeObserver(() => backdrop(sky))
    bg.observe(sky)
    menu(items[index])
    const lifecycle = new AbortController()
    closeOnExit(() => {
      lifecycle.abort()
      sound?.()
      sound = undefined
      renderer?.dispose()
      renderer = null
      bg.disconnect()
    })
    modal.addEventListener(
      'keydown',
      (ev) => {
        if (ev.ctrlKey || ev.altKey || ev.metaKey) return
        if (ev.target.id === 'u-scene') {
          const steps = {
            ArrowLeft: [40, 0],
            ArrowRight: [-40, 0],
            ArrowUp: [0, 40],
            ArrowDown: [0, -40],
          }
          if (steps[ev.key]) {
            ev.preventDefault()
            renderer?.drag(...steps[ev.key])
            return
          }
        }
        const op = {
          ArrowLeft: 'prev',
          ArrowRight: 'next',
          '+': 'zoomin',
          '=': 'zoomin',
          '-': 'zoomout',
          0: 'reset',
        }[ev.key]
        if (op) {
          ev.preventDefault()
          actions[op]()
        }
      },
      { signal: lifecycle.signal },
    )
    createView()
  }
  function place(nodes, points, moving) {
    const w = $('.u-window').clientWidth
    nodes.forEach((node, j) => {
      const p = points[j]
      const hide = moving || !p?.visible
      if (node.hidden !== hide) node.hidden = hide
      if (hide) return
      const caption = node.lastElementChild
      if (caption?.tagName === 'SPAN') {
        node.classList.toggle('u-west', p.x > w - Math.min(228, w * 0.48))
        node.classList.toggle('u-south', p.y < 84)
      }
      node.style.transform = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0)`
    })
  }
  async function createView() {
    const panel = $('.u-window'),
      sky = $('.u-sky')
    renderer?.dispose()
    renderer = null
    const canvas = panel.firstElementChild.cloneNode(false)
    panel.replaceChildren(canvas)
    const fallback = () => {
      if (!canvas.isConnected) return
      forced = true
      flat = true
      createView()
    }
    const callback = {
      index,
      all,
      pick: (n) => locate(n),
      frame(positions, pins, moving, yaw, pitch, zoom, warp) {
        if (!canvas.isConnected) return
        const title = $('#u-pins')
        place(Array.from(title.children), all ? [positions[index]] : pins, moving)
        const a = Math.sin(yaw) * 1.8,
          b = Math.sin(pitch) * 1.4
        sky.style.transform = `scale(${1.06 + warp * 0.032}) translate(${a}%,${b}%)`
      },
      lost: fallback,
    }
    const low = (navigator.deviceMemory || 8) <= 2
    const simple = forced || flat || isStill() || low
    if (!simple) {
      try {
        const lib = await import('./gl.js')
        if (!canvas.isConnected) return
        callback.index = index
        callback.all = all
        renderer = lib.orbitView(canvas, items, callback)
      } catch {
        return fallback()
      }
    } else renderer = flatView(canvas, items, callback)
    const btn = $('[data-u=mode]')
    const disabled = forced || isStill() || low
    btn.disabled = disabled
    const label = simple ? '2D' : '3D'
    canvas.dataset.view = label
    btn.textContent = disabled ? '2D' : label + ' ⇄ ' + (simple ? '3D' : '2D')
    btn.title = disabled
      ? t('已采用轻量星图', 'Lightweight map')
      : t('切换显示方式', 'Change display mode')
    $('#u-hint').textContent = forced
      ? t('三维不可用，已切换至轻量星图', '3D unavailable · using the light map')
      : disabled
        ? t('轻量星图', 'Light map')
        : t('拖动旋转  ·  滚轮或双指缩放', 'Drag to orbit  ·  Scroll or pinch to zoom')
  }
  function library() {
    show(
      t('星球索引', 'Planet index'),
      `<div class="u-index">
    ${btnBack(t)}
    <div class="u-search">${I('lens')}<input id="u-query" value="${e(filters.text)}" autocomplete="off" placeholder="${t('搜星球、地标、航班或纪念品', 'Planet, landmark, flight or gift')}" aria-label="${t('搜索星球', 'Search planets')}"></div>
    <div class="u-filters">${[
      [
        'group',
        t('筛选', 'Filter'),
        [
          ['', t('所有星球', 'All planets')],
          ['pin', t('星标', 'Pinned')],
          ['pair', t('双人', 'Duo')],
          ['solo', t('单人', 'Solo')],
          ['grown', t('有变化', 'Evolved')],
        ],
      ],
      [
        'order',
        t('排序', 'Sort'),
        [
          ['recent', t('最近出发', 'Most recent')],
          ['first', t('最早出发', 'Earliest')],
          ['name', t('按名字', 'By name')],
        ],
      ],
    ]
      .map(
        ([key, label, opts]) =>
          `<select id="u-${key}" aria-label="${label}">${opts.map(([id, value]) => `<option value="${id}" ${id === filters[key] ? 'selected' : ''}>${value}</option>`).join('')}</select>`,
      )
      .join('')}
    <small role="status" id="u-total"></small></div>
    <div id="u-results"></div></div>`,
      'u-page u-directory',
    )
    function filter() {
      filters = {
        text: $('#u-query').value,
        group: $('#u-group').value,
        order: $('#u-order').value,
      }
      const data = catalogue(group(), filters.text, filters.group, filters.order)
      $('#u-total').textContent = data.length + ' / ' + group().length
      $('#u-results').innerHTML =
        data
          .map((x) => {
            const info = imprint(x)
            return b(
              'locate',
              `<i style="--glow:${info.haze};--shade:${info.tint};--spin:${info.tilt}rad"></i><span><b>${x.orbit?.pin ? '★  ' : ''}${e(x.world.name)}</b><small>${showDate(lastTrip(x), t)}　·　${badge(x)}　·　${details(x).flight}</small></span>${I('next')}`,
              'u-item',
              x.uid,
            )
          })
          .join('') ||
        `<p>${t('没有匹配的星球。试试其他关键词。', 'No matches. Try another word.')}</p>${b('cleanFilters', t('重置筛选', 'Clear filters'), 'vbtn')}`
    }
    $('#u-query').oninput = $('#u-group').onchange = $('#u-order').onchange = filter
    filter()
    $('#u-query').focus({ preventScroll: true })
  }
  return {
    open,
    resetFilters() {
      filters = { text: '', group: '', order: 'recent' }
      all = false
    },
    actions: {
      atlas: open,
      library,
      cleanFilters() {
        filters = { text: '', group: '', order: 'recent' }
        library()
      },
      locate(uid) {
        select(uid)
        all = false
        open()
      },
      prev: () => locate(index - 1, all),
      next: () => locate(index + 1, all),
      go: (uid) => locate(items.findIndex((x) => x.uid === uid)),
      scope: () => locate(index, !all),
      mode: () => {
        flat = !flat
        try {
          localStorage.setItem('oa-sky-view', flat ? '2D' : '3D')
        } catch {}
        return createView()
      },
      zoomin: () => renderer?.zoom(1.28),
      zoomout: () => renderer?.zoom(0.78),
      reset: () => renderer?.reset(),
      turn: () => renderer?.drag(-137, 0),
      sound() {
        const node = $('[data-u=sound]')
        function off() {
          sound?.()
          sound = undefined
          node.setAttribute('aria-pressed', 'false')
          node.innerHTML = I('stopped')
        }
        if (sound) return off()
        try {
          sound = cabinSound(window.AudioContext, latest().i, off)
          node.innerHTML = I('audio')
          node.setAttribute('aria-pressed', 'true')
        } catch {
          off()
          announce(t('此设备未能播放声音', 'Audio unavailable'))
        }
      },
      place(n) {
        const x = latest(),
          panel = $('#u-detail')
        panel.hidden = false
        panel.innerHTML =
          tool('dismiss', 'close', t('收起', 'Dismiss')) +
          `<small>${['09:00', '14:00', '19:30'][n]} / ${e(x.world.landmarks[n])}</small><p>${e(details(x).stops[n])}</p>`
      },
      dismiss: () => {
        $('#u-detail').hidden = true
      },
      async pin() {
        const x = latest()
        await ctx.change({ type: 'pin' })
        if (!$('#u-title')) return
        items[index] = desk.find(x.uid)
        const key = $('[data-u=pin]')
        key.setAttribute('aria-pressed', String(items[index].orbit.pin))
        key.title = items[index].orbit.pin ? t('取消星标', 'Unpin') : t('星标', 'Pin')
        key.setAttribute('aria-label', key.title)
        announce(items[index].orbit.pin ? t('已加入星标', 'Pinned') : t('已取消星标', 'Unpinned'))
      },
    },
  }
}
