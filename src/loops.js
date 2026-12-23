// Motion under the typography. Every moving object is independent of the scans.
const { sin, cos, min, max, abs, PI } = Math
const TAU = 2 * PI,
  clamp = (v) => min(1, max(v, 0)),
  wrap = (v) => v - Math.floor(v)
const stamps = new Map()
function stamp(id, w, h, paint, blur = 0) {
  if (stamps.has(id)) return stamps.get(id)
  let tile = document.createElement('canvas')
  tile.width = w
  tile.height = h
  paint(tile.getContext('2d'))
  if (blur) {
    const soft = document.createElement('canvas')
    soft.width = w
    soft.height = h
    const g = soft.getContext('2d')
    g.filter = 'blur(' + blur + 'px)'
    g.drawImage(tile, 0, 0)
    tile = soft
  }
  stamps.set(id, tile)
  return tile
}
function page(index, near) {
  return stamp(
    'leaf' + index + near,
    196,
    236,
    (g) => {
      const shade = g.createLinearGradient(22, 57, 158, 156)
      const colors =
        index === 1
          ? ['#2e0209', '#dd092e', '#97051c', '#480007']
          : ['#565054', '#dad4d0', '#f7f2ee', '#c8c5c0', '#493c3f']
      colors.forEach((col, i) => shade.addColorStop(i / (colors.length - 1), col))
      g.fillStyle = shade
      const p = new Path2D('M31 50 Q75 26 144 38 Q145 99 165 183 Q113 168 58 199 Q55 137 31 50')
      g.fill(p)
      g.strokeStyle = '#140c0e43'
      g.lineWidth = 1.8
      g.stroke(p)
      for (let i = 0; i < 15; i++) {
        const x = 52 + 6 * i,
          top = 64 - i + 0.036 * (i - 9) ** 2
        g.fillStyle = index === 1 ? '#fffbf989' : '#141114a4'
        for (let j = 0; j < 16 - ((i * 3) % 5); j++) {
          if ((i + j) % 13 === 4) continue
          const y = top + j * 6.6
          g.fillRect(x + (y - 60) * 0.164, y, 3, 3.6)
        }
      }
      g.fillStyle = '#25051198'
      g.fillRect(121, 44, 13, 4)
    },
    near ? 5 : 0,
  )
}
function pages(g, t, w, h, x, y, dust) {
  const mobile = w < h,
    unit = min(w * 1.55, h)
  for (let i = 0; i < (mobile ? 7 : 13); i++) {
    const [a, b, z, j] = dust[i + 10]
    const f = wrap(t * (0.037 + z * 0.03) + a)
    const angle = TAU * (f + b),
      near = i % 6 === 0
    const X = wrap(i * 0.618 + f * 0.28 + cos(2 * angle) * 0.046 + 0.034 * x)
    const Y = f * 1.36 - 0.18 + 0.03 * sin(angle) + 0.024 * y
    const safe = mobile
      ? clamp((0.5 - Y) * 12)
      : 1 - clamp((0.51 - X) * 11) * clamp((Y - 0.12) * 12) * clamp((0.74 - Y) * 13)
    const s = unit * (near ? 0.167 : 0.047 + 0.063 * j)
    g.save()
    g.translate(X * w, Y * h)
    g.rotate(sin(angle * 1.8) * 1.04 + angle)
    g.transform(cos(2 * angle), sin(angle) * 0.3, 0.15, 0.78 + 0.22 * sin(angle), 0, 0)
    g.globalAlpha =
      (0.44 + 0.39 * z) *
      (0.12 + 0.88 * safe) *
      clamp((abs(X - (mobile ? 0.55 : 0.66)) + abs(Y - (mobile ? 0.24 : 0.35)) - 0.056) * 9)
    g.drawImage(page(i % 4 === 1 ? 1 : 0, near), -s * 0.42, -s * 0.5, s * 0.84, s)
    g.restore()
  }
}
// A weighted control point bows each surgical thread. A small bead runs along
// its quadratic path and leaves the frame before the phase wraps.
function threads(g, t, w, h, x, y, dust) {
  const mobile = w < h,
    unit = min(w * 1.2, h)
  for (let i = 0; i < 23; i++) {
    const [a, b, z, j, v] = dust[i * 4]
    const anchor = mobile ? (i % 2 ? 0.04 + 0.21 * a : 0.72 + 0.28 * a) : 0.425 + a * 0.596
    const top = anchor * w,
      bottom = top + unit * (0.25 * (j - 0.5) + 0.11 * sin(t * 0.53 + v * 21) + x * 0.062)
    const mid = (top + bottom) * 0.5 + unit * 0.067 * sin(t * 1.36 + b * 32)
    const red = i % 4 !== 0
    const q = wrap(t * (0.051 + 0.035 * b) + v),
      X = (1 - q) ** 2 * top + 2 * q * (1 - q) * mid + q * q * bottom,
      Y = (q * 1.36 - 0.18) * h
    const factor = (0.4 + 0.6 * z) * (0.58 + 0.41 * cos(a * 19 + t)) * (mobile ? 0.6 : 0.96)
    g.globalAlpha = clamp(factor * 0.85)
    g.lineWidth = (0.48 + z * 1.12) * min(1.3, unit / 650)
    const dye = g.createLinearGradient(0, 0, 0, h)
    dye.addColorStop(0, '#b90323')
    dye.addColorStop(0.26, red ? '#ec0b22' : '#fff7f3')
    dye.addColorStop(mobile ? 0.57 : 0.82, '#8b132800')
    g.strokeStyle = dye
    g.beginPath()
    g.moveTo(top, -0.18 * h)
    g.quadraticCurveTo(mid, h * 0.5, bottom, h * 1.18)
    g.stroke()
    if (q > 0.75 || q < 0.08 || !red) continue
    const r = unit * (0.0015 + 0.004 * z)
    g.globalAlpha = clamp((0.7 - q) * 9) * factor
    g.beginPath()
    g.ellipse(X, Y, r, r * (1.2 + 0.63 * y), 0, 0, TAU)
    g.fillStyle = '#be001d'
    g.fill()
    g.beginPath()
    g.arc(X - r * 0.31, Y - r * 0.52, r * 0.26, 0, TAU)
    g.fillStyle = '#ffbab6'
    g.fill()
  }
}
// Tapered ribbons with a travelling red edge and fine internal striations.
function tendrils(g, t, w, h, x, y, hunger) {
  const mobile = w < h
  const rows = hunger ? 3 : 5
  const unit = min(w, h)
  for (let i = 0; i < rows; i++) {
    const phase = i * 2.13 + (TAU * t) / (i % 2 ? 8 : 12)
    const right = i % 2 === 0
    const ox = right ? w * 1.08 : -0.05 * w
    const oy = h * (mobile ? 0.64 : 0.97)
    const width = unit * (hunger ? 0.012 : 0.038 + 0.009 * i)
    const point = (q, edge) => {
      const reach = mobile ? 0.45 : 0.43
      const X =
        ox + (right ? -1 : 1) * w * (q * (reach + i * 0.034) + sin(q * 5 + phase) * 0.058 + x * 0.012)
      const Y =
        oy - q * h * (mobile ? 0.25 : 0.3) + unit * (0.073 * sin(phase + q * 6.4) + i * 0.057 + 0.034 * y)
      const radius = width * (1 - q) ** 0.84 * (0.61 + 0.38 * cos(phase + q * 10))
      return [X + edge * 0.24 * radius, Y + edge * radius]
    }
    const strip = (top, bottom, color) => {
      g.beginPath()
      for (let j = 0; j <= 40; j++) g.lineTo(...point(j / 40, top))
      for (let j = 40; j >= 0; j--) g.lineTo(...point(j / 40, bottom))
      g.closePath()
      g.fillStyle = color
      g.fill()
    }
    g.globalAlpha = hunger ? 0.38 : mobile ? 0.63 : 0.86
    strip(-1, 1, '#020006')
    strip(-1, -0.89, '#a50019')
    strip(-0.86, -0.73, '#ff192c')
    strip(-0.47, -0.1, '#3d030f')
    strip(0.13, 0.23, '#85050d')
    strip(0.79, 0.84, '#fb0923')
    for (let k = 0; k < 8; k++) {
      const q = wrap(k * 0.12 + t / 4)
      const [X, Y] = point(q, -0.99)
      g.globalAlpha = sin(PI * q) * 0.58
      g.fillStyle = '#ff3c40'
      g.fillRect(X, Y, (1 - q) * 4, 1)
    }
  }
}
function glass(g, t, w, h, x, y, dust) {
  const mobile = w < h,
    unit = min(w, h)
  const pivot = w * ((mobile ? 0.53 : 0.74) + 0.04 * x + 0.024 * sin(t * 0.65))
  g.save()
  g.globalCompositeOperation = 'screen'
  const fade = g.createLinearGradient(pivot, 0, w * 0.39, h * 0.94)
  fade.addColorStop(0, '#ffefe9')
  fade.addColorStop(0.72, '#fbddd300')
  g.fillStyle = fade
  for (let i = 0; i < 6; i++) {
    const u = pivot - unit * (0.16 + 0.23 * i + 0.14 * sin(t * 0.37))
    g.globalAlpha = 0.05 + 0.02 * cos(t + i)
    g.beginPath()
    g.moveTo(pivot, -0.05 * h)
    g.lineTo(u, h)
    g.lineTo(u - 0.112 * unit, h)
    g.fill()
  }
  for (let i = 0; i < 41; i++) {
    const [a, b, z, f, j] = dust[i]
    const phase = wrap(t * (0.031 + 0.04 * f) + a)
    const angle = TAU * phase + j * 15
    const X = (0.44 + 0.63 * b - 0.27 * phase + 0.06 * x * z) * w
    const Y = h * (0.12 + phase * 0.86 + 0.03 * y * z)
    const s = unit * (0.005 + 0.045 * f ** 4)
    g.save()
    g.translate(X, Y)
    g.rotate(angle)
    g.scale(0.19 + 0.81 * abs(cos(2 * angle)), 1)
    g.globalAlpha = sin(PI * phase) ** 1.3 * (0.3 + 0.7 * abs(sin(angle * 3)) ** 9)
    g.fillStyle = i % 4 ? '#ffddd2' : '#f70628'
    g.beginPath()
    g.moveTo(0, -s)
    g.lineTo(s * 0.38, s)
    g.lineTo(-s * 0.58, s * 0.72)
    g.closePath()
    g.fill()
    g.restore()
  }
  g.restore()
}
function embers(g, t, w, h, x, y, dust) {
  const mobile = w < h,
    unit = min(w, h)
  // Coal flecks with a glowing, foil-thin hot edge. Larger flecks shed tiny sparks.
  const gust = sin((t * TAU) / 7)
  for (let i = 0; i < 118; i++) {
    const [a, b, z, f, j] = dust[i]
    const q = wrap(t * (0.036 + 0.081 * b) + a)
    const phase = q * TAU + f * 55
    const u = wrap(f + 0.21 * q + 0.042 * sin(phase * 2) + gust * 0.042 + x * 0.031 * z)
    const v = 0.99 - 1.19 * q + 0.03 * sin(phase) + y * 0.02
    const s = unit * (0.0014 + 0.012 * z ** 5)
    const text = mobile ? clamp((v - 0.5) * 16) : clamp((0.45 - u) * 13) * clamp((v - 0.14) * 15)
    g.save()
    g.translate(w * u, h * v)
    g.rotate(phase * 2)
    g.scale(0.25 + 0.84 * abs(cos(phase * 3)), 1)
    g.globalAlpha = sin(PI * q) * (0.3 + 0.68 * z) * (1 - 0.83 * text)
    g.beginPath()
    g.moveTo(-s, s * 0.92)
    g.lineTo(-0.44 * s, -0.34 * s)
    g.lineTo(0, -s)
    g.lineTo(0.62 * s, -0.19 * s)
    g.lineTo(s, 0.24 * s)
    g.lineTo(-0.38 * s, 0.3 * s)
    g.closePath()
    g.fillStyle = j > 0.52 ? '#1f171d' : '#9f0016'
    g.fill()
    g.fillStyle = '#f81d32'
    g.fillRect(-s, 0.18 * s, s * 1.9, max(0.55, s * 0.15))
    g.restore()
  }
}
function sparks(g, t, w, h, px, py, dust, bloom) {
  const mobile = w <= h
  const q = wrap((t + 0.35) / 5.6),
    heat = sin(PI * q) ** 6
  const u = mobile ? 0.51 : 0.69,
    v = mobile ? 0.54 : 0.69
  const x = (u + px * 0.025) * w,
    y = (v + py * 0.019) * h
  const unit = min(w, h)
  bloom(x, y, unit * 0.21, '#ff1a24', heat * 0.24)
  g.save()
  g.translate(x, y)
  g.rotate(-0.71)
  g.globalAlpha = heat * 0.66
  const grad = g.createLinearGradient(-unit * 0.56, 0, unit * 0.53, 0)
  grad.addColorStop(0, '#ba001700')
  grad.addColorStop(0.53, '#fff2dd')
  grad.addColorStop(1, '#e6001400')
  g.fillStyle = grad
  g.fillRect(-unit * 0.56, 0, unit * 1.1, 1.8)
  for (let i = 0; i < 68; i++) {
    const [a, b, z, f] = dust[i + 20]
    const step = clamp((q - 0.33 - a * 0.16) * 2.6)
    if (step <= 0 || step >= 1) continue
    const rise = (step * step * 0.225 - step * 0.48) * unit * z
    const d = unit * (1 - (1 - step) ** 3) * f * 0.51 * (b > 0.43 ? 1 : -1)
    g.globalAlpha = 0.87 * (1 - step)
    g.fillStyle = i % 4 ? '#ff5261' : '#fff9ed'
    g.fillRect(d, rise, (1 - step) * unit * 0.03 * a, 0.55 + z * 0.95)
  }
  g.restore()
}
export function loopArt(g, id, t, w, h, x, y, dust, bloom) {
  g.save()
  switch (id) {
    case 'prologue':
      bloom(
        w * (w < h ? 0.65 : 0.705),
        h * (w < h ? 0.29 : 0.43),
        min(w, h) * 0.087,
        '#fc0826',
        0.126 + 0.116 * cos(t * 1.9),
      )
      break
    case 'district':
      pages(g, t, w, h, x, y, dust)
      break
    case 'surgery':
      threads(g, t, w, h, x, y, dust)
      break
    case 'aogiri':
    case 'hunger':
      tendrils(g, t, w, h, x, y, id === 'hunger')
      break
    case 'departure':
      glass(g, t, w, h, x, y, dust)
      break
    case 'siege':
      embers(g, t, w, h, x, y, dust)
      break
    case 'reaper':
      sparks(g, t, w, h, x, y, dust, bloom)
      break
  }
  g.restore()
}
