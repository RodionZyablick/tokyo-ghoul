import { cinema } from './cinema.js'
import { initReader } from './story.js'
import { lite } from './lite.js'
import { air } from './air.js'
import { world } from './objects.js'
import { transition, prepareCuts } from './cuts.js'
import { Score } from './audio.js'
import { chapters } from './chapters.js'

const $ = (s) => document.querySelector(s)
const all = (s) => Array.from(document.querySelectorAll(s))
const frames = all('.frame')
const total = chapters.length
const num = (i) => String(i + 1).padStart(2, '0')
const audio = new Score(),
  weather = air($('#weather'))
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const body = document.body
const readHash = () => frames.findIndex((f) => location.hash === '#' + f.id)
let page = -1,
  inMenu = false,
  busy = false,
  targetPage = -1,
  queued = null,
  mode3D
let px = 0,
  py = 0,
  tx = 0,
  ty = 0,
  clock = 0,
  sceneStart = 0,
  stamp = 0,
  lastModel = 0
const picker = $('#picker'),
  menu = $('#menu'),
  sound = $('#sound')
const pickerItems = []
const goStep = (d) => go(((busy ? targetPage : page) + d + total) % total, d)
chapters.forEach((ch, i) => {
  const label = ch.title.join(' ').toLocaleLowerCase('ru')
  const text = ch.menu || label[0].toUpperCase() + label.slice(1)
  const row = document.createElement('button')
  row.dataset.scene = frames[i].id
  const image = frames[i].querySelector('.poster img').cloneNode()
  image.alt = ''
  row.innerHTML = '<b>' + num(i) + '</b><span class="label">' + text + '</span>'
  row.prepend(image)
  row.style.setProperty('--i', i)
  row.style.setProperty('--x', ch.x + '%')
  row.setAttribute('aria-label', 'Глава ' + num(i) + '. ' + text)
  row.onclick = () => {
    setMenu(false)
    go(i)
  }
  picker.append(row)
  pickerItems.push(row)
})
function setMenu(show) {
  inMenu = show
  body.classList.toggle('open', show)
  $('#contents').inert = !show
  $('#contents').setAttribute('aria-hidden', String(!show))
  $('#story').inert = show
  menu.setAttribute('aria-expanded', String(show))
  menu.setAttribute('aria-label', show ? 'Закрыть главы' : 'Главы')
  $('#menu span').textContent = show ? 'Закрыть' : 'Главы'
  if (show) menu.focus({ preventScroll: true })
  else if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
}
function arrive() {
  if (motion.matches) return
  const fade = { duration: 555, easing: 'cubic-bezier(.16,.82,.22,1)', fill: 'backwards' }
  const parts = all('#copy .overline,#title span,#line,#subtract,#ending')
  parts.forEach((n, i) => {
    const anim = n.animate(
      [
        { opacity: 0, translate: (i % 2 ? '34px' : '-19px') + ' 12px', filter: 'blur(7px)' },
        { opacity: 1, translate: '0px 0px', filter: 'blur(0px)' },
      ],
      { ...fade, delay: 109 + i * 56 },
    )
    anim.onfinish = () => anim.cancel()
  })
}
function change(i, initial = false) {
  page = i
  const data = chapters[i]
  frames.forEach((f, k) => {
    f.classList.toggle('active', k === i)
    f.setAttribute('aria-hidden', String(k !== i))
    pickerItems[k].setAttribute('aria-current', String(k === i))
  })
  body.classList.toggle('paper', frames[i].classList.contains('light'))
  const scene = frames[i].id
  $('#copy').dataset.scene = scene
  $('#chapter').textContent = 'Глава ' + num(i)
  $('#name').textContent = data.name
  $('#title').innerHTML = data.title.map((t) => '<span>' + t + '</span>').join('')
  $('#line').innerHTML = data.line.join('<br>')
  sceneStart = clock
  cinema.enter(frames[i], clock)
  $('#subtract')?.remove()
  if (scene === 'count') {
    let count = 1000
    const button = document.createElement('button')
    button.id = 'subtract'
    button.innerHTML = '<span>Вычесть семь</span>'
    button.onclick = () => {
      if (!motion.matches) cinema.jolt(clock)
      count = count < 8 ? 1000 : count - 7
      $('#title span').textContent = count + ' − 7'
      if (audio.enabled) audio.tone(audio.ctx.currentTime, 112, 0.13, 0.6)
      if (!motion.matches)
        $('#title').animate(
          [
            { opacity: 0.24, filter: 'blur(4px)' },
            { opacity: 1, filter: 'none' },
          ],
          { duration: 275 },
        )
      button.lastChild.textContent = count < 8 ? 'Начать счёт заново' : 'Вычесть семь'
    }
    $('#copy').append(button)
  }
  audio.cue(scene)
  if (!initial) {
    const hash = '#' + frames[i].id
    if (location.hash !== hash) {
      try {
        history.replaceState(null, '', hash)
      } catch {
        /* isolated HTML preview */
      }
    }
    arrive()
  }
  refresh(true)
}
function go(id, direction) {
  if (busy) {
    queued = [id, direction]
    return
  }
  if (id === page || id < 0 || id >= total) return
  if (motion.matches) {
    change(id)
    return
  }
  busy = true
  targetPage = id
  const scene = frames[id].id
  audio.cut(scene)
  $('#copy').animate(
    [
      { opacity: 1, filter: 'blur(0px)' },
      { opacity: 0, filter: 'blur(11px)' },
    ],
    { duration: 320, fill: 'forwards' },
  )
  transition($('#cut'), {
    dir: direction || Math.sign(id - page),
    kanji: chapters[id].kanji,
    scene,
    swap() {
      $('#copy')
        .getAnimations()
        .forEach((anim) => anim.cancel())
      change(id)
      if (scene === 'reaper') weather.burst(innerWidth * 0.68, innerHeight * 0.63, clock)
      if (scene === 'ghoul') weather.burst(innerWidth * 0.48, innerHeight * 0.6, clock)
    },
    finish() {
      busy = false
      if (queued) {
        const next = queued
        queued = null
        go(...next)
      }
    },
  })
}
function refresh(force) {
  const scene = frames[page].id
  cinema.draw(clock, px, py, motion.matches, force, audio)
  weather.draw(scene === 'reaper' ? clock - sceneStart : clock, scene, px, py)
  if (force || clock - lastModel >= 1 / 45) {
    lastModel = clock
    if ((scene === 'count' || scene === 'reaper') && mode3D === undefined) {
      const layer = $('#space')
      try {
        mode3D = world(layer)
      } catch {
        mode3D = null
      }
      if (!mode3D) {
        const replacement = layer.cloneNode()
        layer.replaceWith(replacement)
        mode3D = lite(replacement)
      }
    }
    mode3D?.draw(clock, scene, px, py)
  }
}
function loop(now) {
  requestAnimationFrame(loop)
  if (inMenu || document.getElementById('reader').open || document.hidden || motion.matches) {
    stamp = now
    return
  }
  const dt = Math.min((now - stamp) / 1000, 0.065)
  if (dt < 1 / 75) return
  stamp = now
  clock += dt
  const f = 1 - Math.exp(-dt * 4.2)
  px += (tx - px) * f
  py += (ty - py) * f
  refresh(false)
}
function resize() {
  mode3D?.size()
  weather.resize()
  if (page >= 0) refresh(true)
}
$('#replay').onclick = () => go(0, 1)
menu.onclick = () => setMenu(!inMenu)
sound.onclick = async () => {
  const enabled = await audio.toggle()
  sound.setAttribute('aria-pressed', enabled)
  sound.setAttribute('aria-label', enabled ? 'Выключить звук' : 'Включить звук')
  $('#sound em').textContent = enabled ? 'вкл' : 'выкл'
}
let wheel = 0,
  lastWheel = -1000
