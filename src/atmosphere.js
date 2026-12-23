// Foreground light and weather. The four scans remain untouched behind this layer.
const { sin, cos, PI, min, max, exp } = Math
const unit = (a) => a - Math.floor(a)
const pulse = (t, centre, width) => exp(-(((t - centre) / width) ** 2))

function fluorescent(g, t, w, h, x, y, dust, bloom) {
  const tall = w < h
  const span = tall ? w : w * 0.64,
    height = tall ? 0.64 * h : h
  const start = w - span,
    phase = t % 6.8
  const hum = 0.05 * sin(t * 21) + 0.12 * pulse(phase, 3.4, 0.051) + 0.14 * pulse(phase, 3.57, 0.08)
  g.save()
  g.translate(start, 0)

  for (let i = 0; i < 4; i++) {
    const cx = span * (0.13 + 0.247 * i + 0.03 * x + 0.03 * sin(t * 0.48 + i))
    g.save()
    g.translate(cx, height * 0.15 + y * 12)
    g.transform(1, -0.12, -0.22, 1, 0, 0)
    const s = span * (0.085 + i * 0.01)
    g.scale(1, height / s)
    const shaft = g.createRadialGradient(0, 0.05 * s, 0, 0, 0.05 * s, 0.83 * s)
    shaft.addColorStop(0, '#f8f6ef')
    shaft.addColorStop(0.3, '#fff8f477')
    shaft.addColorStop(1, '#edeaff00')
    g.fillStyle = shaft
    g.globalAlpha = 0.13 + 0.036 * sin(t + i) + hum
    g.fillRect(-s, -s, s * 2, s * 2)
    g.restore()
  }
  const line = height * (0.4 + 0.3 * sin(0.97 * t)) + y * 14
  const fade = g.createLinearGradient(0, line - 76, 0, line + 6)
  fade.addColorStop(0, '#a4020a00')
  fade.addColorStop(0.9, '#a4020a24')
  fade.addColorStop(1, '#fc0f2f00')
  g.globalAlpha = 0.85
  g.transform(1, -0.097, 0, 1, 0, 0)
  g.fillStyle = fade
  g.fillRect(0, line - 76, span, 82)
  const band = g.createLinearGradient(0, line, span, line)
  band.addColorStop(0, '#ed062800')
  band.addColorStop(0.38, '#f40821')
  band.addColorStop(0.88, '#ad0215bb')
  band.addColorStop(1, '#ed062800')
  g.fillStyle = band
  g.fillRect(0, line, span, 1.15)
  bloom(span * (0.5 + 0.32 * sin(1.28 * t)), line, span * 0.13, '#ed0024', 0.31 + hum)
  for (const [a, b, z, f] of dust) {
    const py = unit(b + t * (z * 0.12 + 0.024)) * height
    const energy = pulse(py, line, 38)
    g.fillStyle = energy > 0.3 ? '#ff132e' : '#fcf2ef'
    g.globalAlpha = energy * 0.89 + 0.3 * z
    g.fillRect(span * a + 9 * sin(t + f * 7), py, 1 + z, 1 + energy * 10)
  }
  g.restore()
}

function crossing(g, t, w, h, x, y, dust) {
  // Long-lens streetlights pass behind the drops on the glass.
  const tall = w < h,
    scale = min(w, h)
  for (let i = 0; i < 24; i++) {
    const [a, b, z, f] = dust[i]
    const q = unit(a + t * (0.024 + 0.035 * f))
    const X = w * (tall ? q : 0.35 + q * 0.65) + x * 24 * z
    const Y = (tall ? 0.46 : 0.8) * h + scale * (b - 0.5) * 0.26 + 6 * sin(2 * t + f * 5) + 18 * y * z
    const size = scale * (0.005 + 0.043 * z ** 3)
    const color = i % 3 === 0 ? '#f1062a' : '#ffdabc'
    const lens = g.createRadialGradient(X, Y, 0, X, Y, size * 1.65)
    lens.addColorStop(0, color + 'a0')
    lens.addColorStop(0.42, color + '98')
    lens.addColorStop(0.52, color + 'd8')
    lens.addColorStop(0.67, color + '22')
    lens.addColorStop(1, color + '00')
    g.globalAlpha = 0.64 * sin(q * PI) ** 0.6
    g.fillStyle = lens
    g.fillRect(X - 2 * size, Y - 2 * size, size * 4, size * 4)
  }
  // The parapet is closer to the viewer than the passing traffic.
  g.save()
  g.translate(w * 0.5 + x * 25, (tall ? 0.558 : 0.9) * h + 12 * y)
  g.rotate(-0.105)
  g.fillStyle = '#08070ad9'
  g.globalAlpha = 0.84
  g.fillRect(-w, 0, w * 2, scale * 0.029)
  g.fillRect(-w, scale * 0.043, w * 2, scale * 0.005)
  for (let i = -9; i < 10; i++) g.fillRect(i * scale * 0.177, scale * 0.029, scale * 0.017, h)
  g.restore()
}

