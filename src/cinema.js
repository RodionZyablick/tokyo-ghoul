import { fracture, rush } from './panels.js'
import { flex } from './deform.js'
import { coverEyes, surgeonEyes, hungryEyes } from './eyelids.js'
// Coordinates are in the original scans. Timing, local hinges and mattes stay
// in this space at every viewport width. A single canvas is reused across full-frame plates.
import { field, epilogue, strike } from './finale.js'
import { matte, cut, pose, end, paint, stroke, wisp, smooth, peak, glow, documentCanvas } from './ink.js'
const { sin, cos, PI, abs, min, max } = Math

function operation(g, img, t) {
  const breath = sin(t * 1.67),
    beat = t % 6.35
  const lift = smooth(0.52, 2.84, beat) - smooth(3.84, 6.12, beat)
  const look = smooth(0.35, 1.9, beat) - smooth(4.15, 5.82, beat)
  paint(g, img)
  const yaw = 0.039 * look + 0.01 * breath
  flex(
    g,
    img,
    [176, 12, 416, 408],
    (x, y) => {
      const f = smooth(201, 293, x) * smooth(576, 469, x) * smooth(28, 130, y) * smooth(418, 349, y)
      return [f * (3 * breath - yaw * (y - 351)), f * (yaw * (x - 359) - 8 * look - 2 * breath)]
    },
    (c) => surgeonEyes(c, img, beat, look, breath),
  )
  // Follow the outline of both wrists, the bridge and the two temples.
  // The spectacles stay attached to the fingers over the whole arc.
  const lower =
    'M228 685Q231 652 298 613Q313 609 329 618L377 649Q426 629 429 650L408 671Q468 659 457 690L419 713L394 721Q366 756 299 735Q250 756 228 685Z'
  const grip =
    'M249 507Q249 465 285 482L305 521L323 491Q370 470 400 438Q411 431 434 440L498 464Q564 499 526 523Q512 533 458 515L423 538Q492 537 515 544L521 555Q499 543 366 545Q365 602 329 592Q307 588 302 545L291 540Q286 564 269 555Q251 549 249 507Z'
  for (const path of [lower, grip]) {
    matte(g, path, '#000')
    stroke(g, path, '#000', 11)
  }
  pose(g, 265, 683, 0.092 * lift, -2 * breath, -18 * lift - 4 * breath)
  cut(g, img, lower)
  end(g)
  pose(g, 516, 506, 0.136 * lift - 0.034 + 0.014 * breath, 4 * breath, -32 * lift + 4 * breath)
  cut(g, img, grip)
  // Lens reflections cross at slightly different times as the wrist turns.
  for (const [x, y, rx, ry] of [
    [271, 518, 15, 34],
    [335, 548, 23, 38],
  ]) {
    g.save()
    g.beginPath()
    g.ellipse(x, y, rx, ry, -0.12, 0, 2 * PI)
    g.clip()
    const u = x - 96 + ((beat + (x === 271 ? 0.25 : 0)) % 3.175) * 72
    const beam = g.createLinearGradient(u - 22, y - 10, u + 20, y + 10)
    ;[0, 0.17, 0.63, 0.2, 0].forEach((a, i) => beam.addColorStop(i * 0.25, 'rgba(255,247,236,' + a + ')'))
    g.fillStyle = beam
    g.fillRect(x - 28, y - 44, 56, 88)
    end(g)
  }
  end(g)
}

function hunger(g, img, t, px, py) {
  // Local exposure sheet. The head moves first, then the jaw drops, then
  // the kakugan flares. The two eyelids have different closing times.
  const b = t % 5.72,
    draw = smooth(0.32, 1.76, b) - smooth(3.45, 5.59, b)
  const shudder = peak(b, 2.28, 0.67) * sin(b * 37)
  const take = smooth(1.55, 2.19, b) - smooth(2.82, 4.58, b)
  const jaw = take * 12 + 2 * sin(t * 4) + shudder * 2.2
  const turn = 0.096 * draw - 0.039 + 0.006 * shudder
  g.fillStyle = '#131313'
  g.fillRect(0, 0, 1920, 1080)
  g.drawImage(img, 0, 670, 1920, 410, 0, 670, 1920, 410)
  // Ease into the collar and jaw continuously, including the dark negative
  // space between lip and teeth. Keep the eye ink on the same skin.
  flex(
    g,
    img,
    [1120, 0, 800, 816],
    (x, y) => {
      const w = smooth(1130, 1242, x) * smooth(805, 548, y)
      const j = smooth(187, 330, y) * smooth(532, 402, y) * smooth(1610, 1388, x)
      const hair = smooth(276, 104, y) * smooth(1589, 1325, x)
      return [
        w * (6 * draw - turn * (y - 607) - 0.22 * jaw * j + hair * sin(4 * t + y * 0.024) * 7),
        w * (6 - 14 * draw + turn * (x - 1528) + jaw * j + hair * 8 * sin(3 * t + x * 0.026)),
      ]
    },
    (c) => hungryEyes(c, img, b, px, py, draw, take, shudder),
  )
  pose(g, 1528, 607, turn, 6 * draw, 6 - 14 * draw)
  // Fine black bangs and the long hard rim along the nape.
  for (let j = 0; j < 13; j++) {
    const a = j * 7.75
    wisp(
      g,
      1493 + a,
      98 - j * 0.94,
      1361 + a * 0.26,
      153 + a * 0.17,
      1234 + a,
      183 - a * 1.62 + 20 * sin(3 * t + j * 0.4),
      1.1,
      '#141315',
    )
    wisp(
      g,
      1864 - a * 0.3,
      553 + a * 0.52,
      1778 - a * 0.36,
      750 - a * 0.83,
      1711 - a * 0.6 + 13 * sin(t * 4 + j * 0.3),
      761 + a * 0.4,
      1.9,
      '#151416',
    )
  }
  end(g)
}

