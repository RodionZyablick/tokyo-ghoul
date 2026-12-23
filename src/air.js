import { atmosphere } from './atmosphere.js'
import { loopArt } from './loops.js'
import { detail } from './details.js'
import { petals } from './petals.js'
const tau = Math.PI * 2,
  { sin, cos, abs } = Math
const wrap = (v, d) => ((v % d) + d) % d
// A bent petal, turned around its long axis. Small cached canvases give
// the near and far planes different circles of confusion.
function petal(level, light, turn) {
  const image = document.createElement('canvas')
  image.width = 184
  image.height = 132
  const g = image.getContext('2d')
  g.translate(92, 62)
  if (level) g.filter = 'blur(' + level + 'px)'
  const grad = g.createLinearGradient(-61, -32, 65, 20)
  const stops = light
    ? ['#8f8784', '#ffffff', '#f0e9dc', '#b7a697']
    : turn
      ? ['#28040a', '#850916', '#dd0920', '#fa2636']
      : ['#65000e', '#e91632', '#9c0010', '#41000c']
  stops.forEach((col, i) => grad.addColorStop(i / 3, col))
  g.fillStyle = grad
  g.beginPath()
  g.moveTo(-66, 14)
  g.bezierCurveTo(-19, -30, -5, -17, 4, -18)
  g.bezierCurveTo(22, -19, 49, -6, 61, -14)
  g.bezierCurveTo(24, 27, 5, 13, -18, 11)
  g.quadraticCurveTo(-33, 7, -66, 14)
  g.fill()
  if (!level) {
    g.fillStyle = light ? '#f0eeee' : '#fa142e'
    g.beginPath()
    g.moveTo(-58, 10)
    g.quadraticCurveTo(-19, -17, 21, -13)
    g.quadraticCurveTo(-14, -12, -58, 10)
    g.fill()
    g.fillStyle = light ? '#a9a39580' : '#31050c77'
    g.beginPath()
    g.moveTo(45, -8)
    g.quadraticCurveTo(9, 10, -8, 7)
    g.quadraticCurveTo(21, 22, 45, -8)
    g.fill()
  }
  return image
}
export function air(canvas) {
  const ctx = canvas.getContext('2d')
  let w, h, scale
  const cache = new Map()
  let seed = 996
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const dust = Array.from({ length: 265 }, () => [r(), r(), r(), r(), r()])
  const drops = Array.from({ length: 148 }, () => [r(), r(), r(), r()])
  const bits = Array.from({ length: 38 }, (_, i) => [r(), r(), r(), r(), i % 6 === 0 ? 1 : r() * 0.69])
  const front = [
    [0.012, 0.68, 1.6, 1.28],
    [0.435, 0.917, 1.3, 1.65],
    [0.939, 0.16, -1.2, 1.28],
    [0.79, 0.802, 0.15, 1.42],
    [0.374, 0.166, -0.8, 0.83],
    [0.94, 0.58, -0.71, 0.65],
  ]
  let pops = []
  function resize() {
    const d = Math.min(devicePixelRatio, 1.45)
    w = innerWidth
    h = innerHeight
    scale = Math.min(1.7, Math.max(0.72, w / 1390))
    canvas.width = w * d
    canvas.height = h * d
    ctx.setTransform(d, 0, 0, d, 0, 0)
  }
  function bloom(x, y, s, c, alpha) {
    let glow = ctx.createRadialGradient(x, y, 0, x, y, s)
    glow.addColorStop(0, c)
    glow.addColorStop(1, '#8c021600')
    ctx.fillStyle = glow
    ctx.globalAlpha = alpha
    ctx.fillRect(x - s, y - s, s * 2, s * 2)
  }
  function leaf(x, y, size, angle, spin, level, light, alpha) {
    const k = level + ':' + light + ':' + (spin > 0)
    if (!cache.has(k)) cache.set(k, petal(level, light, spin > 0))
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.scale(1, 0.16 + 0.9 * abs(spin))
    ctx.drawImage(cache.get(k), -size * 0.5, -size * 0.36, size, size * 0.72)
    ctx.restore()
  }
  function burst(x, y, t) {
    for (let j = 0; j < 36; j++)
      pops.push({ x, y, t, a: r() * tau, v: r() ** 2 * 235 + 12, s: r() * 1.1 + 0.45 })
    pops = pops.slice(-190)
  }
  function draw(t, id, px, py) {
    ctx.clearRect(0, 0, w, h)
    const white = id === 'flowers' || id === 'silence' || id === 'visitor',
      light = white || ['district', 'count', 'touka', 'siege', 'rush', 'hide', 'clash'].includes(id),
      rainy = id === 'encounter' || id === 'bridge'
    atmosphere(ctx, id, t, w, h, px, py, dust, bloom, leaf)
    if (id === 'prologue' || id === 'mask') {
      bloom(
        w * 0.945 + px * 13,
        h * (0.52 + 0.05 * sin(t * 0.4)),
        w * 0.31,
        '#bd071e',
        0.14 + 0.06 * sin(t * 0.67),
      )
      bloom(w * 0.48 + px * 23, h * 0.84 + py * 10, w * 0.28, '#900916', 0.16 + 0.08 * cos(t * 0.8))
      bloom(w * 0.07, h * 0.32, w * 0.24, '#750010', 0.075 + 0.06 * sin(0.5 * t))
    }
    detail(ctx, id, t, w, h, px, py, dust, bloom)
    loopArt(ctx, id, t, w, h, px, py, dust, bloom)
    if (rainy) {
      for (const [a, b, z, j] of drops) {
        const x = wrap(a * (w + 80) - t * 55 * (z + 0.43), w + 80) - 40,
          y = wrap(b * (h + 150) + t * (480 + 580 * z), h + 150) - 100
        const len = 15 + j * 54
        ctx.strokeStyle = '#f4f4ff'
        ctx.globalAlpha = 0.08 + 0.16 * j
        ctx.lineWidth = 0.32 + z * 0.68
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x - len * 0.084, y + len)
        ctx.stroke()
        if (j < 0.38) {
          const q = wrap(b + t * (0.005 + 0.04 * z * z), 1)
          ctx.globalAlpha = 0.16 + 0.2 * sin(q * Math.PI)
          ctx.beginPath()
          ctx.ellipse(a * w, q * h, 1.6 * z + 0.3, 3 * z + 0.3, 0, 0, tau)
          ctx.fillStyle = '#111221'
          ctx.fill()
          ctx.beginPath()
          ctx.arc(a * w, q * h + z * 1.3, z + 0.3, 0, Math.PI)
          ctx.stroke()
        }
      }
    }
    for (let i = 0; i < (w < 680 ? 123 : 222); i++) {
      const [a, b, z, f, j] = dust[i]
      const x =
        wrap(a * (w + 50) + t * (13 * z + 3) + px * z * 17 + 14 * sin(f * 43 + t * 0.55), w + 50) - 25
      const y =
        wrap(b * (h + 50) - t * (5 + 18 * z) + py * z * 19 + 16 * sin(t * 0.38 + j * 35), h + 50) - 25
      let sz = (0.39 + z * z * 1.55) * scale
      const red = j > 0.41
      if (red && f > 0.7 && !light && id !== 'ghoul') bloom(x, y, sz * 5, '#fe0921', 0.42)
      ctx.globalAlpha = (0.42 + 0.31 * sin(f * 88 + t * (0.6 + z * 2))) * (x < w * 0.39 ? 0.61 : 1)
      ctx.fillStyle = id === 'ghoul' ? '#0b0608' : red ? '#fb1634' : light ? '#121015' : '#ede6db'
      if (id === 'reaper') {
        ctx.fillRect(x, y, sz * (0.4 + f), sz * 4)
      } else {
        ctx.beginPath()
        ctx.arc(x, y, sz, 0, tau)
        ctx.fill()
      }
    }
    if (id === 'prologue' || id === 'encounter') {
      for (let i = 0; i < (rainy ? 16 : w < 680 ? 23 : bits.length); i++) {
        const [a, b, f, j, z] = bits[i]
        const p = t * (0.39 + f * 0.58) + j * tau
        const x = wrap(a * (w + 100) + t * (12 + 23 * z) + 32 * sin(p * 0.74) + px * z * 36, w + 100) - 50
        const y = wrap(b * (h + 100) + t * (9 + 18 * z) + 14 * cos(p) + py * z * 32, h + 100) - 50
        const size = (9 + 26 * z * z + 9 * f) * scale
        leaf(
          x,
          y,
          size,
          -0.84 + sin(p) * 0.63,
          cos(p * 1.28 + 1),
          z > 0.8 ? 4 : 0,
          white && i % 5 !== 0,
          (0.65 + z * 0.33) * (y > h * 0.22 && y < h * 0.66 && x < w * 0.41 ? 0.44 : 1),
        )
      }
      for (let i = 0; i < front.length; i++) {
        const [a, b, f, z] = front[i],
          p = i * 3.1 + t * 0.36
        const x = a * w + cos(p) * w * 0.035 + px * 21 * z
        const y = b * h + sin(p * 0.84) * h * 0.064 + py * 20 * z
        leaf(
          x,
          y,
          88 * z * scale,
          -0.7 + f * 0.3 + sin(p) * 0.56,
          0.61 + 0.36 * sin(p * 1.3),
          z < 1 ? 4 : 10,
          white && i % 3 !== 0,
          0.78,
        )
      }
    }
    ctx.globalAlpha = 1
    if (white) petals(ctx, t, w, h, px, py)
    pops = pops.filter((p) => t < p.t + p.s)
    for (const p of pops) {
      const q = (t - p.t) / p.s,
        radius = p.v * (1 - (1 - q) ** 3)
      let x = p.x + cos(p.a) * radius,
        y = p.y + sin(p.a) * radius + q * q * 67
      if (p.v > 139) leaf(x, y, 24 * scale, p.a + q * 5, cos(p.a - q * 3), 0, white, 1 - q)
      else {
        ctx.globalAlpha = 1 - q
        ctx.fillStyle = '#eb1227'
        ctx.fillRect(x, y, p.s * 2, p.s * 2)
      }
    }
    ctx.globalAlpha = 1
  }
  return { resize, draw, burst }
}