addEventListener(
  'wheel',
  (e) => {
    if (e.ctrlKey || inMenu || $('#reader').open) return
    const dy = (e.deltaMode === 1 ? 20 : e.deltaMode === 2 ? innerHeight : 1) * e.deltaY
    if (Math.abs(dy) < 2 || Math.abs(e.deltaX) > Math.abs(dy)) return
    const now = performance.now()
    if (busy) {
      lastWheel = now
      wheel = 0
      return
    }
    if (now - lastWheel > 210) wheel = 0
    lastWheel = now
    wheel += dy
    if (Math.abs(wheel) > 32) {
      const s = Math.sign(wheel)
      wheel = 0
      if (page + s < total && page + s >= 0) go(page + s, s)
    }
  },
  { passive: true },
)
let start
addEventListener('pointerdown', (e) => {
  if (inMenu || $('#reader').open || !e.isPrimary || e.target.closest('button,a')) return
  start = { x: e.clientX, y: e.clientY }
  if (e.pointerType === 'touch') {
    tx = (e.clientX / innerWidth) * 2 - 1
    ty = (e.clientY / innerHeight) * 2 - 1
  }
  if (!motion.matches) {
    weather.burst(start.x, start.y, clock)
    if (audio.enabled) audio.tone(audio.ctx.currentTime, audio.root * 6, 0.04, 1.6)
  }
})
function release(e) {
  if (!start || inMenu || !e.isPrimary) return
  const dx = start.x - e.clientX,
    dy = start.y - e.clientY
  start = null
  if (!busy && Math.max(Math.abs(dy), Math.abs(dx)) < 9) {
    if (e.clientX < innerWidth * 0.21) goStep(-1)
    else if (e.clientX > innerWidth * 0.79) goStep(1)
  }
  if (!busy && Math.max(Math.abs(dy), Math.abs(dx)) > 42) {
    const dir = Math.sign(Math.abs(dy) > Math.abs(dx) ? dy : dx)
    if (page + dir >= 0 && page + dir < total) go(page + dir, dir)
  }
}
addEventListener('pointerup', release)
addEventListener('pointercancel', () => {
  start = null
})
addEventListener(
  'pointermove',
  (e) => {
    tx = (e.clientX / innerWidth) * 2 - 1
    ty = (e.clientY / innerHeight) * 2 - 1
  },
  { passive: true },
)
document.documentElement.addEventListener('pointerleave', () => {
  tx = ty = 0
})
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.target.closest('dialog')) return
  if (e.code === 'KeyM') {
    setMenu(!inMenu)
    return
  }
  if (inMenu) {
    if (e.key === 'Escape') setMenu(false)
    if (e.key.startsWith('Arrow')) {
      const stride = innerWidth <= innerHeight ? 4 : 6
      const d = (/Down|Right/.test(e.key) ? 1 : -1) * (/Down|Up/.test(e.key) ? stride : 1),
        index = pickerItems.indexOf(document.activeElement)
      pickerItems[index < 0 ? page : (index + d + total) % total].focus()
      e.preventDefault()
    }
    return
  }
  if (e.key === ' ' && e.target.closest('button')) return
  if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)) goStep(-1)
  else if (['ArrowDown', 'ArrowRight', 'PageDown', ' '].includes(e.key)) goStep(1)
  else if (e.key === 'Home') go(0)
  else if (e.key === 'End') go(total - 1)
  else if (e.shiftKey && /^Digit[0-9]$/.test(e.code)) go(9 + (Number(e.code.at(-1)) || 10))
  else if (e.shiftKey && /^Key[QWER]$/.test(e.code)) go(20 + 'QWER'.indexOf(e.code.at(-1)))
  else if (/^[0-9]$/.test(e.key)) go((Number(e.key) || 10) - 1)
  else return
  e.preventDefault()
})
addEventListener('hashchange', () => go(Math.max(0, readHash())))
addEventListener('resize', resize)
motion.addEventListener('change', () => {
  tx = ty = px = py = 0
  resize()
})
document.addEventListener('visibilitychange', () => {
  if (audio.ctx && audio.enabled) {
    if (document.hidden) audio.ctx.suspend()
    else audio.ctx.resume()
  }
})
initReader({ frames, chapters, current: () => (busy ? targetPage : page), go, setMenu, number: num })
document.fonts.load('80px Brush', '千')
if (!motion.matches) (window.requestIdleCallback || window.setTimeout)(prepareCuts)
resize()
change(Math.max(0, readHash()), true)
requestAnimationFrame(loop)