function captive(g, img, t, x, y, jolt) {
  const breath = sin(2.36 * t),
    spasm = peak(t % 4.4, 3.39, 0.4)
  const impact = max(spasm, jolt),
    shake = impact * sin(42 * t)
  paint(g, img)
  const tilt = 0.062 * sin(t * 1.73) + 0.045 * shake
  const l = peak(t % 4.4, 1.45, 0.43) + 0.59 * peak(t % 4.4, 2.03, 0.24)
  const r = peak(t % 4.4, 3.39, 0.47)
  flex(g, img, [254, 664, 232, 368], (u, v) => {
    const head = smooth(689, 728, v) * smooth(802, 765, v) * smooth(311, 342, u) * smooth(419, 390, u)
    const torso = smooth(682, 726, v) * smooth(876, 805, v)
    const left = u < 361,
      ankle = left ? 308 : 425
    const tap = max(left ? l : r, jolt * (left ? 0.6 : 1))
    const foot = smooth(43, 15, abs(u - ankle)) * smooth(931, 992, v) * smooth(1024, 1000, v)
    const calf = smooth(50, 17, abs(u - ankle)) * smooth(857, 914, v) * smooth(972, 946, v)
    return [
      torso * (1.9 * breath + (0.016 * breath - 0.017 * shake) * (v - 846)) +
        head * (1.3 * breath - tilt * (v - 742)) +
        foot * ((left ? -6 : 5) * tap + 2 * shake) +
        calf * 1.3 * breath,
      torso * (3 * breath - 3 * impact) +
        head * (tilt * (u - 368) + 2 * breath - 12 * impact) -
        calf * tap * 1.6 -
        foot * tap * (7 + (left ? -1 : 1) * (u - ankle) * 0.22),
    ]
  })
}
function acceptance(g, img, t) {
  const b = t % 7.85
  const raise = smooth(0.62, 3.42, b) - smooth(5.52, 7.77, b)
  const air = sin(t * 2.13),
    turn = -0.32 + 0.344 * raise + 0.009 * air
  paint(g, img)
  const rx = 1506,
    ry = 595
  const angle = 0.77 * turn
  flex(g, img, [1004, 0, 784, 720], (x, y) => {
    const neck = smooth(657, 474, y) * smooth(1030, 1188, x) * smooth(1787, 1671, x)
    const fly = smooth(330, 87, y) * smooth(1652, 1292, x)
    const hair = sin(2.64 * t + y * 0.012) * 13 + sin(t * 4.47 + y * 0.027) * 5
    const dx = x - rx,
      dy = y - ry
    return [
      neck * (9 * (1 - raise) + (1 - cos(angle)) * dx - sin(angle) * dy + fly * hair),
      neck *
        (18 * (1 - raise) +
          4 * air +
          sin(angle) * dx +
          (1 - cos(angle)) * dy +
          fly * 6 * sin(t * 2.1 + x * 0.02)),
    ]
  })
  pose(g, rx, ry, angle, 9 * (1 - raise), 18 * (1 - raise) + 4 * air)
  for (let i = 0; i < 27; i++) {
    const k = i / 26,
      u = sin(k * 19 + t * 3.21),
      flutter = 25 * sin(t * 2.45 + k * 6.8) + 9 * u
    wisp(
      g,
      1651 + k * 78,
      227 - k * 53,
      1512 + k * 62,
      67 + k * 100 + flutter * 0.27,
      1225 + k * 214 + 23 * u,
      159 - k * 165 + flutter,
      1.25 + 0.48 * cos(i),
      '#171313',
    )
    if (i % 2 === 0)
      wisp(
        g,
        1632,
        240,
        1514,
        181 + k * 80,
        1281 + k * 49 + flutter * 0.4,
        227 + k * 81 + flutter * 0.54,
        1.23,
        '#1d1717',
      )
  }
  end(g)
}

const scenes = {
  fracture,
  rush,
  centipede: kakuja,
  surgery: operation,
  hunger,
  count: captive,
  ghoul: acceptance,
  flowers: field,
  silence: epilogue,
  reaper: strike,
}
let coverStrip
let surface,
  ctx,
  img,
  frame,
  drawFrame,
  started = 0,
  previous = -1,
  hit = -99,
  beat = -1
