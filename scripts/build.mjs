import { cp, mkdir, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { train } from './train.mjs'

const copy = (source, target = source) => cp(source, 'dist/' + target, { recursive: true })
await mkdir('dist/fonts', { recursive: true })
for (const path of ['index.html', 'watch.html', 'assets', 'src', 'LICENSE', 'NOTICE.txt'])
  await copy(path)
for (const [family, weight] of [
  ['archivo-black', 400],
  ['space-mono', 700],
  ['dm-sans', 'wght'],
  ['noto-sans-sc', 'wght'],
]) {
  const dir = 'node_modules/@fontsource' + (weight === 'wght' ? '-variable' : '') + '/' + family
  await copy(dir + '/LICENSE', 'fonts/' + family + '.txt')
  if (family === 'noto-sans-sc') {
    await copy(dir + '/files', 'fonts/files')
    await copy(dir + '/index.css', 'fonts/noto.css')
  } else {
    await copy(
      dir + '/files/' + family + '-latin-' + weight + '-normal.woff2',
      'fonts/' + family + '.woff2',
    )
  }
}
await copy('node_modules/qrcode-generator/dist/qrcode.mjs', 'src/qrcode.mjs')
// The renderer is a separate, on-demand module on the static site. The
// offline build folds it back into its single CSP-hashed script.
await build({
  entryPoints: ['src/universe/gl.js'],
  outfile: 'dist/src/universe/gl.js',
  bundle: true,
  format: 'esm',
  minify: true,
  legalComments: 'eof',
})
await copy('node_modules/gifenc/dist/gifenc.esm.js', 'src/universe/gifenc.js')
await build({
  entryPoints: ['src/universe/encode.js'],
  outfile: 'dist/src/universe/encode.js',
  bundle: true,
  format: 'esm',
  minify: true,
  legalComments: 'eof',
})
await copy('node_modules/mediabunny/LICENSE', 'mediabunny.txt')
await copy('node_modules/three/LICENSE', 'three.txt')
await copy('node_modules/gifenc/LICENSE.md', 'gifenc.txt')
const model = train()
await writeFile('dist/src/model.js', 'export default ' + JSON.stringify(model) + '\n')
console.log('Built dist/ with ' + model.rows + ' training examples')
