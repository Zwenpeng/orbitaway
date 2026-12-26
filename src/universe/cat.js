import { escape as e, cat } from '../voyage/ui.js'
import { details } from '../voyage/world.js'
import { logOf, prose } from './journal.js'
import { I, b, btnBack, $, showDate } from './ui.js'

export function companion(ctx) {
  const { desk, latest, t, panel, change, ai, current, select, announce } = ctx
  const { library } = desk
  const enabled = () => library.state.memory
  let target, rev, rememberId
  function memory() {
    const x = latest(),
      o = logOf(x)
    rev = o.rev
    target = x.uid
    panel(
      t('宇航猫的记忆', 'Cat’s memories'),
      `
      <div class="u-form">
      ${btnBack(t, 'history', t('时间轴', 'Timeline'))}
      <div class="u-catch">${cat()}<p>${t('你说记住的，我才收进小口袋。', 'I keep only what you ask me to remember.')}</p></div>
      <strong>${t('本机记忆', 'On-device memory')} · ${enabled() ? t('已开启', 'On') : t('已关闭', 'Off')}</strong>
      <p>${t('单独为每颗星球保存片段。开启后，导览时可选一条引用。关闭后停止引用，原片段仍可管理。调用模型前会另行核对。', 'Separate notes for each planet. When enabled, choose one to use on a tour. Switching off keeps notes for review, with no recall. Model requests require a separate check.')}</p>
      ${b('toggleMemory', enabled() ? t('停用记忆', 'Turn off') : t('启用本机记忆', 'Enable on this device'), 'vbtn')}
      <div class="u-row"><strong>${e(x.world.name)}</strong><small>${o.memories.length} / 12</small></div>
      ${o.memories.map((m) => `<div class="u-memory"><small>${showDate(m.at, t)}</small><p>${e(m.text)}</p><div class="u-row">${enabled() ? b('editMemory', I('pen') + t('修改', 'Edit'), 'vlink', m.id) : ''}${b('forgetMemory', t('忘记这条', 'Forget'), 'u-danger', m.id)}</div></div>`).join('')}
      ${enabled() && o.memories.length < 12 ? b('editMemory', t('记住一件事', 'Remember something'), 'primary') : ''}</div>`,
    )
  }
  function guide() {
    const x = current()
    const saved = desk.find(x.uid)
    const mem = enabled() && saved ? logOf(saved).memories : []
    panel(
      t('宇航猫导览', 'Cat’s guide'),
      `<div class="u-form">
      <div class="u-catch">${cat()}<p>${t('你想去哪里？今天我带路。', 'Where to? I’ve got the map.')}</p></div>
      <strong>${e(x.world.resident)} · ${e(x.world.name)}</strong>
      <div class="u-stories">${[t('推荐一站', 'Pick a stop'), t('讲个故事', 'A local tale'), t('找找纪念品', 'Find my gift')].map((v, i) => b('tell', v, 'vbtn', i)).join('')}</div>
      ${mem.length ? `<label>${t('本次引用的记忆', 'Use a memory once')}<select id="u-recall"><option value="">${t('不引用', 'None')}</option>${mem.map((m) => `<option value="${m.id}">${e(m.text)}</option>`).join('')}</select></label>` : ''}
      <div id="u-response" aria-live="polite"></div>
      ${ai.active() ? `<label>${t('也可以直接问宇航猫', 'Or ask Cat a question')}<input id="u-ask" autocomplete="off" maxlength="90" placeholder="${t('在这里，星星可以带走吗？', 'May I keep a star?')}"></label>${b('askCat', I('star') + t('核对并提问', 'Review question'), 'vbtn')}` : ''}
      <div class="u-row">${saved ? b('ticketMemory', I('pen') + t('管理记忆', 'Memory'), 'vlink', x.uid) : `<button class="vlink" data-v="saveWorld">${t('收藏后可添加记忆', 'Save to add memories')}</button>`}
      <button data-v="mail" class="vbtn">${I('mail')}${t('去邮局', 'Post office')}</button></div></div>`,
    )
    tell('0')
  }
  function recall() {
    const x = desk.find(current().uid)
    const id = $('#u-recall')?.value
    return enabled() && x && id ? logOf(x).memories.find((m) => m.id === id)?.text || '' : ''
  }
  function tell(i) {
    const x = current(),
      d = details(x),
      r = recall()
    const zh = x.locale === 'zh'
    const local = (a, b) => (zh ? a : b)
    const text = [
      d.stops[new Date().getHours() < 12 ? 0 : new Date().getHours() < 18 ? 1 : 2],
      local(
        '昨天，' +
          x.world.resident +
          '在' +
          x.world.landmarks[0] +
          '挂出了一块木牌，上面写着「' +
          d.law +
          '」路过的人都放慢了脚步。轮到我的时候，木牌已经睡着了。',
        'Yesterday, ' +
          x.world.resident +
          ' put up a sign at ' +
          x.world.landmarks[0] +
          '. “' +
          d.law +
          '” Everyone slowed down to read it. By the time I arrived, the sign had fallen asleep.',
      ),
      local(
        '你在' +
          x.world.landmarks[2] +
          '的寄存柜里留了件东西。是' +
          d.gift +
          '。我把钥匙放在了登机牌背后。',
        'Check your locker at ' +
          x.world.landmarks[2] +
          '. There’s ' +
          d.gift +
          ' inside. I taped the key to the back of your pass.',
      ),
    ][Number(i)]
    $('#u-response').innerHTML =
      `${r ? '<small>' + t('你让我记住', 'You asked me to remember') + '</small><p>' + e(r) + '</p>' : ''}<p>${e(text)}</p><small>${t('本机导览 · 虚构故事', 'Local guide · Fiction')}</small>`
    document
      .querySelectorAll('[data-u=tell]')
      .forEach((node) => node.setAttribute('aria-pressed', String(node.dataset.key === i)))
  }
  function verify() {
    if (target !== latest().uid) throw Error('conflict')
  }
  return {
    memory,
    guide,
    tell,
    ticketMemory(id) {
      select(id)
      memory()
    },
    async toggleMemory() {
      verify()
      await library.memory(!enabled())
      memory()
      announce(enabled() ? t('记忆已开启', 'Memory enabled') : t('不再引用记忆', 'Recall is off'))
    },
    editMemory(id) {
      verify()
      rememberId = id
      const value = logOf(latest()).memories.find((m) => m.id === id)
      panel(
        t('记住一件事', 'Keep a memory'),
        `<div class="u-form">
       <label>${e(latest().world.name)}<textarea id="u-thought" rows="3" maxlength="180" placeholder="${t('比如「下次来，想看一场流星雨」', 'Next time, I’d like to see a meteor shower.')}" autocomplete="off">${e(value?.text || '')}</textarea></label>
       <p>${t('确认后仅保存上面这段话。随时可以让宇航猫忘记。', 'Only the words above will be saved. Forget them at any time.')}</p>
       ${b('storeMemory', t('确认记住', 'Remember this'), 'primary') + b('memory', t('取消', 'Cancel'), 'vlink')}</div>`,
      )
    },
    async storeMemory() {
      verify()
      await change({ type: 'remember', id: rememberId, text: prose($('#u-thought').value) }, rev)
      memory()
    },
    forgetMemory(id) {
      verify()
      panel(
        t('忘记这条记忆？', 'Forget this memory?'),
        `<p>${t('仅删除这台设备上的片段。已导出的文件和账号副本仍会保留。', 'Deletes this device’s note. Previous downloads and account copies remain.')}</p><div class="u-row">${b('memory', t('取消', 'Cancel'), 'vlink') + b('removeMemory', t('确认忘记', 'Forget'), 'primary', id)}</div>`,
      )
    },
    async removeMemory(id) {
      verify()
      await change({ type: 'delete', field: 'memories', id }, rev)
      memory()
    },
    askCat() {
      const x = current(),
        d = details(x)
      const input = {
        locale: ctx.locale(),
        planet: d.name,
        rule: d.law,
        landmarks: x.world.landmarks,
        question: prose($('#u-ask').value, 90),
      }
      const r = recall()
      if (r) input.memory = r.replace(/\n/g, ' ')
      ai.ask(
        'companion',
        input,
        ({ text }, source) => {
          guide()
          $('#u-response').innerHTML =
            `<p>${e(text)}</p><small>${e(source)} · ${t('虚构导览', 'Fictional tour')}</small>`
        },
        guide,
        guide,
      )
    },
  }
}
