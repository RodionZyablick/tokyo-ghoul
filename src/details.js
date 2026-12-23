// Small sheets of torn black ink, flight feathers, and two moving glints
// on the volume cover. These are independent of the original manga plates.
const { sin, cos, PI, abs, max, min, pow } = Math
const wrap = (n) => n - Math.floor(n)
const clamp = (n) => max(0, min(n, 1))
const cache = new Map()
function plume(red, blur) {
  const id = red * 12 + blur
  if (cache.has(id)) return cache.get(id)
  let c = document.createElement('canvas')
  c.width = 270
  c.height = 165
  const g = c.getContext('2d')
  const grad = g.createLinearGradient(112, 28, 121, 112)
  const colors = red
    ? ['#2a0208', '#dc1028', '#6a0513', '#250609']
    : ['#302b2f', '#070608', '#56525a', '#030206']
  colors.forEach((col, i) => grad.addColorStop(i / 3, col))
  g.fillStyle = grad
  g.fill(
    new Path2D(
      'M42 108 Q73 63 107 56 L92 68 Q115 51 149 49 L124 61 Q148 48 173 48 L164 53 Q187 41 240 62 Q214 56 195 73 L182 77 L190 67 Q168 86 132 89 L147 75 Q111 104 91 101 L99 93 Q81 104 42 108',
    ),
  )
  g.strokeStyle = red ? '#811123' : '#161418'
  g.lineWidth = 2.1
  g.stroke(new Path2D('M13 140 Q79 62 210 59'))
  g.strokeStyle = '#fcf9f455'
  g.lineWidth = 1.18
  g.stroke(new Path2D('M51 104 Q103 67 202 59'))
  for (let i = 0; i < 60; i++) {
    const x = 55 + i * 2.51,
      y = 60 + 0.00176 * (x - 207) ** 2
    g.beginPath()
    g.moveTo(x, y)
    g.lineWidth = 1 + sin(i * 4) * 0.75
    g.strokeStyle = i % 8 ? '#17041259' : '#fbf0f033'
    g.quadraticCurveTo(x + 10, y - 12, x + 27, y - 13 - 5 * sin(i * 0.071))
    g.moveTo(x, y)
    g.quadraticCurveTo(x + 13, y - 3, x + 34, y - 1)
    g.stroke()
  }
  if (blur) {
    const tile = document.createElement('canvas')
    tile.width = 270
    tile.height = 165
    const f = tile.getContext('2d')
    f.filter = 'blur(' + blur + 'px)'
    f.drawImage(c, 0, 0)
    c = tile
  }
  cache.set(id, c)
  return c
}
function feathers(g, t, w, h, mx, my) {
  const small = w <= h
  for (let i = 0; i < (small ? 10 : 18); i++) {
    const phase = i * 37.83
    const f = wrap(i * 0.6177 + t * (0.047 + 0.022 * cos(phase)))
    const z = (sin(phase * 3.3) + 1) * 0.5
    const x = w * (1.12 - f * 1.26 + 0.028 * sin(phase) * cos(t) + mx * z * 0.036)
    const y = h * (0.16 + sin(phase) * 0.36 + f * 0.67 + 0.054 * sin(t * 1.27 + phase) + my * z * 0.036)
    const s = max(0.65, min(1.7, h / 900)) * (20 + 116 * pow(z, 3))
    const text = small
      ? clamp((y / h - 0.45) * 7)
      : clamp((0.53 - x / w) * 7) * clamp((y / h - 0.1) * 9) * clamp((0.8 - y / h) * 9)
    g.save()
    g.translate(x, y)
    g.rotate(0.57 * sin(phase + t) + t * 0.36 + phase)
    g.scale(1, 0.36 + 0.64 * abs(cos(t * 0.96 + phase)))
    g.globalAlpha = (1 - text * 0.9) * 0.91
    g.drawImage(plume(i % 4 === 0, z > 0.9 ? 7 : z < 0.38 ? 3 : 0), -s * 0.5, -s * 0.31, s, s * 0.62)
    g.restore()
  }
}
function ash(g, t, w, h, mx, my, dust) {
  const mobile = w < h
  for (let i = 0; i < 145; i++) {
    const [a, b, z, j, v] = dust[i],
      f = wrap(a + t * (0.035 + j * 0.04))
    const x =
      w * ((mobile ? 0.79 : 0.69) - f * (0.45 + 0.26 * z) + 0.06 * sin(j * 48 + f * 7) + mx * v * 0.043)
    const y =
      h * ((mobile ? 0.39 : 0.87) - f * (0.63 + v * 0.3) + 0.175 * sin(f * 5 + b * 69) + my * 0.042 * v)
    const s = (0.7 + pow(z, 4) * 8) * min(1.6, w / 1100 + 0.3) * sin(PI * f)
    g.save()
    g.translate(x, y)
    g.rotate(2 * PI * (f + b))
    const limit = mobile ? clamp((0.62 - y / h) * 15) : clamp((x / w - 0.37) * 12)
    g.globalAlpha = sin(f * PI) * limit * 0.9
    g.beginPath()
    g.moveTo(-s * 0.9, s * 0.2)
    g.lineTo(-s * 0.3, -s * j)
    g.lineTo(s * j, -s * 0.42)
    g.lineTo(s * 0.8, s * 0.84 * v)
    g.lineTo(0, s * 0.15)
    g.lineTo(-s * 0.35, s * 0.7)
    g.fillStyle = '#0a0609'
    g.fill()
    g.restore()
  }
}
function gleam(g, t, w, h, mx) {
  const mobile = w < h,
    slant = -0.39 + 0.035 * sin(t),
    width = h * 0.33
  const x = w * (mobile ? 0.53 : 0.746) + w * 0.2 * mx + w * 0.205 * sin(0.54 * t)
  g.save()
  g.translate(x, h * (mobile ? 0.29 : 0.45))
  g.rotate(-slant)
  const m = g.createLinearGradient(-width * 0.26, 0, width, 0)
  for (const [k, a] of [
    [0, 0],
    [0.22, 0.065],
    [0.235, 0.012],
    [0.26, 0.143],
    [0.276, 0.005],
    [0.4, 0.06],
    [1, 0],
  ])
    m.addColorStop(k, 'rgba(255,225,215,' + a + ')')
  g.globalCompositeOperation = 'screen'
  g.fillStyle = m
  g.fillRect(-width, -h, 2 * width, h * 2)
  g.restore()
}
export function detail(g, id, t, w, h, mx, my, dust, bloom) {
  g.save()
  if (id === 'touka') feathers(g, t, w, h, mx, my)
  if (id === 'ghoul') ash(g, t, w, h, mx, my, dust)
  if (id === 'mask') gleam(g, t, w, h, mx)
  if (id === 'hunger') {
    const beat = wrap(t / 1.75)
    const pulse = pow(1 - clamp(beat * 7), 2) + 0.54 * pow(1 - clamp(abs(beat - 0.15) * 9), 2)
    const mobile = w < h
    for (let i = 0; i < 6; i++) {
      const a = i * 5.18 + t * 0.5
      bloom(
        w * (0.53 + 0.16 * sin(a) + mx * 0.08),
        h * ((mobile ? 0.46 : 0.79) + 0.25 * cos(a * 0.67) + my * 0.07),
        h * (0.39 + 0.12 * sin(a * 0.49)),
        '#990110',
        0.065 + 0.036 * sin(a) + 0.022 * pulse,
      )
    }
  }
  g.restore()
}
