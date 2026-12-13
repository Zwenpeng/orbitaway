import { icon, picture } from './ui.js'

// Each cabin has a three-part activity that can be done from a seat.
const activities = {
  EOD: [
    [
      '打卡下班',
      '把手从键盘或手机上挪开。想象自己刚跳上开往海边的末班电车。',
      'Clock out',
      'Let your hands rest. Imagine catching the last tram to the coast.',
    ],
    [
      '收集晚霞',
      '从身边找出三种颜色，给它们排个顺序，拼成一片晚霞。',
      'Collect a sunset',
      'Find three colors around you. Put them in the order you’d like to see in the evening sky.',
    ],
    [
      '交接给明天',
      '挑一件可以明天再做的事。在心里给它盖个“明天见”的章。',
      'Hand over to tomorrow',
      'Pick something that can wait. Give it a little “See you tomorrow” stamp.',
    ],
  ],
  DND: [
    [
      '暂时失联',
      '把通知暂时收起来。找个舒服的姿势，想象脚下就是一片沙滩。',
      'Go off the air',
      'Hide your notifications for a bit. Settle in and picture sand under your feet.',
    ],
    [
      '收听海岛',
      '听一听身边最远的声音，再找找离你最近的声音。',
      'Tune in to the island',
      'Listen for the farthest sound you can hear. Now notice the closest one.',
    ],
    [
      '留一封回信',
      '选一条可以晚点回复的消息。让它坐上下一班渡船。',
      'Send by ferry',
      'Pick one message that can wait. Picture it sailing away on the next ferry.',
    ],
  ],
  ZZZ: [
    [
      '云床试躺',
      '找个有支撑的位置坐好，松开手指。云床服务员会替你调好枕头。',
      'Try a cloud bed',
      'Settle into your seat and uncurl your fingers. A cloud attendant will fluff your pillow.',
    ],
    [
      '替猫值班',
      '看看画里的猫。让目光停在月亮上，或者闭一会儿眼睛。',
      'Watch over the cat',
      'Let the cat sleep. Rest your gaze on the crescent moon or close your eyes for a little while.',
    ],
    [
      '收好一朵云',
      '慢慢活动手指，想象把最软的一朵云装进回程的口袋。',
      'Pack a cloud',
      'Slowly wiggle your fingers. Tuck the softest cloud into your pocket for the trip home.',
    ],
  ],
  TBD: [
    [
      '合上草稿',
      '把手从工作上移开，隔着窗户或房间，挑一个远处的物件。',
      'Close the draft',
      'Step away from the draft. Pick a distant object outside or across the room.',
    ],
    [
      '三字小书',
      '用三个字给它取个书名。要是实在想不出，就叫《再等等》。',
      'Write a tiny book',
      'Give it a three-word title. If you get stuck, call it “Ask Me Tomorrow.”',
    ],
    [
      '留个书签',
      '想一个回来后很容易做的小动作，比如写下一个标题。先别动笔。',
      'Leave a bookmark',
      'Choose one easy step for later, such as writing a heading. Leave it for your return.',
    ],
  ],
  BAY: [
    [
      '听见回声',
      '想一个让你觉得熟悉的声音。是门铃、脚步，还是厨房里的动静？',
      'Find an echo',
      'Recall a familiar sound. A doorbell, a footstep, or a clatter in the kitchen?',
    ],
    [
      '点一盏灯',
      '在心里给想念的人或地方留一句话。也可以只留给自己。',
      'Light the beacon',
      'Think of one line for someone or somewhere you miss. It can be a line just for you.',
    ],
    [
      '寄给鲸鱼',
      '把那句话交给经过的鲸鱼。想留下它的话，休息结束后可以写张明信片。',
      'Whale mail',
      'Give your line to a passing whale. You can write it on a postcard after the break.',
    ],
  ],
  BUN: [
    [
      '面包出炉',
      '想起一种你喜欢的味道。面包店今天刚好烤出了这种香气。',
      'Fresh from the oven',
      'Bring a favorite smell to mind. The bakery has just made a fresh batch of it.',
    ],
    [
      '零元菜单',
      '找一样今天没花钱就享受到的小事，比如一阵风或一段有趣的对话。',
      'Read the free menu',
      'Remember something good today that cost nothing, like a breeze or a funny conversation.',
    ],
    [
      '外带一份',
      '再给自己点一份不花钱的小快乐。选个今天就能做的，打包带走。',
      'Order to go',
      'Choose another small, free pleasure you could enjoy today. Take it home with you.',
    ],
  ],
  MAY: [
    [
      '暂缓选站',
      '把一个暂时没答案的问题放在想象中的行李架上。先坐下来看看窗外。',
      'No destination yet',
      'Put an open question on the imaginary luggage rack. Look out of the window for a while.',
    ],
    [
      '沿路看风景',
      '找一条弯曲的线，顺着它慢慢看过去。它会把小火车带去哪儿？',
      'Follow the tracks',
      'Find a curved line nearby and follow it with your eyes. Where would it take the train?',
    ],
    [
      '下一小站',
      '想一件能试试看、随时可以改变主意的小事。这一站就到这里。',
      'One short stop',
      'Think of one small thing you can try and change your mind about. That’s far enough for now.',
    ],
  ],
  POP: [
    [
      '汽水装瓶',
      '想象把刚才那股气倒进汽水瓶。看看瓶子里会冒出什么颜色的泡泡。',
      'Bottle your fizz',
      'Imagine pouring your frustration into a bottle of soda. What color are the bubbles?',
    ],
    [
      '起个怪名字',
      '把手掌摊开，给这瓶汽水取个离谱的名字。“火山咕嘟水”怎么样？',
      'Name your soda',
      'Uncurl your hands and invent a ridiculous name for the soda. How about “Volcano Burp”?',
    ],
    [
      '放飞泡泡',
      '在心里拧开瓶盖，挑一颗泡泡，看它越飘越高，最后轻轻破掉。',
      'Let a bubble go',
      'Picture opening the bottle. Follow one bubble as it drifts upward and quietly pops.',
    ],
  ],
  DAY: [
    [
      '游园寻宝',
      '在周围找出一个圆形、一个三角形，还有一个奇怪的不规则图形。',
      'Scavenger hunt',
      'Look around for a circle, a triangle and a delightfully odd shape.',
    ],
    [
      '设计游乐场',
      '把这三个形状拼成一台新游乐设施。它是怎么转起来的？',
      'Design a ride',
      'Turn those three shapes into a new carnival ride. How does it spin?',
    ],
    [
      '带走星期八',
      '挑一件今天可以换个做法的小事，比如回家时试试另一条路。',
      'Keep the extra day',
      'Pick one ordinary thing to do differently today. Maybe take a new route home.',
    ],
  ],
}