export const cinema = {
  enter(f, now) {
    if (surface) surface.remove()
    if (frame) frame.classList.remove('playing')
    frame = f
    drawFrame = scenes[f.id]
    started = now
    previous = -1
    hit = -99
    beat = -1
    img = f.querySelector('.poster img')
    if (f.id === 'prologue') {
      if (!coverStrip) {
        const layer = documentCanvas(838, 276)
        layer.className = 'eyelids'
        layer.setAttribute('aria-hidden', 'true')
        coverStrip = layer.getContext('2d')
        coverStrip.setTransform(2, 0, 0, 2, -556, -824)
        f.querySelector('.poster').append(layer)
      }
      coverEyes(coverStrip, 0)
    }
    if (!drawFrame) return
    if (!surface) {
      surface = documentCanvas(1, 1)
      surface.setAttribute('aria-hidden', 'true')
      surface.className = 'animated'
      ctx = surface.getContext('2d', { alpha: false })
    }
    f.querySelector('.poster').append(surface)
    const redraw = () => {
      if (frame === f) this.draw(now, 0, 0, matchMedia('(prefers-reduced-motion: reduce)').matches, true)
    }
    for (const image of f.id === 'silence' ? [img, document.querySelector('#ghoul img')] : [img]) {
      if (!image.complete) image.addEventListener('load', redraw, { once: true })
    }
  },
  jolt(now) {
    hit = now
    const m = frame.querySelector('.memory')
    m.getAnimations().forEach((a) => a.cancel())
    m.animate(
      [
        { opacity: 0, translate: '10% 0' },
        { opacity: 1, offset: 0.12, translate: '0 0' },
        { opacity: 0.86, offset: 0.5 },
        { opacity: 0, translate: '-3% 0' },
      ],
      { duration: 1630 },
    )
  },
  draw(now, x, y, still, force, audio) {
    if (frame.id === 'prologue') {
      coverEyes(coverStrip, still ? 0 : now - started)
      return
    }
    if (
      !drawFrame ||
      !img.naturalWidth ||
      (frame.id === 'silence' && !document.querySelector('#ghoul img').naturalWidth)
    )
      return
    if (!force && now - previous < 1 / (frame.id === 'reaper' ? 52 : 30) - 0.002) return
    previous = now
    const t = still ? 3.24 : now - started
    if (!frame.classList.contains('playing') || force) {
      const w = frame.id === 'silence' ? 1680 : img.naturalWidth,
        h = frame.id === 'silence' ? 1040 : img.naturalHeight
      const desired =
        frame.id === 'centipede' ? 0.525 : frame.id === 'reaper' ? 3 : frame.id === 'flowers' ? 0.82 : 1
      const ratio = min(1.5, devicePixelRatio)
      const shown = frame.querySelector('.poster').clientWidth * ratio
      const k = min(desired, max(shown / w, frame.id === 'reaper' ? 2 : desired * 0.6))
      if (surface.width !== Math.round(w * k)) surface.width = Math.round(w * k)
      if (surface.height !== Math.round(h * k)) surface.height = Math.round(h * k)
      ctx.setTransform(surface.width / w, 0, 0, surface.height / h, 0, 0)
      frame.classList.add('playing')
    }
    ctx.save()
    drawFrame(ctx, img, t, x, y, max(0, 1 - (now - hit) * 1.8))
    ctx.restore()
    if (frame.id === 'reaper' && !still) {
      const n = Math.floor((t - 1.52) / 5.6)
      if (n > beat) {
        beat = n
        if (audio?.enabled) {
          audio.tone(audio.ctx.currentTime, 52, 0.42, 1.4)
          audio.tone(audio.ctx.currentTime + 0.04, 97, 0.15, 0.5)
        }
      }
    }
  },
}

// Downsample the print once at reading resolution. Tail segments follow
// the base with increasing delay, including the open spaces between hooks.
let armour
function kakuja(g, img, t, px, py) {
  const w = 1536,
    h = 864
  if (!armour) {
    armour = documentCanvas(w, h)
    const c = armour.getContext('2d')
    c.imageSmoothingQuality = 'high'
    c.drawImage(img, 0, 0, w, h)
  }
  g.save()
  g.scale(img.naturalWidth / w, img.naturalHeight / h)
  g.drawImage(armour, 0, 0)
  flex(g, armour, [760, 0, 776, 864], (u, v) => {
    const x = u / w,
      y = v / h
    const root = smooth(0.517, 0.83, x) * smooth(0.99, 0.83, y) * smooth(0.01, 0.13, y)
    const arc = smooth(0.87, 0.15, y)
    const turn = t * 1.36 - arc * 1.8
    const twitch = sin(t * 2.72 + arc * 4 - x * 11)
    const curl = sin(turn) * 49 + 13 * twitch + 16 * px
    return [
      root * ((arc + 0.32) * curl - 23) * smooth(1, 0.902, x),
      root * (cos(turn) * 29 - twitch * 11 + py * 12 - 7),
    ]
  })
  g.globalCompositeOperation = 'multiply'
  glow(g, 683, 197, 33, '#eb0a1b', 0.77 + 0.21 * sin(t * 2.7))
  glow(g, 718, 211, 18, '#de0216', 0.94)
  end(g)
}
