import { escape as e, say } from './ui.js'

const catalog = {
  deepseek: 'DeepSeek',
  ollama: 'Ollama',
  kimi: 'Kimi · β',
  glm: 'GLM · β',
  silicon: 'SiliconFlow · β',
  openai: 'OpenAI · β',
  custom: 'Custom · β',
}
const enabled =
  !!document.querySelector('meta[name="oa-gateway"]') &&
  ['127.0.0.1', 'localhost'].includes(location.hostname)
const $ = (s) => document.querySelector(s)
export const button = (action, label, style = 'vbtn', id = '') =>
  `<button type="button" class="${style}" data-v="${action}" data-n="${e(id)}">${label}</button>`
export function control({ show, modal, t, locale, refresh, github }) {
  let session,
    provider = 'deepseek',
    pending,
    run,
    spent = 0,
    cap = 12,
    calls = 0
  let reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const basic = () => t('基础模式', 'On device')
  const label = () => (session ? session.model : basic())
  const error = (code) =>
    ({
      auth: t('密钥无效，请重新粘贴。', 'Check your API key.'),
      denied: t('未获授权，请检查模型权限。', 'Permission denied.'),
      expired: t('已过期，请重新连接。', 'Session expired. Reconnect.'),
      funds: t('账户余额不足。', 'Insufficient credit.'),
      quota: t('已达调用上限或服务繁忙，请稍后再试。', 'Limit reached or busy. Try later.'),
      timeout: t('等待超时。', 'Request timed out.'),
      format: t('返回内容未通过旅行格式检查。', 'Invalid travel format.'),
      invalid: t('检查输入、密钥或服务配置。', 'Check the input, key or server setup.'),
      model: t('没有找到可用模型。', 'No models available.'),
      unsupported: t('模型不支持此请求。', 'Unsupported request.'),
    })[code] || t('暂时无法连接，请检查服务。', 'Service unavailable.')
  async function request(task, data, signal, token = session?.token) {
    const response = await fetch('/v1/' + task, {
      method: 'POST',
      signal,
      keepalive: task === 'disconnect',
      headers: { 'Content-Type': 'application/json', 'X-OrbitAway': '2', 'X-Session': token || '' },
      body: JSON.stringify(data),
    })
    const x = await response.json()
    if (x.usage) spent += x.usage.input + x.usage.output
    if (x.error) throw Error(x.error)
    return x
  }
  function cancel() {
    pending?.abort()
    pending = null
    run = null
  }
  modal.addEventListener('close', () => {
    if (!modal.open) cancel()
  })
  function disconnect() {
    if (!session) return
    if (session) request('disconnect', {}).catch(() => {})
    session = null
    refresh()
  }
  window.addEventListener('pagehide', () => {
    cancel()
    disconnect()
  })
  function settings(status = '') {
    const local = provider === 'ollama'
    const help = local
      ? t(
          '先启动 Ollama 并下载支持结构化输出的本机模型。',
          'Start Ollama with a local structured-output model.',
        )
      : provider === 'custom'
        ? 'ORBITAWAY_API_BASE · ' +
          t('仅限自己配置的可信服务。', 'Only use your own trusted endpoint.')
        : t(
            '由个人账户计费。连接只读取模型列表，生成前逐项确认。',
            'Your provider bills generation. Connecting only lists models. Confirm each generation.',
          )
    const connect = `<label>${t('模型厂商', 'Provider')}<select id="provider">${Object.entries(
      catalog,
    )
      .map(
        ([id, name]) =>
          `<option value="${id}" ${id === provider ? 'selected' : ''}>${name}</option>`,
      )
      .join('')}</select></label>
   <p>${help} ${provider === 'deepseek' ? `<a target="_blank" rel="noreferrer" href="https://platform.deepseek.com/api_keys">${t('获取密钥', 'Get a key')} ↗</a>` : ''}</p>${local ? '' : `<label>API Key<input type="password" autocomplete="off" spellcheck="false" id="key" maxlength="256" placeholder="${t('粘贴个人密钥，仅驻留本机服务内存', 'Paste your key · local server RAM only')}"></label><label><input type="checkbox" id="reveal"> ${t('显示密钥', 'Show key')}</label>`}
   ${button('connect', t('连接并读取模型', 'Connect & list models'), 'primary')}
   <p>${t('密钥不写入档案，断开即清除，闲置约 30 分钟失效。', 'No keys in your profile. Disconnect or idle for 30 minutes to expire.')}</p>`
    const connected = session
      ? `<label>${catalog[provider]} · ${t('当前模型', 'Model')}<select id="model">${session.models.map((id) => `<option ${id === session.model ? 'selected' : ''}>${e(id)}</option>`).join('')}</select></label>
    <p>${session.verified ? t('已验证可生成', 'Generation verified') : t('已连接，尚未验证生成', 'Connected · generation unverified')}</p>
    <div class="vrow">${button('refreshModels', t('刷新列表', 'Refresh list'))}${button('test', t('生成测试 · 1 次', 'Test generation × 1'))}${button('disconnect', t('断开并清除密钥', 'Disconnect & forget key'))}</div>`
      : ''
    show(
      t('航行控制台', 'Flight controls'),
      `<div class="vform">
    <strong>● ${e(label())}</strong><p>${t('基础模式用设备上的分类器、故事库和插画引擎造星，免费使用。', 'Free local classifier, stories and illustrated landscapes.')}</p>
    ${
      enabled
        ? (session ? connected : connect) +
          `<div role="status" id="notice">${e(status)}</div>
     <label>${t('本页生成上限（含测试和失败请求）', 'Page limit including tests and failures')}<input type="number" min="0" max="60" id="budget" value="${cap}"></label>
     <p>${calls} / ${cap} · ${spent} tokens ${t('已返回用量，费用以服务商为准', 'reported · check provider for billing')}</p>`
        : `<div class="vnote"><b>${t('想用 DeepSeek 或本机 Ollama？', 'Want DeepSeek or Ollama?')}</b>
    <p>${t('此版本不接收密钥。在电脑上下载源码，安装 Node.js 22+，在项目目录运行以下命令，再打开本机控制台。', 'This edition never takes keys. Download the source, install Node.js 22+ and run these commands in the project folder.')}</p><code>npm ci<br>npm start<br>http://127.0.0.1:4186</code><p><a href="${github}#ai" target="_blank" rel="noreferrer">${t('查看接入说明', 'Setup guide')} ↗</a></p></div>`
    }
    <label><input id="motion" type="checkbox" ${reduced ? 'checked' : ''}> ${t('减少动态效果', 'Reduce motion')}</label>
    <p>${t('声音默认关闭，进入星球后可开启。', 'Sound starts off. Enable it on arrival.')}</p>
    <button class="vbtn" data-do="close">${t('完成', 'Done')}</button></div>`,
      'vmodal',
    )
    $('#motion').onchange = (ev) => {
      reduced = ev.target.checked
      document.documentElement.classList.toggle('still', reduced)
    }
    if (!enabled) return
    $('#budget').onchange = (ev) => {
      cap = Math.min(60, Math.max(0, Math.floor(Number(ev.target.value))))
      ev.target.value = cap
    }
    if ($('#reveal'))
      $('#reveal').onchange = (ev) => {
        $('#key').type = ev.target.checked ? 'text' : 'password'
      }
    if (session)
      $('#model').onchange = (ev) => {
        session.model = ev.target.value
        session.verified = false
        refresh()
        settings()
      }
    else
      $('#provider').onchange = (ev) => {
        provider = ev.target.value
        settings()
      }
  }
  async function connect() {
    const ctl = (pending = new AbortController())
    const key = $('#key')?.value.trim()
    if (provider !== 'ollama' && !key) {
      $('#notice').textContent = t('请先粘贴密钥。', 'Enter your key first.')
      return
    }
    if ($('#key')) $('#key').value = ''
    $('#notice').textContent = t('正在读取…', 'Connecting…')
    $('#provider').disabled = true
    $('[data-v="connect"]').disabled = true
    try {
      const info = await request('connect', { provider, key }, ctl.signal)
      if (!info.models.length) {
        request('disconnect', {}, undefined, info.token).catch(() => {})
        throw Error('model')
      }
      if (pending !== ctl || !modal.open) {
        request('disconnect', {}, undefined, info.token).catch(() => {})
        return
      }
      session = {
        ...info,
        model: info.models.find((m) => m === 'deepseek-flash') || info.models[0],
      }
      refresh()
      settings(t('连接成功。关闭后即可使用。', 'Connected and ready.'))
    } catch (err) {
      if (pending === ctl && modal.open) settings(error(err.message))
    }
  }
  function ask(task, input, accept, local, back, note = '') {
    const location = provider === 'ollama' ? t('本机模型', 'Local model') : t('将发送给', 'Send to')
    const summary = Object.values(input).flat().map(e).join('  /  ')
    show(
      t('核对发往模型的内容', 'Review model input'),
      `<div class="vform">
   <strong>${location} · ${e(label())}</strong><div class="vnote">${summary}</div>
   ${note ? `<label><input type="checkbox" id="include"> ${t('本次附上烦恼原文（可选）', 'Also include my original text once')}<small>${e(note)}</small></label>` : ''}
   <p>${t('仅本次。生成内容可能提及你提供的细节，收藏或分享前请检查。', 'Once only. Check for personal details before saving or sharing.')} ${provider === 'ollama' ? '' : t('可能计费，取消也可能产生费用。', 'Charges may apply even on cancellation.')}</p>
   ${button('approve', t('确认生成', 'Confirm') + ' · ' + (calls + 1) + ' / ' + cap, 'primary')}
   <div class="vrow">${button('fallback', t('使用基础模式', 'Use on-device'))}${button('back', t('返回', 'Back'))}</div></div>`,
      'vmodal',
    )
    run = {
      local,
      back,
      approve: async () => {
        if (calls >= cap) {
          return fail(error('quota'))
        }
        if ($('#include')?.checked) input = { ...input, note }
        const ctl = (pending = new AbortController()),
          model = session.model
        calls++
        show(
          t('正在接收星际信号', 'Receiving transmission'),
          say(t, t('爪印已经盖好了，等一阵顺风。', 'Pawprint ready. Waiting for a tailwind.')) +
            button('fallback', t('取消并使用基础模式', 'Cancel & use on-device')),
          'vmodal loading',
        )
        try {
          const { value } = await request(
            task,
            { id: crypto.randomUUID(), model, version: 1, input },
            ctl.signal,
          )
          if (pending !== ctl || !modal.open) return
          session.verified = true
          accept(value, provider + '/' + model)
        } catch (err) {
          if (pending !== ctl || !modal.open) return
          if (err.message === 'expired') disconnect()
          fail(error(err.message))
        }
      },
    }
    function fail(msg) {
      show(
        t('航线暂时中断', 'Route interrupted'),
        `<p>${msg} ${t('没有自动重试。', 'No automatic retries.')}</p><div class="vrow">${button('fallback', t('使用基础模式', 'Use on-device'))}${button('back', t('返回', 'Back'))}</div>`,
        'vmodal',
      )
    }
  }
  return {
    label,
    ask,
    cancel,
    active: () => !!session,
    actions: {
      settings: () => settings(),
      connect,
      async refreshModels() {
        const target = session
        const ctl = (pending = new AbortController())
        try {
          const { models } = await request('refresh', {}, ctl.signal)
          if (pending !== ctl || target !== session || !modal.open) return
          session.models = models
          if (!models.includes(session.model)) {
            session.model = models[0]
            session.verified = false
            refresh()
          }
          settings(t('已更新模型列表', 'Updated model list'))
        } catch (err) {
          if (pending === ctl && modal.open) {
            if (err.message === 'expired') disconnect()
            settings(error(err.message))
          }
        }
      },
      disconnect() {
        disconnect()
        settings()
      },
      test() {
        ask(
          'test',
          { locale: locale() },
          (v) => settings(v.reply),
          () => settings(),
          () => settings(),
        )
      },
      approve: () => run?.approve(),
      back: () => run?.back(),
      fallback() {
        const fn = run?.local
        cancel()
        fn?.()
      },
    },
  }
}