// Use a deadline so that throttled background tabs catch up on their next tick.
// Pause preserves the fraction of a second remaining. Completion fires once per run.
export function loungeClock(minutes, now = () => Date.now()) {
  const duration = minutes * 60000
  let left = duration
  let deadline
  let state = 'ready'
  return (action = 'tick') => {
    const time = now()
    let completed = false
    if (action === 'reset') {
      state = 'ready'
      left = duration
    } else if (state === 'running') {
      left = Math.max(0, Math.min(left, deadline - time))
      if (!left) {
        state = 'done'
        completed = true
      } else if (action === 'pause') state = 'paused'
    } else if (
      (action === 'start' && state !== 'paused') ||
      (action === 'resume' && state === 'paused')
    ) {
      if (action === 'start') left = duration
      deadline = time + left
      state = 'running'
    }
    const elapsed = duration - left
    return {
      state,
      completed,
      seconds: Math.ceil(left / 1000),
      progress: elapsed / duration,
      step: Math.min(2, Math.floor((3 * elapsed) / duration)),
    }
  }
}

// Filtered noise with a very slow swell. No audio is created before a user gesture.
export function cabinSound(Audio, index, failed) {
  const ctx = new Audio()
  try {
    const source = ctx.createBufferSource()
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
    const noise = buffer.getChannelData(0)
    for (let i = 0; i < noise.length; i++) noise[i] = Math.random() * 2 - 1
    source.buffer = buffer
    source.loop = true

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.Q.value = -3
    filter.frequency.value = [520, 790, 390, 870, 610, 490, 700, 940, 560][index]
    const level = ctx.createGain()
    level.gain.value = 0.085
    const swell = ctx.createOscillator()
    swell.frequency.value = 1 / (7 + (index % 4))
    const depth = ctx.createGain()
    depth.gain.value = 0.035
    swell.connect(depth).connect(level.gain)
    const output = ctx.createGain()
    output.gain.value = 0
    output.gain.setTargetAtTime(1, ctx.currentTime, 0.25)
    source.connect(filter).connect(level).connect(output).connect(ctx.destination)
    source.start()
    swell.start()
    ctx.resume().catch(failed)
    return () => {
      output.gain.setTargetAtTime(0, ctx.currentTime, 0.025)
      setTimeout(() => ctx.close().catch(() => {}), 150)
    }
  } catch (error) {
    ctx.close().catch(() => {})
    throw error
  }
}

