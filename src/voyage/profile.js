import { clearInvites } from '../duo/relay.js'
import { accountButton } from '../duo/vault.js'
import { archive, inspectBackup } from './archive.js'
import { escape as e, cat } from './ui.js'
import { download } from '../desk.js'
import { button as b } from './control.js'
import { details } from './world.js'

export function profileDesk({
  t,
  show,
  wallet,
  modal,
  toast,
  refresh,
  seed,
  open,
  home,
  passport,
}) {
  const library = archive(),
    { state } = library
  const $ = (s) => document.querySelector(s)
  const fresh = () => ({
    id: seed().toString(36).toUpperCase().padStart(7, '0'),
    name: t('地球旅客', 'Traveler'),
    galaxy: t('我的宇宙', 'My universe'),
    avatar: 0,
  })
  let guest = fresh(),
    incoming
  const profile = () => state.profile || guest
  const avatar = (n = profile().avatar) => `<i class="avatar ava${n}">${cat()}</i>`
  const find = (id) => state.trips.find((x) => x.uid === id)
  const warn = () => t('仅本页有效，请立即导出备份。', 'Session only. Back up now.')
  const notify = (ok) => toast(ok ? t('已保存在此浏览器', 'Saved in this browser') : warn())
  library.subscribe(() => {
    const p = $('nav [data-v="profile"]')
    if (p) p.innerHTML = avatar()
    if (modal.open && modal.classList.contains('passport')) passport(true)
    refresh()
  })
  modal.addEventListener('close', () => {
    if (!modal.open) incoming = null
  })
  function collection() {
    return `<section class="shelf"><div class="vrow">${b('profile', avatar() + e(profile().name) + ` · ${e(profile().galaxy)}`, 'vlink')}<strong>${t('专属星球', 'Planets')} · ${state.trips.length}</strong></div>
  ${state.trips.map((x) => `<div class="vrow">${b('revisit', `<i class="orb" style="--planet:${details(x).color}"></i><span>${e(x.world.name)}<small>${new Date(x.created).toISOString().slice(0, 10)} · ${x.letters.length} ${t('封信', 'letters')}</small></span>`, 'vlink', x.uid)}${b('remove', t('删除', 'Delete'), 'vlink', x.uid)}</div>`).join('') || `<p>${t('造星后点“收藏星球”，可以随时回来。', 'Save a planet after arrival to revisit it here.')}</p>`}
  <p>${state.persistent ? t('此浏览器 · 经典航线印章 ↓', 'This browser · Classic stamps ↓') : warn()}</p></section>`
  }
  function edit() {
    const p = profile()
    show(
      t('旅行者档案', 'Traveler profile'),
      `<div class="vform">
   <strong>${t('游客', 'Guest')}  /  OA-${p.id}</strong>
   <p>${state.persistent && wallet.state.persistent ? t('无需登录。仅保存在此浏览器，清理网站数据或换设备前请备份。', 'No login. Back up before switching devices or clearing browser data.') : warn()}</p>
   <small>${state.trips.length} ${t('颗星球', 'planets')}　·　${state.trips.reduce((sum, x) => sum + x.letters.length, 0)} ${t('封信', 'letters')}　·　${wallet.state.tickets.length} ${t('张经典票', 'classic tickets')}</small>
   ${accountButton(t)}
   <div class="avatars">${[0, 1, 2, 3].map((n) => `<label><input type="radio" aria-label="${t('头像', 'Avatar')} ${n + 1}" name="avatar" value="${n}" ${p.avatar === n ? 'checked' : ''}>${avatar(n)}</label>`).join('')}</div>
   <label>${t('昵称', 'Name')}<input maxlength="22" id="nickname" value="${e(p.name)}"></label>
   <label>${t('星系名称', 'Galaxy')}<input maxlength="28" id="galaxy" value="${e(p.galaxy)}"></label>
   ${b('identity', t('保存档案', 'Save profile'), 'primary')}
   <div class="vrow">${b('backup', t('导出备份', 'Export backup'))}${b('choose', t('恢复备份', 'Restore backup'))}<input id="file" type="file" hidden accept="application/json,.json"></div>
   <p>${t('明文 JSON 包含已保存的档案、旅程和信件。无密钥和原文输入字段，作品可能含个人细节，请妥善保管。', 'Plain JSON contains saved profile, trips and mail. No keys or input field. Stories can contain personal details. Keep private.')}</p>
   ${b('wipe', t('清空本机旅行数据', 'Clear local travel data'), 'vlink')}<div id="warning" role="alert"></div></div>`,
      'vmodal',
    )
    $('#file').onchange = async (ev) => {
      const file = ev.target.files[0]
      if (!file) return
      try {
        if (file.size > 16 * 1024 * 1024) throw Error()
        const data = inspectBackup(JSON.parse(await file.text()))
        if (!ev.target.isConnected) return
        const total = data.trips.length,
          added = data.trips.filter((x) => !find(x.uid)).length
        if (added + state.trips.length > 500) throw Error()
        incoming = data
        show(
          t('核对备份', 'Review backup'),
          `<div class="vform"><strong>${e(data.profile.name)} · ${e(data.profile.galaxy)}</strong>
     <p>${t('新增星球', 'New planets')} +${added} · ${t('跳过重复', 'Duplicates skipped')} ${total - added} · ${t('经典票', 'Classic tickets')} ${data.classic.tickets.length}</p>
     <p>${t('相同票号保留本机版本。', 'Local copies win on conflict.')}</p>
     <label><input type="checkbox" id="replace-profile"> ${t('同时使用备份中的档案', 'Replace profile too')}</label>
     ${b('merge', t('确认合并', 'Confirm merge'), 'primary')}${b('profile', t('取消', 'Cancel'))}</div>`,
          'vmodal',
        )
      } catch {
        if (ev.target.isConnected) {
          ev.target.value = ''
          $('#warning').textContent = t(
            '无法导入，请检查备份格式和容量。',
            'Check backup format and size.',
          )
        }
      }
    }
  }
  return {
    library,
    profile,
    avatar,
    collection,
    find,
    notify,
    actions: {
      profile: async () => {
        await library.ready
        edit()
      },
      async identity() {
        try {
          const ok = await library.profile({
            ...profile(),
            name: $('#nickname').value,
            galaxy: $('#galaxy').value,
            avatar: Number($('input[name="avatar"]:checked').value),
          })
          modal.close()
          notify(ok)
        } catch {
          $('#warning').textContent = t('请输入有效的昵称和星系名。', 'Check both names.')
        }
      },
      backup() {
        download(
          new Blob([library.backup(profile(), wallet.state)], { type: 'application/json' }),
          'OrbitAway-' + profile().id + '.json',
        )
      },
      choose() {
        $('#file').click()
      },
      async merge() {
        if (!incoming) return
        const ok = await library.merge(incoming, wallet, $('#replace-profile').checked)
        incoming = null
        passport()
        notify(ok)
      },
      revisit(id) {
        const x = find(id)
        if (x) open(structuredClone(x), true)
      },
      remove(id) {
        show(
          t('删除这颗星球和来信？', 'Delete planet and mail?'),
          `<p>${e(find(id)?.world.name || '')}</p>` +
            b('destroy', t('确认删除', 'Delete permanently'), 'primary', id),
        )
      },
      async destroy(id) {
        await library.remove(id)
        passport()
      },
      wipe() {
        show(
          t('清空本机旅行数据？', 'Clear local data?'),
          `<p>${t('档案、星球、信件、经典护照和当前浏览器的双人链接记录都将被删除。已下载的备份仍会保留。', 'Deletes profile, planets, letters, link history and classic passport. Downloads remain.')}</p>` +
            b('reset', t('确认清空', 'Confirm deletion'), 'primary'),
        )
      },
      async reset() {
        try {
          sessionStorage.removeItem('oa-duo-25')
          await clearInvites()
        } catch {}
        guest = fresh()
        await library.clear(true)
        wallet.clear()
        modal.close()
        home()
      },
    },
  }
}
