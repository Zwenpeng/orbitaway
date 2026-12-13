import { api, online } from './api.js'
import { mergePlan } from './sync.js'
import { escape as e } from '../voyage/ui.js'
import { download } from '../desk.js'
import { details } from '../voyage/world.js'

const $ = (s) => document.querySelector(s)
const btn = (op, label, style = 'vbtn', id = '') =>
  `<button data-account="${op}" data-index="${id}" class="${style}" type="button">${label}</button>`
const keygen = () =>
  'OA-' +
  Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('')
export function vault(ctx, desk) {
  const { modal, t, show, wallet } = ctx
  let session,
    remote,
    features,
    auth,
    pending,
    busy = false,
    removeAccount = false,
    githubPopup,
    serial = 0
  const call = (action, data = {}) => api('account/' + action, data, session?.secret)
  const guest = () => ({
    profile: desk.profile(),
    trips: desk.library.state.trips,
    classic: wallet.state,
  })
  const backup = () =>
    JSON.stringify(
      {
        ...remote.data,
        format: 'orbitaway.v2',
        profile: remote.data.profile ?? {
          name: 'Traveler',
          galaxy: 'OrbitAway',
          id: 'VISITOR',
          avatar: 0,
        },
      },
      null,
      2,
    )
  function render(body) {
    if (!modal.open) return
    show(
      t('账号空间', 'Account space'),
      `<div class="vform">${body}<div id="vault-status" role="status"></div></div>`,
      'vmodal vault',
    )
  }
  function clear() {
    session = remote = auth = pending = null
    removeAccount = false
    serial++
  }
  function leave() {
    if (session)
      fetch('/station/account/logout', {
        method: 'POST',
        keepalive: true,
        headers: {
          'Content-Type': 'application/json',
          'X-OrbitAway': '2',
          'X-Seat': session.secret,
        },
        body: '{}',
      }).catch(() => {})
    clear()
  }
  window.addEventListener('pagehide', leave)
  modal.addEventListener('close', () => {
    if (modal.open) return
    serial++
    auth = null
    removeAccount = false
    remote = null
    githubPopup?.close()
  })
  function login() {
    const erase = removeAccount
    render(`<section class="vault-card"><small>ORBITAWAY　/　PRIVATE</small><h3>${erase ? t('重新验证身份', 'Verify again') : t('带着星球换设备', 'Take your planets with you')}</h3>
    <p>${erase ? t('验证成功后立即注销。账号、全部会话、已同步星球和信件将从当前服务删除。各设备的游客记录与下载文件保留。', 'Verification permanently deletes this account and its synced data. Device and downloaded copies remain.') : t('使用同一个服务地址手动同步。本机启动时仅同一电脑的浏览器可用。登录不会上传游客档案。', 'Manual sync within one server. Loopback works on this computer only. Logging in never uploads guest data.')}</p></section>
    <p>${t('本服务把你选中的内容保存在部署者的数据库，直到主动删除。仅在信任的服务上使用。请勿存放敏感信息。', 'Selected data stays in this operator’s database until deleted. Use trusted servers only. Avoid sensitive information.')}</p>
    <label><input type="checkbox" id="terms"> ${erase ? t('我确认永久注销', 'I agree to permanent deletion') : t('我已了解存储范围并同意创建或登录账号', 'I accept these terms and agree to sign in or create an account')}</label>
    ${features.email ? btn('email', t('邮箱验证码', 'Email code')) : ''}
    ${features.github ? btn('github', t('用 GitHub 验证', 'Continue with GitHub')) : ''}
    ${erase ? '' : btn('generate', t('生成个人通行密钥', 'Create access key'), 'primary')}
    ${btn('key', t('使用已有通行密钥', 'Use my access key'))}
    <p>${t('通行密钥与模型 API Key 相互独立。密钥遗失无法找回。', 'Access keys are separate from model API keys and cannot be recovered.')}</p>
    ${erase ? btn('refresh', t('取消', 'Cancel')) : ''}`)
  }
  function terms() {
    if (!$('#terms').checked) throw Error('terms')
  }
  function key(create) {
    terms()
    const value = create ? keygen() : ''
    render(`<label>${t('个人通行密钥', 'Access key')}<input id="vault-key" autocomplete="off" spellcheck="false" type="${create ? 'text' : 'password'}" ${create ? 'readonly' : ''} placeholder="OA-…" value="${value}"></label>
   <p>${t('请单独保存在密码管理器。任何拿到它的人都可以查看、修改和删除此账号。', 'Store it in a password manager. Anyone with it can access or delete this account.')}</p>
   ${create ? btn('copyKey', t('复制密钥', 'Copy key')) : ''}
   ${btn(create ? 'register' : 'login', removeAccount ? t('验证并永久注销', 'Verify and delete') : create ? t('已保存，创建账号', 'Saved it · create account') : t('登录', 'Sign in'), 'primary')}
   ${btn('return', t('返回', 'Back'), 'vlink')}`)
  }
  async function finish(data) {
    const mark = serial
    if (removeAccount) {
      await call('erase', data)
      clear()
      render(
        `<strong>${t('账号已注销。游客档案保持不变。', 'Account deleted. Guest data unchanged.')}</strong>`,
      )
      return
    }
    const next = await call('login', { ...data, agreed: true })
    if (mark !== serial) {
      api('account/logout', {}, next.secret).catch(() => {})
      return
    }
    session = next
    auth = null
    await refresh()
  }
  function stats(data) {
    return (
      t('星球', 'Planets') +
      ' ' +
      data.trips.length +
      '　' +
      t('来信', 'Letters') +
      ' ' +
      data.trips.reduce((n, x) => n + x.letters.length, 0) +
      '　' +
      t('经典票', 'Tickets') +
      ' ' +
      data.classic.tickets.length
    )
  }
  function dashboard(note = '') {
    const { data, id, rev, changed, devices } = remote
    render(`<div class="vault-card"><small>${e(id.slice(0, 8).toUpperCase())} / R${rev}</small><h3>${e(data.profile?.galaxy || t('独立账号档案', 'Private archive'))}</h3><p id="account-count">${stats(data)}</p></div>
  ${note ? `<strong>${e(note)}</strong>` : ''}
  <p>${t('服务端版本时间', 'Server version')} · ${new Date(changed).toLocaleString()}<br>${t('手动同步，当前页面关闭后需重新登录。', 'Manual sync. Reloading signs you out.')}</p>
  ${pending ? btn('retry', t('重试待提交的更改', 'Retry pending change'), 'primary') + btn('drop', t('放弃待提交的更改', 'Discard pending change')) : btn('sync', t('从游客档案选择作品', 'Select guest data'), 'primary')}
  <div class="vrow">${btn('refresh', t('刷新', 'Refresh'))}${btn('restore', t('取回到游客档案', 'Restore to guest'))}${btn('export', t('导出账号', 'Export'))}</div>
  ${data.trips.map((x, i) => `<div class="vrow">${btn('inspect', e(x.world.name) + ' · ' + details(x).seat, 'vlink', i)}${btn('remove', t('删除', 'Delete'), 'vlink', i)}</div>`).join('')}
  <p>${t('有效会话', 'Active sessions')} · ${devices}</p><div class="vrow">${btn('revoke', t('退出其他设备', 'Revoke others'), 'vlink')}${btn('logout', t('退出账号', 'Sign out'))}${btn('erase', t('注销账号', 'Delete account'), 'vlink')}</div>`)
  }
  async function refresh(note = '') {
    const mark = serial
    removeAccount = false
    const next = await call('read')
    if (mark !== serial || next.id !== session?.id) return
    remote = next
    if (pending && pending.rev !== next.rev) {
      const same = JSON.stringify(next.data) === JSON.stringify(pending.data)
      pending = null
      note = same
        ? t('已核实提交成功', 'Write verified')
        : t('另一设备已更新，请重新核对。', 'Changed elsewhere. Review again.')
    }
    dashboard(note)
  }
  function choose() {
    render(`<strong>${t('本机游客', 'Guest')} · ${stats(guest())}</strong><p>${t('仅本次上传。未勾选的内容留在本机。不会上传媒体、密钥或邀请。', 'One-time upload. No media, credentials or invitations.')}</p>
   ${[
     ['profile', t('昵称、星系和头像（替换账号资料）', 'Profile (replaces account profile)')],
     ['classic', t('经典护照与票据', 'Classic passport')],
     ['trips', t('星球与路线', 'Planets and routes')],
     ['letters', t('附上私人来信', 'Include private letters')],
     ['both', t('冲突时保留两个版本', 'Keep both conflicting editions')],
   ]
     .map(([name, label]) => `<label><input type="checkbox" id="sync-${name}"> ${label}</label>`)
     .join('')}
   ${btn('preview', t('预览合并', 'Preview merge'), 'primary')}${btn('refresh', t('取消', 'Cancel'))}`)
    $('#sync-letters').disabled = true
    $('#sync-trips').onchange = (ev) => {
      $('#sync-letters').disabled = !ev.target.checked
    }
  }
  function plan(restore) {
    const flags = restore
      ? { classic: true, trips: true, letters: true }
      : Object.fromEntries(
          ['profile', 'classic', 'trips', 'letters', 'both'].map((k) => [
            k,
            $('#sync-' + k).checked,
          ]),
        )
    if (!flags.profile && !flags.trips && !flags.classic) throw Error('empty')
    const x = restore
      ? mergePlan(guest(), remote.data, flags)
      : mergePlan(remote.data, guest(), flags, remote.removed)
    const size = new Blob([JSON.stringify(x.data)]).size
    const diff = `<p>${t('新增', 'New')} +${x.added} · ${t('跳过', 'Skipped')} ${x.skipped} · ${t('冲突', 'Conflicts')} ${x.conflicts.length} · ${t('已在服务端删除', 'Deleted remotely')} ${x.blocked.length}</p>`
    const conflicts = x.conflicts
      .map(
        ({ previous, incoming }) =>
          `<details><summary>${e(previous.world.name)} · ${t('比较两个版本', 'Compare versions')}</summary>${[previous, incoming].map((d) => `<p>${e(details(d).stops.join(' / '))}<br>${d.letters.map((x) => e(x.text)).join('<br>')}</p>`).join('')}</details>`,
      )
      .join('')
    render(`<strong>${restore ? t('取回到本机游客空间', 'Copy to local guest') : t('上传到账号', 'Upload to account') + ' · ' + remote.id.slice(0, 8)}</strong>${diff}${conflicts}
   <p>${t('合并后', 'Result')} · ${stats(x.data)} · ${Math.ceil(size / 1024)} KB</p>
   <p>${restore ? t('旅行与来信复制到游客空间，退出后仍可见。同编号保留游客版本。', 'Trips and letters will remain on this device after sign-out. Guest copies win conflicts.') : t('只上传已勾选类别的变更，原有游客副本保留。', 'Only checked changes are added. Guest copies remain.')}</p>
   ${restore && remote.data.profile ? `<label><input type="checkbox" id="take-profile"> ${t('同时替换本机昵称、星系和头像', 'Replace local profile too')}</label>` : ''}
   ${btn(restore ? 'take' : 'submit', t('确认合并', 'Confirm merge'), 'primary')}${btn('refresh', t('取消', 'Cancel'))}`)
    if (!restore) auth = { data: x.data }
  }
  async function write(data) {
    if (!pending) pending = { data, owner: remote.id, rev: remote.rev }
    if (pending.owner !== session.id) throw Error('expired')
    try {
      await call('write', pending)
      if (!session) return
      await refresh(t('已在服务端核实', 'Verified on server'))
    } catch (err) {
      if (err.message === 'stale') return refresh()
      if (err.message === 'expired') throw err
      dashboard(
        t(
          '未确认写入。此页保留待提交版本，可手动重试。',
          'Write not verified. Retry from this page.',
        ),
      )
    }
  }
  async function account() {
    await desk.library.ready
    if (session) return refresh()
    features = await call('options')
    login()
  }
  const actions = {
    account,
    generate: () => key(true),
    key: () => key(false),
    return: login,
    async copyKey() {
      const input = $('#vault-key')
      try {
        await navigator.clipboard.writeText(input.value)
        $('#vault-status').textContent = t('已复制，请妥善保管', 'Copied. Keep private.')
      } catch {
        input.select()
      }
    },
    register: () => finish({ method: 'key', key: $('#vault-key').value, create: true }),
    login: () => finish({ method: 'key', key: $('#vault-key').value.trim() }),
    email() {
      terms()
      render(
        `<label>${t('邮箱', 'Email')}<input type="email" id="mail-address" autocomplete="email"></label>${btn('sendCode', t('发送验证码', 'Send code'), 'primary')}${btn('return', t('返回', 'Back'))}`,
      )
    },
    async sendCode() {
      auth = await call('start', { method: 'email', address: $('#mail-address').value })
      render(
        `<label>${t('8 位验证码，10 分钟内有效', '8-digit code · valid for 10 minutes')}<input id="otp" inputmode="numeric" autocomplete="one-time-code"></label>${btn('verify', removeAccount ? t('验证并注销', 'Verify and delete') : t('验证', 'Verify'), 'primary')}${btn('return', t('取消', 'Cancel'))}`,
      )
    },
    verify: () => finish({ id: auth.id, method: 'email', code: $('#otp').value.trim() }),
    async github() {
      terms()
      githubPopup = window.open('about:blank', '_blank', 'width=580,height=730')
      if (!githubPopup) throw Error('popup')
      auth = await call('start', { method: 'github' })
      githubPopup.location.href = auth.url
    },
    refresh: () => refresh(),
    sync: choose,
    preview: () => plan(false),
    restore: () => plan(true),
    async take() {
      const saved = await desk.library.merge(remote.data, wallet, !!$('#take-profile')?.checked)
      dashboard(
        saved
          ? t('已取回到游客档案', 'Restored to guest')
          : t('仅本页有效，请导出备份', 'Session only. Export now.'),
      )
    },
    submit: () => write(auth.data),
    retry: () => write(pending.data),
    drop() {
      pending = null
      dashboard()
    },
    inspect(i) {
      const x = remote.data.trips[i]
      render(
        `<strong>${e(x.world.name)}</strong><p>${e(details(x).stops.join(' / '))}</p>${x.letters.map((l) => `<p>✉ ${e(l.text)}</p>`).join('')}${btn('refresh', t('返回', 'Back'))}`,
      )
    },
    remove(i) {
      if (pending) throw Error('pending')
      const x = remote.data.trips[i]
      render(
        `<p>${e(x.world.name)} · ${t('删除服务端星球和关联信件。游客副本不受影响。', 'Delete server planet and letters. Guest copies remain.')}</p>${btn('destroy', t('确认删除', 'Delete'), 'primary', i)}${btn('refresh', t('取消', 'Cancel'))}`,
      )
    },
    destroy: (i) => write({ ...remote.data, trips: remote.data.trips.filter((_, n) => n !== i) }),
    export() {
      download(new Blob([backup()], { type: 'application/json' }), 'OrbitAway-account.json')
    },
    async revoke() {
      await call('revoke')
      await refresh()
    },
    logout() {
      if (pending) {
        render(
          `<p>${t('待提交版本会丢失，游客副本仍在。', 'Pending change will be discarded. Guest data remains.')}</p>${btn('end', t('退出', 'Sign out'))}${btn('refresh', t('取消', 'Cancel'))}`,
        )
      } else return actions.end()
    },
    async end() {
      await call('logout')
      clear()
      modal.close()
    },
    erase() {
      removeAccount = true
      login()
    },
  }
  function error(err) {
    if (err.message === 'expired') {
      clear()
      render(
        `<p>${t('会话已失效，请重新登录。', 'Session expired. Sign in again.')}</p>${btn('account', t('登录', 'Sign in'))}`,
      )
      return
    }
    const msg =
      {
        terms: t('请先核对并勾选说明。', 'Read and accept first.'),
        empty: t('请选择要上传的内容。', 'Select data first.'),
        denied: t('身份验证失败。', 'Verification failed.'),
        busy: t('操作频繁，请稍后再试。', 'Try later.'),
        pending: t('请先处理待提交的更改。', 'Resolve pending changes first.'),
      }[err.message] ||
      t('没有完成，请检查网络、输入或服务配置。', 'Check connection, input or configuration.')
    const area = $('#vault-status')
    if (area) area.textContent = msg
    else render(`<p>${msg}</p>${btn('account', t('重试', 'Retry'))}`)
  }
  window.addEventListener('message', async (ev) => {
    if (
      ev.origin !== location.origin ||
      !githubPopup ||
      ev.source !== githubPopup ||
      !auth ||
      !modal.open
    )
      return
    githubPopup = null
    if (!ev.data?.code) return error(Error('denied'))
    try {
      await finish({ method: 'github', id: auth.id, state: ev.data.state, code: ev.data.code })
    } catch (err) {
      error(err)
    }
  })
  document.addEventListener('click', async (ev) => {
    const x = ev.target.closest('[data-account]')
    if (!x || busy) return
    busy = true
    x.disabled = true
    try {
      await actions[x.dataset.account](Number(x.dataset.index))
    } catch (err) {
      error(err)
    } finally {
      busy = false
      x.disabled = false
    }
  })
}
export const accountButton = (t) =>
  online
    ? btn(
        'account',
        t('账号空间　·　登录与手动同步', 'Account · Sign in & sync'),
        'duo-choice account-entry',
      )
    : ''
