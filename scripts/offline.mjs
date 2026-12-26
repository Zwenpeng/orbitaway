// Package a self-contained edition. Build after scripts/build.mjs.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { build } from 'esbuild'
import { createHash } from 'node:crypto'

const read = (path) => readFile('dist/' + path, 'utf8')
let html = await read('index.html')
const bundle = await build({
  entryPoints: ['dist/src/app.js'],
  bundle: true,
  write: false,
  format: 'iife',
  minify: true,
  plugins: [
    {
      name: 'inline-art',
      setup(builder) {
        builder.onLoad({ filter: /[\\/]assets\.js$/ }, async () => {
          let contents = await read('src/assets.js')
          for (const name of ['cover.webp', 'atlas.webp', 'mark.svg', 'first-light.mp3']) {
            const mime = name.endsWith('.mp3')
              ? 'audio/mpeg'
              : name.endsWith('.svg')
                ? 'image/svg+xml'
                : 'image/webp'
            const base64 = (await readFile('dist/assets/' + name)).toString('base64')
            contents = contents.replace('./assets/' + name, 'data:' + mime + ';base64,' + base64)
          }
          return { contents, loader: 'js' }
        })
      },
    },
  ],
})
const js = bundle.outputFiles[0].text
const digest = createHash('sha256').update(js).digest('base64')
const css = await build({
  stdin: {
    contents: '@import "./fonts/noto.css"; @import "./src/style.css";',
    resolveDir: process.cwd() + '/dist',
    loader: 'css',
  },
  bundle: true,
  write: false,
  minify: true,
  loader: { '.svg': 'dataurl', '.woff2': 'dataurl' },
})
const notices = await Promise.all(
  [
    'LICENSE',
    'NOTICE.txt',
    'three.txt',
    'gifenc.txt',
    'mediabunny.txt',
    ...['archivo-black', 'space-mono', 'dm-sans', 'noto-sans-sc'].map((n) => 'fonts/' + n + '.txt'),
  ].map(read),
)
html = html
  .replace(/<link[^>]+>/g, '')
  .replace(/<script[^>]*><\/script>/, () => '<style>' + css.outputFiles[0].text + '</style>')
  .replace(
    "default-src 'self';",
    "default-src 'none'; script-src 'sha256-" + digest + "'; font-src data:;",
  )
  .replace("media-src 'self'", 'media-src')
  .replace("connect-src 'self'", "connect-src 'none'")
  .replace('</body>', () => '<script>' + js + '</script></body>')
await mkdir('output', { recursive: true })
await writeFile(
  'output/OrbitAway.html',
  html + '\n<!--\n' + notices.join('\n').replaceAll('--', '—') + '\n-->\n',
)
console.log('Wrote output/OrbitAway.html')
