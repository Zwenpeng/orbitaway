import { sharePlan, skyCode, readSky } from './share.js'
import { escape as e } from '../voyage/ui.js'
import { details } from '../voyage/world.js'
import { site } from '../assets.js'
import { prepare } from './print.js'
import { still, film, loop, videoType, sound } from './record.js'
import { b, btnBack, $, I, isStill, num, iconButton } from './ui.js'
import { backdrop, flatView } from './flat.js'

const blank = { names: false, words: false, link: false, music: false }
const duration = { print: 0, loop: 3, film: 12 }
export function cinema(ctx) {
  const { t, locale, panel, desk, selected, actions, closeOnExit, announce } = ctx
  let edit
  const formats = () => [
    ['print', 'frame', t('海报', 'Print'), 'PNG'],
    ['loop', 'rotate', t('动图', 'Loop'), 'GIF'],
    ['film', 'orbitfilm', t('短片', 'Film'), '12s'],
  ]
  function open(mode, group = false, year = '') {
    const flights = year ? group : desk.library.state.trips
    if (!flights.length) return actions.atlas()
    const active = selected()
    const rows = [...flights].sort((a, b) =>
      year ? 0 : Number(b.uid === active) - Number(a.uid === active),
    )
    const preset = group
      ? rows.filter((x) => !x.pair).slice(0, 12)
      : rows.slice(0, 1).filter((x) => !x.pair)
    const ids = new Set(preset.map((x) => x.uid))
    const flags = { ...blank }
    const readonly = () =>
      document.querySelectorAll(
        '.u-edit-controls input,.u-edit-controls button,.u-stage button,.u-stage input',
      )
    const options = [
      ['names', t('星球名字', 'Planet names')],
      ['words', t('首颗星球的票面、规定与纪念品', 'First ticket, rule & gift')],
      ['link', t('印上互动星图二维码', 'Add interactive star map QR')],
      ['music', t('原创配乐《初光》', 'Score · First Light')],
    ]
    const canPlay = !!window.AudioContext
    let link,
      painter,
      url,
      recording,
      request = 0,
      frame = 0,
      speaker,
      unit,
      playing = false,
      clock = 0
    const lifetime = new AbortController()
    const title = year
      ? year + '　/　' + t('年度纪念册', 'Year in orbit')
      : t('宇宙放映厅', 'Cosmic cinema')
    panel(
      title,
      `
      <div class="u-book-head">${year ? btnBack(t, 'yearBack', t('年度档案', 'Yearbook')) : btnBack(t)}<small>ORBITAWAY　/　STUDIO</small></div>
      <div class="u-cinema">
      <div class="u-stage">
        <div class="u-screen">
          <canvas id="u-preview" width="640" height="800" aria-label="${t('导出预览', 'Export preview')}"></canvas>
          <div id="u-blank"></div>
        </div>
        <div class="u-play">${iconButton('playClip', 'play', t('播放', 'Play'))}<input type="range" min="0" value="0" max="1000" id="u-seek" aria-label="${t('预览进度', 'Position')}"><span id="u-elapsed"></span></div>
      </div>
      <div class="u-edit-controls">
        <div class="u-formats">${formats()
          .map(([k, ico, name, type]) =>
            b('format', I(ico) + name + ' <small>' + type + '</small>', '', k),
          )
          .join('')}</div>
        <div class="u-pickbar"><strong>${t('选入作品', 'Cast')}</strong>
        <span id="u-cast"></span>
        ${b('oneStar', t('仅第一颗', 'First only'), 'vlink')}${b('manyStars', t('选取单人星球', 'Select solo'), 'vlink')}</div>
        <div class="u-checks" id="u-stars">${rows.map((x) => `<label><input type="checkbox" ${ids.has(x.uid) ? 'checked' : ''} value="${x.uid}"><span>${e(x.world.name)}</span><small>${x.pair ? t('双人 · ', 'Duo · ') : ''}${details(x).flight}</small></label>`).join('')}</div>
        <div class="u-options">${options.map(([key, name]) => `<label><input type="checkbox" id="u-${key}">${name}</label>`).join('')}</div>
        <div class="u-note" id="u-privacy"></div>
        <div class="u-note" id="u-dimensions"></div>
        <div class="u-output"><button type="button" class="primary" data-u="makeArt" disabled></button>
          ${b('skyLink', I('share') + t('复制星图链接', 'Copy sky link'), 'vbtn')}
        </div>
        <div id="u-link-copy" hidden><input type="text" readonly aria-label="${t('星图链接', 'Star map link')}"></div>
      </div>
      <div id="u-progress" hidden>
        <label for="u-meter">${t('正在制作。请留在这个页面。', 'Creating your file. Keep this tab in view.')}</label>
        <progress id="u-meter" max="100" value="0"></progress>
        ${b('cancelArt', t('取消', 'Cancel'), 'vlink')}
      </div>
      <div id="u-output" hidden></div></div>`,
      'u-wide u-booth',
    )
    const screen = $('#u-preview'),
      seek = $('#u-seek'),
      output = $('#u-output'),
      meter = $('#u-meter')
    const video = $('[data-u="makeArt"]'),
      copy = $('[data-u="skyLink"]'),
      progress = $('#u-progress')
    const hint = $('#u-privacy'),
      spec = $('#u-dimensions'),
      alert = $('.u-error')
    function discard() {
      const player = output.querySelector('video')
      if (player) {
        player.pause()
        player.removeAttribute('src')
        player.load()
      }
      output.hidden = true
      output.replaceChildren()
      if (url) URL.revokeObjectURL(url)
      url = null
    }
    function lock(active) {
      for (const el of readonly()) el.disabled = active
      progress.hidden = !active
      if (active) {
        meter.value = 0
        progress.scrollIntoView({ block: 'nearest' })
      } else ready()
    }
    function ready() {
      const ok = !!painter
      video.disabled = !ok || (mode === 'film' && !videoType(flags.music))
      copy.disabled = !ok
      seek.disabled = !ok
      $('[data-u=playClip]').disabled = !ok
      if (!canPlay) $('#u-music').disabled = true
    }
    function pause() {
      playing = false
      cancelAnimationFrame(frame)
      speaker?.close().catch(() => {})
      speaker = null
      const el = $('[data-u=playClip]')
      if (el) {
        el.innerHTML = I('play')
        el.title = el.ariaLabel = t('播放', 'Play')
      }
    }
    function elapsed() {
      if (!duration[mode]) return
      seek.value = String(Math.round(clock * 1000))
      $('#u-elapsed').textContent =
        (clock * duration[mode]).toFixed(1) + ' / ' + duration[mode] + 's'
    }
    function draw() {
      painter?.draw(screen, mode, clock)
      elapsed()
    }
    async function play() {
      if (playing) return pause()
      discard()
      playing = true
      const el = $('[data-u=playClip]')
      el.title = el.ariaLabel = t('暂停', 'Pause')
      el.innerHTML = I('pause')
      if (clock >= 0.999) clock = 0
      if (mode === 'film' && flags.music) {
        const local = new AudioContext()
        speaker = local
        try {
          await local.resume()
          const buffer = await sound(local, lifetime.signal)
          if (local !== speaker) return
          unit = local.createBufferSource()
          unit.buffer = buffer
          unit.connect(local.destination)
          unit.start(0, clock * 12)
        } catch {
          if (local === speaker) {
            pause()
            alert.textContent = t(
              '配乐无法读取，请检查资源或关闭配乐。',
              'Cannot read the music. Try a silent film.',
            )
          }
          return
        }
      }
      const start = performance.now() - clock * duration[mode] * 1000
      function tick(now) {
        if (!playing) return
        clock = Math.max(0, Math.min(1, (now - start) / duration[mode] / 1000))
        draw()
        if (clock < 1) frame = requestAnimationFrame(tick)
        else pause()
      }
      tick(performance.now())
    }
    async function refresh() {
      const r = ++request
      pause()
      discard()
      painter = link = null
      alert.textContent = ''
      $('#u-link-copy').hidden = true
      $('#u-link-copy input').value = ''
      for (const el of document.querySelectorAll('.u-formats button'))
        el.setAttribute('aria-pressed', String(el.dataset.key === mode))
      $('.u-play').hidden = mode === 'print'
      $('#u-words').parentElement.hidden =
        mode === 'loop' || (mode === 'print' && (year || ids.size > 1))
      $('#u-music').parentElement.hidden = mode !== 'film' || !canPlay
      const type = videoType(flags.music).split(';')[0].split('/')[1]?.toUpperCase()
      const ext = mode === 'film' ? type : mode === 'loop' ? 'GIF' : 'PNG'
      video.innerHTML =
        I(mode === 'film' ? 'orbitfilm' : 'frame') +
        t('制作 ', 'Create ') +
        (ext || t('短片', 'film'))
      spec.textContent =
        mode === 'print'
          ? 'PNG　·　1440 × 1800'
          : mode === 'loop'
            ? 'GIF　·　400 × 500　·　3 s'
            : type
              ? type +
                '　·　864 × 1080　·　12 s' +
                (window.VideoEncoder
                  ? ''
                  : t('　·　实时录制，流畅度取决于设备', ' · Real-time capture, device dependent'))
              : t(
                  '此浏览器可以预览短片。导出请使用支持录制的浏览器，或改用 GIF。',
                  'Film preview only. Try a browser with recording, or use GIF.',
                )
      $('#u-cast').textContent = ids.size + ' / 12'
      const pair = rows.some((x) => x.pair && ids.has(x.uid))
      hint.textContent =
        (pair
          ? t(
              '含双人星球，请先征得同行者同意。',
              'Ask your companion before sharing a duo planet. ',
            )
          : '') +
        t(
          '仅在本机制作。链接和二维码只含星球外观，不含文字。',
          'Created on this device. Links and QR codes carry planet visuals only.',
        ) +
        (flags.names || flags.words ? t('请核对画面上的文字。', ' Review the visible text.') : '') +
        (year ? t('数字按勾选范围统计。', ' Counts use the selected worlds.') : '')
      clock = mode === 'film' ? 0.158 : 0
      const blank = $('#u-blank')
      blank.hidden = false
      screen.hidden = true
      blank.textContent = ids.size
        ? t('正在排版…', 'Setting type…')
        : t('选一颗星球，开始制作。', 'Choose a planet to begin.')
      ready()
      if (!ids.size) return
      const projection = sharePlan(rows, [...ids], {
        ...flags,
        words: flags.words && !$('#u-words').parentElement.hidden,
        locale: locale(),
        year,
      })
      link = site + '?lang=' + locale() + '#sky/' + skyCode(projection)
      const reel = await prepare(projection, flags.link ? link : null)
      if (!screen.isConnected || r !== request || lifetime.signal.aborted) return
      painter = reel
      blank.hidden = true
      screen.hidden = false
      draw()
      ready()
    }
    function choose(which) {
      ids.clear()
      for (const [i, input] of [...document.querySelectorAll('#u-stars input')].entries()) {
        input.checked = ids.size < 12 && (which === 'first' ? i === 0 : !rows[i].pair)
        if (input.checked) ids.add(input.value)
      }
      return refresh()
    }
    for (const input of document.querySelectorAll('#u-stars input'))
      input.onchange = () => {
        if (!input.checked) ids.delete(input.value)
        else if (ids.size >= 12) {
          input.checked = false
          return announce(t('每份作品最多 12 颗星球。', 'Up to 12 planets per piece.'))
        } else ids.add(input.value)
        refresh().catch(ctx.error)
      }
    for (const [key] of options) {
      const field = $('#u-' + key)
      field.onchange = () => {
        flags[key] = field.checked
        refresh().catch(ctx.error)
      }
    }
    seek.oninput = () => {
      pause()
      discard()
      clock = Number(seek.value) / 1000
      draw()
    }
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) pause()
      },
      { signal: lifetime.signal },
    )
    function clear() {
      lifetime.abort()
      request++
      pause()
      discard()
      recording?.abort()
      painter = null
      edit = null
    }
    closeOnExit(clear)
    window.addEventListener(
      'pagehide',
      () => {
        pause()
        recording?.abort()
      },
      { signal: lifetime.signal },
    )
    function present(blob) {
      url = URL.createObjectURL(blob)
      const ext = blob.type.split('/')[1]
      const filename = 'OrbitAway-' + (year || 'Atlas') + '.' + ext
      const size = (blob.size / 1048576).toFixed(2) + ' MB'
      output.hidden = false
      output.innerHTML = `<div>${mode === 'film' ? `<video controls playsinline preload="metadata" src="${url}"></video>` : `<img alt="${t('成品', 'Finished file')}" src="${url}">`}</div>
        <section><small>${t('制作完成', 'READY')}　/　${ext.toUpperCase()} · ${size}</small>
        <strong>${t('带回地球，或送给朋友。', 'A little piece of space to take home.')}</strong>
        <a class="primary" download="${filename}" href="${url}">${I('save')}${t('下载作品', 'Download')}</a>
        </section>`
      if (navigator.canShare && window.File) {
        const payload = { files: [new File([blob], filename, { type: blob.type })] }
        if (navigator.canShare(payload)) {
          const share = document.createElement('button')
          share.className = 'vbtn'
          share.textContent = t('分享', 'Share')
          share.onclick = async () => {
            try {
              await navigator.share(payload)
            } catch (err) {
              if (err.name !== 'AbortError')
                announce(t('请先下载再分享', 'Download first to share this file'))
            }
          }
          output.lastElementChild.append(share)
        }
      }
      output.scrollIntoView({ block: 'nearest', behavior: isStill() ? 'instant' : 'smooth' })
    }
    async function make() {
      if (recording || !painter) return
      pause()
      discard()
      alert.textContent = ''
      recording = new AbortController()
      const { signal } = recording
      lock(true)
      let last = -1
      function status(f, node) {
        const pct = Math.round(f * 100)
        if (last === pct) return
        last = pct
        meter.value = pct
        if (node) {
          screen.getContext('2d').drawImage(node, 0, 0, screen.width, screen.height)
          clock = f
          elapsed()
        }
      }
      try {
        const result =
          mode === 'film'
            ? await film(painter, flags.music, signal, status)
            : mode === 'loop'
              ? await loop(painter, signal, status)
              : await still(painter)
        if (!signal.aborted) present(result)
      } catch (err) {
        if (!signal.aborted && screen.isConnected) {
          alert.textContent =
            err.message === 'interrupted'
              ? t(
                  '切换页面会中断录制，请保持放映厅在前台重试。',
                  'Recording paused in the background. Retry with the tab visible.',
                )
              : t(
                  '未能制作文件。请关闭配乐或改用其他格式后重试。',
                  'Could not encode your file. Retry without music or use another format.',
                )
          alert.scrollIntoView({ block: 'nearest' })
        }
      } finally {
        recording = null
        if (!lifetime.signal.aborted) {
          if (mode === 'film') {
            clock = 0.158
            draw()
          }
          lock(false)
        }
      }
    }
    edit = {
      format(k) {
        mode = k
        return refresh()
      },
      manyStars: () => choose('many'),
      oneStar: () => choose('first'),
      playClip: play,
      makeArt: make,
      cancelArt: () => recording?.abort(),
      async skyLink() {
        if (!link) return
        try {
          await navigator.clipboard.writeText(link)
          announce(t('已复制只含外观的星图链接。', 'Visual-only star map link copied.'))
        } catch {
          const input = $('#u-link-copy input')
          input.value = link
          input.parentElement.hidden = false
          input.focus()
          input.select()
        }
      },
    }
    return refresh()
  }
  return {
    annual: (model, film) =>
      open(
        film ? 'film' : 'print',
        model.ranking.map(([x]) => x),
        String(model.year),
      ),
    actions: {
      theater: () => open('film'),
      artwork: (scope) => open('print', scope === 'all'),
      ...Object.fromEntries(
        ['format', 'manyStars', 'oneStar', 'playClip', 'makeArt', 'cancelArt', 'skyLink'].map(
          (k) => [k, (...args) => edit?.[k](...args)],
        ),
      ),
    },
  }
}

