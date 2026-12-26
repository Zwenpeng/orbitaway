import { privateFiles } from './files.js'
import { savePending, readPending, discardPending } from './outbox.js'
import { logOf } from '../universe/journal.js'
import { titleName } from '../universe/ui.js'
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
    stored = false,
    busy = false,
    removeAccount = false,
    githubPopup,
    serial = 0
  const call = (action, data = {}) => api('account/' + action, data, session?.secret)
  const guest = () => ({
    profile: desk.profile(),
    trips: desk.library.state.trips,
    reports: desk.library.state.reports,
    classic: wallet.state,
  })
  const backup = () =>
    JSON.stringify(
      {
        ...remote.data,
        format: 'orbitaway.v3',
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
  const files = privateFiles({
    modal,
    t,
    btn,
    render,
    account: () => session,
    view: () => remote,
    call,
    refresh,
  })
  function clear() {
    session = remote = auth = pending = null
    stored = false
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
  window.addEventListener('oa:local-cleared', () => {
    pending = null
    stored = false
  })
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
    <p>${erase ? t('验证成功后立即注销。账号、全部会话、已同步星球、信件、手记和私人文件将从当前服务删除。各设备的游客记录与下载文件保留。', 'Verification permanently deletes this account, synced data and private files. Device and downloaded copies remain.') : t('使用同一个服务地址手动同步。本机启动时仅同一电脑的浏览器可用。登录不会上传游客档案。', 'Manual sync within one server. Loopback works on this computer only. Logging in never uploads guest data.')}</p></section>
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
      await discardPending(session.id).catch(() => {})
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
    let warning = ''
    try {
      const item = await readPending(next)
      if (session !== next) return
      pending = item
      stored = !!item
      if (item)
        warning = t(
          '已取回上次待提交的版本。核对后可重试或放弃。',
          'Recovered a pending change. Review it before retrying or discarding.',
        )
    } catch {
      warning = t(
        '本机暂时不能读取待提交版本。请检查浏览器存储。',
        'Unable to read the outbox. Check browser storage.',
      )
    }
    if (mark === serial) await refresh(warning)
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
      data.classic.tickets.length +
      '　' +
      t('变化', 'Changes') +
      ' ' +
      data.trips.reduce((n, x) => n + logOf(x).events.length, 0) +
      '　' +
      t('时光信', 'Time mail') +
      ' ' +
      data.trips.reduce((n, x) => n + logOf(x).mail.length, 0) +
      '　' +
      t('手记', 'Notes') +
      ' ' +
      (data.reports?.length || 0)
    )
  }
  function dashboard(note = '') {
    const { data, id, rev, changed, devices } = remote
    render(`<div class="vault-card"><small>${e(id.slice(0, 8).toUpperCase())} / R${rev}</small><h3>${e(data.profile?.galaxy || t('独立账号档案', 'Private archive'))}</h3><p id="account-count">${stats(data)}</p></div>
  ${note ? `<strong>${e(note)}</strong>` : ''}
  <p>${t('服务端版本时间', 'Server version')} · ${new Date(changed).toLocaleString()}<br>${t('手动同步，当前页面关闭后需重新登录。', 'Manual sync. Reloading signs you out.')}</p>
  ${pending ? '<details><summary>' + t('核对待提交内容', 'Review pending changes') + '</summary><p>' + stats(pending.data) + '</p><p>' + pending.data.trips.map((x) => e(x.world.name)).join(' · ') + '</p></details>' : ''}
  ${pending ? btn('retry', t('重试待提交的更改', 'Retry pending change'), 'primary') + btn('drop', t('放弃待提交的更改', 'Discard pending change')) : btn('sync', t('从游客档案选择作品', 'Select guest data'), 'primary')}
  <div class="vrow">${btn('refresh', t('刷新', 'Refresh'))}${btn('restore', t('取回到游客档案', 'Restore to guest'))}${btn('export', t('导出账号', 'Export'))}</div>
  ${data.trips.map((x, i) => `<div class="vrow">${btn('inspect', e(x.world.name) + ' · ' + details(x).seat, 'vlink', i)}${btn('remove', t('删除', 'Delete'), 'vlink', i)}</div>`).join('')}
  ${data.reports.map((r, i) => '<div class="vrow">' + btn('readReport', r.year + ' · ' + t('年度手记', 'Year note'), 'vlink', i) + btn('removeReport', t('删除', 'Delete'), 'vlink', i) + '</div>').join('')}
  ${files.listing()}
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
      await forget()
      note = same
        ? t('已核实提交成功', 'Write verified')
        : t('另一设备已更新，请重新核对。', 'Changed elsewhere. Review again.')
    }
    dashboard(note)
  }

  const privateKeys = ['letters', 'notes', 'memories', 'mail', 'reports']
  const flagsAll = {
    classic: true,
    trips: true,
    letters: true,
    notes: true,
    memories: true,
    mail: true,
    reports: true,
  }
  function choose() {
    const rows = desk.library.state.trips
    render(`<strong>${t('本机游客', 'Guest')} · ${stats(guest())}</strong>
    <p>${t('仅上传此次勾选的变更。未勾选的本机内容不会代替云端已有副本。密钥和邀请始终排除。', 'One transfer only. Unchecked local content cannot replace server copies. Keys and invitations are always excluded.')}</p>
    ${[
      ['profile', t('昵称、星系和头像（替换账号资料）', 'Profile (replaces account profile)')],
      ['classic', t('经典护照与票据', 'Classic passport')],
      ['trips', t('星球、路线、回访与变化', 'Planets, routes, stamps and changes')],
      ['letters', t('平行宇宙来信', 'Parallel letters')],
      ['notes', t('近况备注', 'Private change notes')],
      ['memories', t('宇航猫记忆（不改变记忆开关）', 'Cat memories (does not enable recall)')],
      ['mail', t('时光信（含未到期信件）', 'Time mail, including sealed messages')],
      ['reports', t('年度手记（需要选齐关联星球）', 'Year notes (select all linked planets)')],
      ['both', t('冲突时保留两个版本', 'Keep both conflicting editions')],
    ]
      .map(([name, label]) => `<label><input type="checkbox" id="sync-${name}"> ${label}</label>`)
      .join('')}
    <details id="sync-pick" hidden><summary>${t('选择星球', 'Choose planets')} · ${rows.length}</summary>
     <div class="u-checks">${rows.map((x) => `<label><input type="checkbox" value="${x.uid}" checked> ${e(x.world.name)}　${details(x).flight}</label>`).join('')}</div></details>
    ${btn('preview', t('预览合并', 'Preview merge'), 'primary')}${btn('refresh', t('取消', 'Cancel'))}`)
    function depend() {
      const enabled = $('#sync-trips').checked
      for (const name of [...privateKeys, 'both']) {
        const el = $('#sync-' + name)
        el.disabled = !enabled
        if (!enabled) el.checked = false
      }
      $('#sync-pick').hidden = !enabled || !rows.length
    }
    $('#sync-trips').onchange = depend
    depend()
  }
  function describe(x) {
    const o = logOf(x)
    return `<p>${e(details(x).stops.join(' / '))}<br>V.${o.events.length + 1} · ${o.visits.length} ${t('次回访', 'revisits')}</p>
       ${o.events.map((v) => `<p>${v.on ? '+' : '−'} ${titleName(v.kind, t)}　${e(v.note || '')}</p>`).join('')}
       ${x.letters.map((l) => `<p>✉ ${e(l.text)}</p>`).join('')}
       ${o.memories.map((m) => `<p>${t('记忆', 'Memory')} · ${e(m.text)}</p>`).join('')}
       ${o.mail.map((m) => `<p>${e(m.day)} · ${m.opened ? e(m.text) : t('未拆封', 'Sealed')}</p>`).join('')}`
  }
  function plan(restore, both = false) {
    const flags = restore
      ? { ...flagsAll, both }
      : Object.fromEntries(
          ['profile', 'classic', 'trips', ...privateKeys, 'both'].map((k) => [
            k,
            $('#sync-' + k).checked,
          ]),
        )
    if (!restore && flags.trips)
      flags.ids = [...document.querySelectorAll('#sync-pick input:checked')].map((el) => el.value)
    if (!flags.profile && !flags.trips && !flags.classic) throw Error('empty')
    const local = guest()
    const x = restore
      ? mergePlan(local, remote.data, flags)
      : mergePlan(remote.data, local, flags, remote.removed)
    const size = new Blob([JSON.stringify(x.data)]).size
    if (!restore && size >= 6 * 1024 * 1024) throw Error('large')
    const count = x.conflicts.length + x.reportConflicts.length
    const diff = `<p>${t('新增', 'New')} +${x.added} · ${t('更新', 'Extended')} ${x.updated} · ${t('跳过', 'Skipped')} ${x.skipped} · ${t('冲突', 'Conflicts')} ${count} · ${t('已在服务端删除', 'Deleted remotely')} ${x.blocked.length}</p>`
    const conflicts = [...x.conflicts, ...x.reportConflicts]
      .map(
        ({ previous, incoming }) =>
          `<details><summary>${previous.world ? e(previous.world.name) : previous.year} · ${t('比较两个版本', 'Compare versions')}</summary>${[previous, incoming].map((d, i) => `<strong>${i ? t('传入版本', 'Incoming') : t('已有版本', 'Existing')}</strong>${d.world ? describe(d) : '<p>' + e(d.text) + '</p>'}`).join('')}</details>`,
      )
      .join('')
    render(`<strong>${restore ? t('取回到本机游客空间', 'Copy to local guest') : t('上传到账号', 'Upload to account') + ' · ' + e(remote.id.slice(0, 8))}</strong>${diff}${conflicts}
      ${count ? `<p>${flags.both ? t('将另存冲突副本。', 'Conflicting copies will be added.') : t('冲突时保留已有版本。', 'Existing versions win conflicts.')}</p>` + (restore ? btn(flags.both ? 'restore' : 'restoreBoth', flags.both ? t('只保留已有版本', 'Keep local conflicts') : t('保留两个版本', 'Keep both'), 'vlink') : '') : ''}
      <p>${t('合并后', 'Result')} · ${stats(x.data)} · ${Math.ceil(size / 1024)} KB</p>
      <p>${restore ? t('账号中的旅行、私信、备注、记忆和手记将复制到本机游客档案，退出账号后仍可见。仅在私人设备上确认。', 'Copies trips, mail, notes, memories and reflections to this browser’s guest archive. They remain after sign-out. Confirm only on a private device.') : t('仅添加已勾选的变更，保留游客副本。断网时加密暂存待提交版本，最长 7 天，重试需同一账号。', 'Only selected changes are added. Guest copies stay. Interrupted changes can be encrypted locally for up to 7 days. Retry with the same account.')}</p>
      ${restore && remote.data.profile ? `<label><input type="checkbox" id="take-profile"> ${t('同时替换本机昵称、星系和头像', 'Replace local profile too')}</label>` : ''}
      ${btn(restore ? 'take' : 'submit', t('确认合并', 'Confirm merge'), 'primary')}${btn('refresh', t('取消', 'Cancel'))}`)
    auth = {
      data: x.data,
      expected: restore ? structuredClone({ ...local, profile: desk.library.state.profile }) : null,
    }
  }
  async function forget() {
    const item = pending
    pending = null
    stored = false
    if (item) await discardPending(item.owner, item.id).catch(() => {})
  }
  async function write(data) {
    if (!pending) {
      pending = { data, owner: remote.id, rev: remote.rev, id: crypto.randomUUID() }
      try {
        await savePending(session, pending)
        stored = true
      } catch {
        stored = false
      }
    }
    const item = pending
    if (!item || item.owner !== session?.id) throw Error('expired')
    try {
      await call('write', item)
      if (!session || item !== pending) return
      await refresh(t('已在服务端核实', 'Verified on server'))
    } catch (err) {
      if (err.message === 'stale') return refresh()
      if (['invalid', 'large', 'denied'].includes(err.message)) {
        await forget()
        return dashboard(
          t(
            '服务端未接受此次变更，请减少或检查勾选内容。',
            'Server declined the change. Review your selection or reduce its size.',
          ),
        )
      }
      if (err.message === 'expired') throw err
      if (session && remote)
        dashboard(
          stored
            ? t(
                '写入尚未核实。已加密暂存，可在 7 天内登录此账号后重试。',
                'Write not verified. An encrypted copy is available for 7 days. Retry with this account.',
              )
            : t(
                '写入尚未核实。本机存储不可用，仅本页可重试。',
                'Write not verified. Storage unavailable. Retry from this tab.',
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
    ...files.actions,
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
    restoreBoth: () => plan(true, true),
    async take() {
      const saved = await desk.library.merge(
        auth.data,
        wallet,
        !!$('#take-profile')?.checked,
        auth.expected,
      )
      dashboard(
        saved
          ? t('已取回到游客档案', 'Restored to guest')
          : t('仅本页有效，请导出备份', 'Session only. Export now.'),
      )
    },
    submit: () => write(auth.data),
    retry: () => write(pending.data),
    async drop() {
      await forget()
      dashboard()
    },
    inspect(i) {
      const x = remote.data.trips[i]
      render(
        `<strong>${e(x.world.name)}</strong>${describe(x)}${btn('refresh', t('返回', 'Back'))}`,
      )
    },
    remove(i) {
      if (pending) throw Error('pending')
      const x = remote.data.trips[i]
      render(
        `<p>${e(x.world.name)} · ${t('删除服务端星球、来信、时光信、备注、记忆和关联手记。游客副本不受影响。', 'Delete the server planet, mail, notes, memories and linked reflections. Guest copies remain.')}</p>${btn('destroy', t('确认删除', 'Delete'), 'primary', i)}${btn('refresh', t('取消', 'Cancel'))}`,
      )
    },
    destroy: (i) =>
      write({
        ...remote.data,
        trips: remote.data.trips.filter((_, n) => n !== i),
        reports: (remote.data.reports || []).filter(
          (r) => !r.ids.includes(remote.data.trips[i].uid),
        ),
      }),
    readReport(i) {
      const r = remote.data.reports[i]
      render(`<strong>${r.year}</strong><p>${e(r.text)}</p>${btn('refresh', t('返回', 'Back'))}`)
    },
    removeReport(i) {
      if (pending) throw Error('pending')
      render(
        `<p>${t('删除服务端的这篇手记？本机游客档案将保留。', 'Remove this server note? Local guest copies remain.')}</p>${btn('destroyReport', t('确认删除', 'Delete'), 'primary', i)}${btn('refresh', t('取消', 'Cancel'))}`,
      )
    },
    destroyReport: (i) =>
      write({ ...remote.data, reports: remote.data.reports.filter((_, n) => n !== i) }),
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
          `<p>${t('退出将放弃待提交版本。游客副本仍在。', 'Signing out discards this pending change. Guest data remains.')}</p>${btn('end', t('退出', 'Sign out'))}${btn('refresh', t('取消', 'Cancel'))}`,
        )
      } else return actions.end()
    },
    async end() {
      await call('logout')
      await forget()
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
        gone: t('文件已移除，请刷新。', 'File removed. Please refresh.'),
        denied: t('身份验证失败。', 'Verification failed.'),
        busy: t('操作频繁，请稍后再试。', 'Try later.'),
        large: t(
          '档案上限 6 MB。单份文件上限 16 MB，最多 100 份。请检查剩余空间。',
          'Archive limit 6 MB. File limit 16 MB each, 100 files. Check free space.',
        ),
        full: t('空间已满，请先导出并整理档案。', 'Archive full. Export and make room first.'),
        conflict: t(
          '本机档案已变化，请刷新后重新核对。',
          'This device changed. Refresh to review again.',
        ),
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
