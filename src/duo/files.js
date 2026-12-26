import { download } from '../desk.js'
import { escape as e } from '../voyage/ui.js'
const accept = ['image/png', 'image/gif', 'video/mp4', 'video/webm']
const $ = (s) => document.querySelector(s)
const size = (n) => (n / 1048576).toFixed(2) + ' MB'
function filename(row) {
  return 'OrbitAway-' + row.id.slice(0, 8) + '.' + row.mime.split('/')[1]
}
async function transfer(op, key, data, signal) {
  const sending = op === 'upload'
  const res = await fetch('/station/account/' + op, {
    method: 'POST',
    cache: 'no-store',
    headers: {
      'X-OrbitAway': '2',
      'X-Seat': key,
      'Content-Type': sending ? data.type : 'application/json',
    },
    signal: AbortSignal.any ? AbortSignal.any([signal, AbortSignal.timeout(55000)]) : signal,
    body: sending ? data : JSON.stringify(data),
  })
  if (!res.ok) throw Error((await res.json()).error || 'network')
  return sending ? res.json() : res.blob()
}
export function privateFiles({ modal, t, btn, render, account, view, call, refresh }) {
  let chosen, link, cancel
  function release() {
    cancel?.abort()
    cancel = null
    if (link) URL.revokeObjectURL(link)
    link = chosen = null
  }
  modal.addEventListener('oa:replace', release)
  modal.addEventListener('close', () => {
    if (!modal.open) release()
  })
  window.addEventListener('pagehide', release)
  function listing() {
    const media = view()?.media
    if (!media || (!media.enabled && !media.items.length)) return ''
    return `<section class="vault-files">
      <strong>${t('私人纪念品', 'Private souvenirs')}</strong>
      <small>${size(media.used)} / ${size(media.quota)}</small>
      <progress value="${media.used}" max="${media.quota}"></progress>
      <p>${t('与档案单独保存和删除。导出账号 JSON 不含文件。请逐份下载。', 'Files have independent storage and removal. Download each separately from the JSON export.')}</p>
      ${media.items.map((row, i) => `<div class="vrow">${btn('retrieve', row.mime.split('/')[1].toUpperCase() + ' · ' + size(row.bytes) + ' · ' + e(new Date(row.created).toLocaleDateString()) + ' ↓', 'vlink', i)}${btn('removeFile', t('删除', 'Delete'), 'vlink', i)}</div>`).join('')}
      ${media.enabled ? btn('file', t('选取已下载的作品', 'Choose a saved file')) + `<input type="file" hidden accept="${accept.join(',')}" id="vault-file">` : ''}</section>`
  }
  function choose() {
    const input = $('#vault-file')
    input.onchange = () => {
      const item = input.files[0],
        media = view()?.media
      if (!item || !media || !input.isConnected) return
      input.value = ''
      const invalid = !accept.includes(item.type)
      if (invalid || item.size > media.limit || item.size > media.quota - media.used) {
        $('#vault-status').textContent = invalid
          ? t('请选 PNG、GIF、MP4 或 WebM。', 'Choose PNG, GIF, MP4 or WebM.')
          : t(
              '文件超过剩余空间或单份 16 MB 限制。请整理空间后再试。',
              'Above 16 MB or remaining space. Free space and retry.',
            )
        return
      }
      const url = URL.createObjectURL(item)
      render(`<strong>${t('存入这个账号？', 'Save in this account?')} · ${account().id.slice(0, 8)}</strong>
        <div class="vault-preview">${item.type.startsWith('image/') ? `<img src="${url}" alt="${t('所选作品', 'Selected file')}">` : `<video controls playsinline preload="metadata" src="${url}"></video>`}</div>
        <p>${e(item.name)} · ${size(item.size)}<br>${t('可用空间', 'Free space')} ${size(media.quota - media.used)}</p>
        <p>${t('完整文件将保存在这个服务，可能含位置等元数据。仅上传自己有权保存的内容。不会公开或传给 AI。', 'The complete file, including any location metadata, goes to this server. Only upload authorized work. No public or AI sharing.')}</p>
        ${btn('upload', t('确认上传', 'Upload file'), 'primary')}${btn('refresh', t('取消', 'Cancel'))}`)
      chosen = item
      link = url
    }
    input.click()
  }
  async function upload() {
    const owner = account()
    if (!owner || !chosen) throw Error('invalid')
    cancel = new AbortController()
    const { signal } = cancel
    $('#vault-status').textContent = t('上传中…', 'Uploading…')
    const reply = await transfer('upload', owner.secret, chosen, signal)
    if (!signal.aborted && owner === account())
      await refresh(
        reply.duplicate
          ? t('已存在同一份文件。', 'Already in your account.')
          : t('文件已存入账号。', 'File saved in this account.'),
      )
  }
  async function retrieve(i) {
    const item = view().media.items[i],
      owner = account()
    cancel = new AbortController()
    const { signal } = cancel
    const body = await transfer('download', owner.secret, { id: item.id }, signal)
    if (signal.aborted || owner !== account()) return
    if (body.size !== item.bytes || body.type !== item.mime) throw Error('invalid')
    download(body, filename(item))
  }
  function removeFile(i) {
    const item = view().media.items[i]
    render(`<strong>${filename(item)}　·　${size(item.bytes)}</strong>
      <p>${t('从账号中永久删除此文件？已下载的副本和原星球都会保留。', 'Permanently delete this account file? Your planets and downloads remain.')}</p>
      ${btn('unfile', t('确认删除', 'Delete file'), 'primary', i)}${btn('refresh', t('取消', 'Cancel'))}`)
  }
  async function unfile(i) {
    await call('unfile', { id: view().media.items[i].id })
    if (account()) await refresh(t('文件已删除。', 'File removed.'))
  }
  return { listing, actions: { file: choose, upload, retrieve, removeFile, unfile } }
}