export function receive(ctx, code) {
  const { t, show, closeOnExit, panel } = ctx
  let rows
  try {
    rows = readSky(code)
  } catch {
    panel(
      t('星图未能送达', 'Map unavailable'),
      `<p>${t('链接不完整或版本不受支持。请让朋友重新分享。', 'The link is incomplete or unsupported. Ask your friend to share a new copy.')}</p>${b('depart', t('自己造一颗星', 'Create a planet'), 'primary')}`,
    )
    return
  }
  let idx = 0,
    all = rows.length > 1,
    view,
    dead = false
  const btn = (op, icon, label) =>
    `<button data-guest="${op}" aria-label="${label}" title="${label}" class="u-icon">${I(icon)}</button>`
  show(
    I('orbit') + t('星际来件', 'Sky mail'),
    `<canvas class="u-sky" aria-hidden="true"></canvas><div class="u-bar"></div>
    <div class="u-world"><div class="u-visor">
      <div class="u-window"><canvas id="u-public" tabindex="0" aria-label="${t('拖动旋转星图', 'Drag to orbit')}"></canvas></div>
      <div class="u-tools">
        ${btn('minus', 'zoomOut', t('缩小', 'Zoom out'))}${btn('plus', 'zoomIn', t('放大', 'Zoom in'))}
        ${btn('reset', 'focus', t('复位', 'Reset view'))}
      </div>
    </div>
    <section id="u-title"><div class="u-data">
      <small><i></i>ORBITAWAY　/　${num(rows.length)}</small>
      <h3 class="u-long">${t('有人寄来<br>一片宇宙。', 'A universe,<br>sent to you.')}</h3>
      <p>${t('拖动，靠近，看看朋友收藏的星光。这张星图没有附上文字，也不会写入你的护照。', 'Turn the sky and zoom in on a friend’s worlds. This visual postcard carries no messages and adds nothing to your passport.')}</p></div>
      <div class="u-cta">${b('depart', I('rocket') + t('我也要造星', 'Create mine'), 'u-main')}
      ${rows.length > 1 ? ' <button class="u-soft" data-guest="map"></button>' : ''}</div>
    </section></div>
    <div class="u-dock">${rows.length > 1 ? btn('prev', 'prev', t('上一颗', 'Previous')) : ''}<strong id="u-guest-index"></strong>${rows.length > 1 ? btn('next', 'next', t('下一颗', 'Next')) : ''}</div>`,
    'observatory u-mail-sky',
  )
  const sky = $('.u-sky'),
    holder = $('.u-window')
  const bg = new ResizeObserver(() => backdrop(sky))
  bg.observe(sky)
  function update() {
    const button = $('[data-guest=map]')
    if (button)
      button.innerHTML = all
        ? I('focus') + t('靠近星球', 'Fly closer')
        : I('galaxy') + t('全星系', 'All planets')
    $('#u-guest-index').textContent = all
      ? t('全部 ' + rows.length + ' 颗星球', 'All ' + rows.length + ' planets')
      : num(idx + 1) + ' / ' + num(rows.length)
  }
  function select(j, overview = false) {
    idx = (j + rows.length) % rows.length
    all = overview
    update()
    view?.select(idx, all)
  }
  const commands = {
    prev: () => select(idx - 1),
    next: () => select(idx + 1),
    map: () => select(idx, !all),
    minus: () => view?.zoom(0.81),
    plus: () => view?.zoom(1.23),
    reset: () => view?.reset(),
  }
  for (const el of document.querySelectorAll('[data-guest]'))
    el.onclick = commands[el.dataset.guest]
  closeOnExit(() => {
    dead = true
    view?.dispose()
    bg.disconnect()
  })
  update()
  async function start(simple) {
    if (dead) return
    view?.dispose()
    view = null
    const screen = holder.firstElementChild.cloneNode(false)
    holder.replaceChildren(screen)
    const hooks = { index: idx, all, pick: select, frame: () => {}, lost: () => start(true) }
    screen.onkeydown = (ev) => {
      const key = { ArrowRight: 'next', ArrowLeft: 'prev', '-': 'minus', '+': 'plus', 0: 'reset' }[
        ev.key
      ]
      if (key) {
        ev.preventDefault()
        commands[key]()
      }
    }
    if (simple) {
      view = flatView(screen, rows, hooks)
      screen.dataset.view = '2D'
      return
    }
    try {
      const mod = await import('./gl.js')
      if (dead || !screen.isConnected) return
      view = mod.orbitView(screen, rows, { ...hooks, index: idx, all })
      screen.dataset.view = '3D'
    } catch {
      start(true)
    }
  }
  start(isStill() || (navigator.deviceMemory || 8) <= 2)
}