const play =
  '<svg class="ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 3v18l15-9Z"/></svg>'
const pause =
  '<svg class="ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 4h5v16H5zm9 0h5v16h-5z"/></svg>'

export function openLounge({ d, lang, show, onComplete }) {
  const t = (zh, en) => (lang === 'zh' ? zh : en)
  const steps = activities[d.code]
  const minuteLabel = t('分钟', 'min')
  let minutes = 1
  let clock = loungeClock(minutes)
  show(
    t('星际休息舱', 'Orbital lounge'),
    `
    <div class="lounge-session" style="--lounge-color:${d.color}">
      <div class="lounge-window">
        ${picture(d.i)}
        <span class="lounge-station">${icon('star')} ${d.name} · ${d.code}</span>
        <span role="timer" aria-label="${t('剩余时间', 'Time left')}" data-time></span>
        <button data-lounge="sound" aria-label="${t('环境音', 'Ambient sound')}" aria-pressed="false">
          <svg class="ico" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none" aria-hidden="true">
            <path d="M2 10v4m5-8v12m5-15v18m5-15v12m5-8v4"/>
          </svg><span></span>
        </button>
      </div>
      <div class="lounge-route" aria-hidden="true"><b></b><i></i><i></i>${icon('plane')}</div>
      <div class="lounge-activity" role="status" aria-atomic="true">
        <div><strong></strong><small></small></div><p></p>
      </div>
      <div class="lounge-duration" role="group" aria-label="${t('休息时长', 'Break length')}">
        ${[1, 3, 5].map((n) => `<button data-minutes="${n}">${n} ${minuteLabel}</button>`).join('')}
      </div>
      <div class="lounge-controls">
        <button class="primary" data-lounge="start"></button>
        <button data-lounge="reset" aria-label="${t('重置计时', 'Reset timer')}">${icon('refresh')}${t('重置', 'Reset')}</button>
        <button class="primary" data-do="postcard" hidden>${icon('pen')}${t('写一张明信片', 'Write a postcard')}</button>
      </div>
      <div class="lounge-foot"></div>
    </div>`,
    'lounge',
  )
  const modal = document.querySelector('#modal')
  const root = modal.querySelector('.lounge-session')
  const find = (selector) => root.querySelector(selector)
  const control = find('.lounge-controls button')
  const reset = find('[data-lounge="reset"]')
  const postcard = find('[data-do="postcard"]')
  const sound = find('[data-lounge="sound"]')
  const audio = window.AudioContext || window.webkitAudioContext
  const events = new AbortController()
  const options = { signal: events.signal }
  let interval, stopSound, visualStep
  let unavailable = !audio
  let enabled = false

  function updateSound() {
    const active = enabled && ['ready', 'running'].includes(root.dataset.state)
    if (!active && stopSound) {
      stopSound()
      stopSound = null
    }
    if (active && !stopSound) {
      const failed = () => {
        if (events.signal.aborted) return
        unavailable = true
        enabled = false
        updateSound()
      }
      try {
        stopSound = cabinSound(audio, d.i, failed)
      } catch {
        failed()
        return
      }
    }
    sound.disabled = unavailable
    sound.hidden = root.dataset.state === 'done'
    sound.setAttribute('aria-pressed', String(enabled))
    sound.querySelector('span').textContent = unavailable
      ? t('音效不可用', 'No audio')
      : active
        ? t('环境音开', 'Sound on')
        : enabled
          ? t('已暂停', 'Paused')
          : t('环境音关', 'Sound off')
  }

  function render(action) {
    if (!root.isConnected || !modal.open) return dispose()
    const { state, completed, seconds, progress, step } = clock(action)
    const changed = root.dataset.state !== state
    const done = state === 'done'
    const running = state === 'running'
    const paused = state === 'paused'
    root.dataset.state = state
    const mm = String(Math.floor(seconds / 60)).padStart(2, '0')
    const ss = String(seconds % 60).padStart(2, '0')
    const time = find('[data-time]')
    if (time.textContent !== mm + ':' + ss) time.textContent = mm + ':' + ss
    find('.lounge-route').style.setProperty('--progress', progress * 100 + '%')
    if (changed || step !== visualStep) {
      visualStep = step
      const [titleZh, textZh, titleEn, textEn] = steps[step]
      find('.lounge-activity strong').textContent = done
        ? t('休息完成', 'Break complete')
        : t(titleZh, titleEn)
      find('.lounge-activity small').textContent = done
        ? '★ ' + d.code + ' ★'
        : paused
          ? t('已暂停', 'PAUSED')
          : '0' + (step + 1) + ' / 03'
      find('.lounge-activity p').textContent = done
        ? t(
            '已获得' + d.name + '的休息星章。回到地球前，给自己或朋友留句话吧。',
            'You earned the ' +
              d.name +
              ' rest star. Send a note to yourself or a friend before heading home.',
          )
        : t(textZh, textEn)
    }
    if (changed || action === 'reset') {
      clearInterval(interval)
      if (running) interval = setInterval(render, 250)
      if (done || (action === 'reset' && changed)) enabled = false
      updateSound()
      control.dataset.lounge = running ? 'pause' : paused ? 'resume' : 'start'
      control.classList.toggle('primary', !done)
      control.innerHTML = running
        ? pause + t('暂停', 'Pause')
        : done
          ? icon('refresh') + t('再来一次', 'Again')
          : play + (paused ? t('继续休息', 'Resume') : t('开始休息', 'Start break'))
      reset.disabled = state === 'ready'
      reset.hidden = done
      postcard.hidden = !done
      find('.lounge-duration').hidden = done
      find('.lounge-foot').textContent = done
        ? ''
        : paused
          ? t('计时已暂停。重置后可以调整时长。', 'Paused. Reset to change the duration.')
          : t(
              '切换标签页仍会计时。关闭休息舱会结束这次休息。',
              'The timer runs in other tabs. Closing the lounge ends this break.',
            )
      for (const btn of root.querySelectorAll('[data-minutes]')) {
        btn.disabled = running || paused
        btn.setAttribute('aria-pressed', String(Number(btn.dataset.minutes) === minutes))
      }
    }
    if (completed) onComplete?.(minutes)
  }

  function dispose() {
    if (events.signal.aborted) return
    clearInterval(interval)
    observer.disconnect()
    events.abort()
    stopSound?.()
  }

  // Other dialogs reuse the same element without dispatching a close event.
  const observer = new MutationObserver(() => {
    if (!root.isConnected) dispose()
  })
  observer.observe(modal, { childList: true })
  modal.addEventListener(
    'close',
    () => {
      if (!modal.open || !root.isConnected) dispose()
    },
    options,
  )
  window.addEventListener(
    'pagehide',
    () => {
      dispose()
      if (root.isConnected) modal.close()
    },
    options,
  )
  document.addEventListener('visibilitychange', () => render(), options)
  root.addEventListener(
    'click',
    (event) => {
      const btn = event.target.closest('button')
      if (!btn || btn.disabled) return
      if (btn.dataset.minutes) {
        if (minutes === Number(btn.dataset.minutes)) return
        minutes = Number(btn.dataset.minutes)
        clock = loungeClock(minutes)
        render('reset')
      } else if (btn === sound) {
        enabled = !enabled
        updateSound()
      } else if (btn === postcard) dispose()
      else render(btn.dataset.lounge)
    },
    options,
  )
  render()
}
