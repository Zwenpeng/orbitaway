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
  '.txt': 'text/plain; charset=utf-8',
}
const root = resolve('dist')
const port = Number(process.env.PORT ?? 4186)
createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost')
    const name = decodeURIComponent(url.pathname)
    const path = resolve(root, '.' + (name === '/' ? '/index.html' : name))
    if (!path.startsWith(root + sep)) throw Error()
    const data = await readFile(path)
    res.writeHead(200, {
      'Content-Type': types[extname(path)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    })
    res.end(data)
  } catch {
    res.writeHead(404).end('Not found')
  }
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port))