function reflection(g, t, w, h, x, y, dust) {
  const tall = w < h,
    level = h * (tall ? 0.546 : 0.826)
  const centre = w * (tall ? 0.55 : 0.72) + x * w * 0.046
  const depth = min(0.21 * h, h - level)
  const beam = g.createLinearGradient(0, level, 0, level + depth)
  beam.addColorStop(0, '#17131900')
  beam.addColorStop(0.31, '#141114df')
  beam.addColorStop(1, '#08070afd')
  g.fillStyle = beam
  g.fillRect(0, level, w, h - level)
  // Small horizontal strips compress with distance towards the waterline.
  for (const [a, b, z, f] of dust) {
    const u = unit(b + t * (0.045 + 0.034 * z))
    const v = u * u
    const X = centre + ((a - 0.5) * (0.75 + v) + 0.028 * sin(54 * u + t * 1.75)) * w
    const Y = level + depth * (0.075 + 0.92 * v)
    const s = (0.004 + 0.079 * v) * z * w
    g.fillStyle = f > 0.86 ? '#fd122d' : '#fff3de'
    g.globalAlpha = sin(u * PI) ** 0.83 * (0.34 + 0.26 * sin(t * 3 + f * 17)) * pulse(a, 0.5, 0.29)
    g.fillRect(X - s * 0.5, Y, s, 0.35 + 1.5 * v)
  }
  for (let i = 0; i < 6; i++) {
    const [a, b] = dust[i * 15]
    const q = unit(i * 0.174 + t * 0.43),
      r = w * (0.006 + 0.085 * q ** 0.62)
    const X = w * (0.22 + 0.74 * a) + x * 14
    const Y = level + depth * (0.38 + 0.55 * b) + y * 4
    g.lineWidth = 0.7
    g.strokeStyle = '#fffbef'
    for (let j = 0; j < 3; j++) {
      g.globalAlpha = (1 - q) ** 1.7 * (0.56 - j * 0.12)
      g.beginPath()
      g.ellipse(X, Y, r * (1 + j * 0.24), r * (0.125 + j * 0.033), 0, 0, 2 * PI)
      g.stroke()
    }
  }
}
function collision(g, t, w, h, x, y, dust, bloom, leaf) {
  const scale = min(w, h)
  const frame = document.querySelector('#clash .poster').getBoundingClientRect()
  const X = frame.left + 0.462 * frame.width,
    Y = frame.top + 0.512 * frame.height
  const phase = t % 4.6,
    hit = pulse(phase, 1.72, 0.14)
  const attack = sin(PI * max(0, min(1, (phase - 1.18) / 1.25)))
  g.save()
  g.translate(X, Y)
  g.rotate(-0.48)
  if (attack > 0) {
    for (let i = 0; i < 91; i++) {
      const [a, b, z, f] = dust[i],
        dir = f > 0.48 ? 1 : -1
      const s = (1.93 - phase) * 2.6
      const u = unit(a + s * z)
      const distance = (0.09 + u * 0.75) * dir
      g.fillStyle = i % 5 === 0 ? '#fff9ec' : i % 3 === 0 ? '#171014' : '#c60618'
      g.globalAlpha = attack ** 2 * (1 - u) * 0.87
      g.fillRect(distance * w, (b - 0.5) * scale * 0.83, w * z * 0.23 * dir, 0.45 + z * 1.6)
    }
    g.globalAlpha = hit
    g.fillStyle = '#c7081b'
    g.fillRect(-w * 0.31, 0, w * 0.68, 2)
    bloom(0, 0, scale * 0.17, '#f51020', hit * 0.84)
    g.fillStyle = '#ffffff'
    g.globalAlpha = hit
    g.fillRect(-w * 0.13, -1, w * 0.24, 1.45)
  }
  g.restore()
  for (let i = 0; i < 40; i++) {
    const [a, b, z, f] = dust[i],
      angle = t * (0.68 + a) + b * 10
    const q = unit(
      a -
        t * (0.027 + 0.052 * z) -
        0.21 * (Math.floor(t / 4.6) + 0.5 + 0.5 * Math.tanh((phase - 1.75) * 6)),
    )
    const px = w * (q * 1.26 - 0.12) + x * 26 * z
    const py = Y + h * (0.23 + 0.75 * (b - 0.5)) - (px - X) * 0.48 + 18 * sin(angle) + y * 15 * z
    if (px < 0.38 * w && py < h * 0.76) continue
    leaf(
      px,
      py,
      scale * (0.016 + 0.087 * z ** 5),
      -0.4 + sin(angle) * 0.45,
      cos(angle),
      z > 0.93 ? 6 : 0,
      f > 0.42,
      0.45 + 0.55 * z,
    )
  }
}
export function atmosphere(g, id, t, w, h, x, y, dust, bloom, leaf) {
  const paint = { lab: fluorescent, bridge: crossing, hide: reflection, clash: collision }[id]
  if (!paint) return
  g.save()
  paint(g, t, w, h, x, y, dust, bloom, leaf)
  g.restore()
}
