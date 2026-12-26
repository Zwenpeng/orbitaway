import { station } from '../server/station.mjs'
import { spawn } from 'node:child_process'
import { modelHandler } from '../server/models.mjs'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, extname, sep } from 'node:path'
import './build.mjs'

const types = {
  '.html': 'text/html; charset=UTF-8',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.txt': 'text/plain; charset=utf-8',
}
const root = resolve('dist')
const port = Number(process.env.PORT ?? 4186)
const external = process.env.ORBITAWAY_ORIGIN || ''
if (external && (!external.startsWith('https://') || new URL(external).origin !== external))
  throw Error('An HTTPS origin without a trailing slash is required')
const serveStation = station(port, external)
const handle = external ? null : modelHandler(port)
createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost')
    const name = decodeURIComponent(url.pathname)
    if (name.startsWith('/station/')) return serveStation(req, res)
    if (name === '/oauth/github') {
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
        'Content-Security-Policy': "default-src 'self'; frame-ancestors 'none'",
      })
      return res.end('<script src="/src/duo/callback.js"></script>')
    }
    if (handle && name.startsWith('/v1/')) return handle(req, res)
    const path = resolve(root, '.' + (name === '/' ? '/index.html' : name))
    if (!path.startsWith(root + sep)) throw Error()
    const data = await readFile(path)
    res.writeHead(200, {
      'Content-Type': types[extname(path)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
      'X-Frame-Options': 'DENY',
      'X-Content-Type-Options': 'nosniff',
    })
    res.end(
      path === resolve(root, 'index.html')
        ? data
            .toString()
            .replace(
              '<head>',
              '<head><meta name="oa-station" content="3.5">' +
                (external ? '' : '<meta name="oa-gateway" content="local">'),
            )
        : data,
    )
  } catch {
    res.writeHead(404).end('Not found')
  }
}).listen(port, '127.0.0.1', () => {
  const url = 'http://127.0.0.1:' + port + '/?lang=zh'
  console.log(url)
  if (process.argv.includes('--open') && process.platform === 'win32') {
    spawn('explorer.exe', [url], { stdio: 'ignore', windowsHide: true }).on('error', () =>
      console.log('Open ' + url),
    )
  }
})
