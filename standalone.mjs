import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const root = new URL('./dist/', import.meta.url)
const file = (path, encoding) => readFileSync(new URL(path, root), encoding)
const read = (path) => file(path, 'utf8')
const mimes = {
  svg: 'image/svg+xml',
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  woff2: 'font/woff2',
}
const inline = (path) => 'data:' + mimes[path.split('.').pop()] + ';base64,' + file(path).toString('base64')
const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const css = read('style.css').replace(/url\(([^)]+)\)/g, (all, path) =>
  path.startsWith('#') ? all : 'url("' + inline(path) + '")',
)
const art = read('index.html')
  .replace(/<link rel="preload"[^>]*>/g, '')
  .replace(/<script defer src="app.js"><\/script>/, '')
  .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + css + '</style>')
  .replace(/(src|href)="(art\/[^"]+|flower\.svg)"/g, (_, key, path) => key + '="' + inline(path) + '"')
  .replace('<a href="sources.html">Источники</a>', '<button id="credits-open">Источники</button>')
const src = read('sources.html')
  .split('<h1>Источники</h1>')[1]
  .split('<a href="index.html">Вернуться')[0]
  .replace(/<a href="three-LICENSE.txt">Three.js<\/a>/, 'Three.js')
  .replace(/<a\s+href=/g, '<a target="_blank" rel="noopener noreferrer" href=')
const notices = [
  'three-LICENSE.txt',
  ...readdirSync(new URL('fonts/', root))
    .filter((f) => f.endsWith('OFL.txt'))
    .map((f) => 'fonts/' + f),
]
const credits = `
<style>
 #notices{width:min(92vw,730px);max-height:88svh;background:#101013;color:#eee;border:1px solid #433;padding:24px;overflow:auto;user-select:text;touch-action:pan-y}
 #notices::backdrop{background:#000c} #notices a{color:#ffd5d9;text-decoration:underline}
 #notices strong{display:block;margin-top:1em}
 #notices pre{white-space:pre-wrap;word-break:break-word;color:#aaa;font-size:13px}
 #notices summary{cursor:pointer} #notices button{padding:.6em 1em;background:#9f0b26;float:right}
 #notices h2{margin:0;font:normal 35px Roman}
 #credits-open{color:inherit;font:inherit;margin-left:auto}
</style>
<dialog id="notices"><form method="dialog"><button>Закрыть</button></form>
<h2>Источники</h2>${src}
${notices.map((f) => '<details><summary>' + f + '</summary><pre>' + esc(read(f)) + '</pre></details>').join('')}</dialog>`
const code = read('app.js').replace(/<\/script/gi, '<\\/script')
const scripts = `<script>
document.getElementById('credits-open').onclick=()=>document.getElementById('notices').showModal()
document.getElementById('notices').addEventListener('keydown',e=>e.stopPropagation());
${code}
</script>`
const out = art.replace('</body>', () => credits + scripts + '</body>')
const target = fileURLToPath(new URL('./Tokyo-Ghoul-Edit.html', import.meta.url))
writeFileSync(target, out)
console.log(target, out.length)
