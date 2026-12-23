// Structural checks run with plain Node, including on a freshly extracted ZIP.
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { chapters } from './src/chapters.js'
import { cuts } from './src/cuts.js'
import { story } from './src/story.js'
import { blinkAt, hungryEyes } from './src/eyelids.js'
const read = (name) => readFileSync(new URL(name, import.meta.url), 'utf8')
const html = read('dist/index.html'),
  css = read('dist/style.css')
const list = [...html.matchAll(/<section\s+id="([a-z]+)"/g)].map((m) => m[1])
assert.equal(list.length, 24)
assert.deepEqual(list.slice(-10), [
  'lab',
  'centipede',
  'bridge',
  'siege',
  'hide',
  'route',
  'flowers',
  'clash',
  'reaper',
  'silence',
])
assert.ok(!html.includes('class="rail"') && !html.includes('<footer>'))
assert.deepEqual(list, Object.keys(story))

assert.equal(new Set(list).size, list.length)
assert.equal(chapters.length, list.length)
assert.equal(new Set(Object.values(cuts).map((v) => v[0])).size, list.length)
assert.equal(read('dist/sources.html').match(/<li>/g).length, list.length)
assert.equal(html, read('public/index.html'))
assert.equal(css, read('public/style.css'))
for (const [i, id] of list.entries()) {
  assert.ok(cuts[id]?.[1] > 0, id)
  assert.ok(story[id]?.length === 2 && story[id].every((v) => v.length > 50), id)
  assert.equal(chapters[i].line.length, 2)
}
assert.ok(html.includes('href="https://rodionzyablick.github.io/Portfolio/#tokyo-ghoul"'))
const assets = [...html.matchAll(/(?:src|href)="([^"#]+)"/g), ...css.matchAll(/url\(([^#)]+)\)/g)].map(
  (m) => m[1],
)
for (const file of new Set(assets)) {
  assert.ok(!file.includes('://'), file)
  assert.ok(existsSync(new URL('dist/' + file, import.meta.url)), file)
}
const single = new URL('Tokyo-Ghoul-Edit.html', import.meta.url)
if (existsSync(single)) {
  const page = readFileSync(single, 'utf8')
  assert.ok(page.includes('id="credits-open"') && page.includes('id="notices"'))
  assert.ok(!page.includes('src="app.js"'))
  assert.ok(!page.includes('href="style.css"'))
  assert.ok(!page.includes('src="art/'))
  assert.ok(!page.includes('url(fonts/'))
  assert.equal(page.match(/<section\s+id="/g).length, list.length)
}
// Record the actual eye aperture for a full hunger cycle without a browser.
// The pupil can move, but no lid should cover the painted eye at any time.
const oldPath = globalThis.Path2D
globalThis.Path2D = class {
  constructor(d) {
    this.d = d
  }
}
try {
  const noop = () => {}
  const clips = []
  const g = {
    save: noop,
    restore: noop,
    fill: noop,
    stroke: noop,
    beginPath: noop,
    arc: noop,
    moveTo: noop,
    lineTo: noop,
    drawImage: noop,
    fillRect: noop,
    clip: (path) => clips.push(path.d),
    createRadialGradient: () => ({ addColorStop: noop }),
  }
  for (let i = 0; i < 344; i++) hungryEyes(g, {}, i / 60, 0, 0, 0.9, 0.4, 0)
  assert.equal(clips.length, 344)
  assert.equal(new Set(clips).size, 1)
  assert.ok(clips[0].startsWith('M1594,237C1631,198,1706,211,1752,276'))
} finally {
  if (oldPath) globalThis.Path2D = oldPath
  else delete globalThis.Path2D
}
// A full blink must hold shut, including on a 24 Hz display.
for (const [time, hold] of [
  [2.7, 0.066],
  [3.37, 0.073],
]) {
  assert.equal(blinkAt(time - 0.13, time, hold), 0)
  assert.equal(blinkAt(time, time, hold), 1)
  assert.equal(blinkAt(time + 0.042, time, hold), 1)
  assert.equal(blinkAt(time + 0.31, time, hold), 0)
  for (const x of [-0.065, hold + 0.092]) {
    const fraction = blinkAt(time + x, time, hold)
    assert.ok(fraction > 0 && fraction < 1)
  }
}
const readme = read('README.md')
for (const scene of ['flowers', 'surgery', 'hunger', 'reaper', 'silence']) {
  const url = 'docs/gifs/' + scene + '.gif'
  assert.ok(readme.includes('](' + url + ')'))
  const image = readFileSync(new URL(url, import.meta.url))
  assert.equal(image.toString('ascii', 0, 6), 'GIF89a')
  assert.ok(image.includes(Buffer.from('NETSCAPE2.0')))
}
console.log(list.length + ' chapters, ' + new Set(assets).size + ' local references. Verification passed.')
