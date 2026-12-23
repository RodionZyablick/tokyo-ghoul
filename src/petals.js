// Silk petals, folded buds and small sepals. All strokes are rasterised once,
// then drawn in depth order. Nothing is stamped onto the original flower field.
const { sin, cos, PI, abs } = Math
const clamp = (n) => Math.min(1, Math.max(0, n))
const wrap = (n) => n - Math.floor(n)
const sprites = new Map()
export function flower(kind, red, blur) {
  const key = kind + ':' + red + ':' + blur
  if (sprites.has(key)) return sprites.get(key)
  let c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')
  g.translate(128, 128)
  const ink = red ? '#410211' : '#2c262b'
  const middle = red ? '#ba0625' : '#b8aeb0'
  const rim = red ? '#ff5360' : '#fff8f2'
  const fade = red ? '#77051f' : '#776b70'
  const fill = (p, color) => {
    g.fillStyle = color
    g.fill(new Path2D(p))
  }
  const stroke = (p, color, w) => {
    g.lineWidth = w
    g.strokeStyle = color
    g.stroke(new Path2D(p))
  }
  const satin = (x, y, X, Y, colors) => {
    const m = g.createLinearGradient(x, y, X, Y)
    colors.forEach((col, i) => m.addColorStop(i / (colors.length - 1), col))
    return m
  }
  const silk = (x, y, X, Y) =>
    satin(x, y, X, Y, [ink, fade, middle, red ? '#f20b27' : '#f3efed', rim, middle, fade])
  if (kind === 0) {
    // The seam rolls over the edge and catches light on the reverse side.
    fill(
      'M-76 39 C-48 20 -61 -11 -22 -31 Q-1 -43 15 -37 Q19 -32 23 -39 C64 -41 58 -6 86 -14 C67 19 26 37 -6 30 Q-55 16 -76 39',
      silk(-66, 38, 68, -46),
    )
    fill(
      'M-74 38 C-25 1 -4 34 57 -8 Q77 -19 86 -14 Q71 -11 46 12 C3 50 -31 16 -74 38',
      satin(-10, 8, 4, 37, [middle, ink, fade]),
    )
    stroke('M-51 23 Q-30 16 4 13 Q44 9 66 -12', rim + '9f', 2.1)
    for (let i = 0; i < 8; i++)
      stroke(
        'M-62 31 Q-42 ' + (18 - i * 3) + ' ' + (i * 13 - 32) + ' ' + (-25 - sin(i * 0.53) * 9),
        i % 2 ? ink + '31' : rim + '65',
        0.95,
      )
  } else if (kind === 1) {
    fill(
      'M-84 9 Q-56 24 -23 -13 C1 -37 41 -45 78 -11 Q60 -11 55 9 Q48 40 8 25 C-34 10 -65 43 -84 9',
      silk(-60, 36, 47, -39),
    )
    fill(
      'M-82 10 C-27 44 -19 -28 73 -12 C54 -5 39 12 0 11 Q-69 42 -82 10',
      satin(-27, -19, -20, 28, [rim, middle, fade, ink]),
    )
    stroke('M-66 20 C-24 30 -7 -23 68 -12', rim + 'a9', 2)
    stroke('M-62 21 Q-34 31 -4 4 Q19 -13 56 -12', ink + '75', 1.4)
  } else {
    // Tapered stem and three overlapping sepals. The bud points downward.
    fill('M-23 -111 C-8 -98 3 -74 1 -27 L-6 -27 Q1 -78 -23 -111', '#251d21')
    fill('M-2 -40 C-42 -19 -37 36 8 86 Q7 78 18 65 C52 11 27 -23 -2 -40', silk(-35, 17, 34, 5))
    fill('M-6 -33 C1 2 39 9 8 86 C52 20 38 -22 -6 -33', satin(1, 35, 32, 25, [ink, fade, middle, ink]))
    fill(
      'M-17 -26 C-21 9 17 37 8 83 Q1 56 -11 47 Q-43 19 -17 -26',
      satin(-27, 21, 14, 17, [ink, middle, rim, middle, fade]),
    )
    stroke('M-15 -26 Q-13 4 -2 18 T9 78', rim + 'cc', 1.6)
    stroke('M-6 -28 C3 7 31 6 10 78', rim + 'af', 1.5)
    for (let i = 0; i < 7; i++)
      stroke('M-3 -25 Q' + (i * 5 - 14) + ' 9 ' + (i * 3.5 - 4) + ' 56', ink + '3c', 0.85)
    fill(
      'M-6 -46 Q-23 -34 -32 2 Q-18 -22 -8 -20 Q-4 -11 1 2 Q1 -18 6 -21 Q18 -21 32 -4 Q24 -28 2 -46 Z',
      satin(-14, -19, 10, -34, ['#151013', '#554447', '#251016', '#130d0c']),
    )
    stroke('M-2 -40 Q-19 -28 -25 -16', '#aea097', 1.4)
  }
  if (blur) {
    const b = document.createElement('canvas')
    b.width = b.height = 256
    const f = b.getContext('2d')
    f.filter = 'blur(' + blur + 'px)'
    f.drawImage(c, 0, 0)
    c = b
  }
  sprites.set(key, c)
  return c
}
let seed = 587
function rand() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
const rain = Array.from({ length: 68 }, (_, i) => {
  const z = i % 11 === 0 ? 0.91 + rand() * 0.09 : rand() * 0.76
  const kind = i % 5 === 2 || i === 0 ? 2 : i % 2
  return {
    i,
    kind,
    red: i % 3 !== 1,
    base: wrap(0.12 + i * 0.618),
    y: rand(),
    phase: rand() * PI * 2,
    z,
    speed: (0.048 + 0.051 * z + 0.028 * rand()) * (kind === 2 ? 1.28 : 1),
    size: 0.64 + rand() * 0.57,
  }
}).sort((a, b) => a.z - b.z)
export function petals(g, t, w, h, mx, my) {
  const small = w < h,
    unit = Math.min(1.8, Math.max(0.65, Math.min(w * 1.58, h) / 840))
  const wind = cos(t * 0.47) * 0.026 + mx * 0.045
  for (const { i, kind, red, base, y, phase, z, speed, size } of rain) {
    if (small && i > 38) continue
    const a = t * (0.8 + speed * 2) + phase,
      bud = kind === 2
    const depth = z * z
    const distance = wrap(y + t * speed + 0.011 * sin(a) + my * 0.02 * depth)
    const v = distance * 1.28 - 0.14
    const u = wrap(base - 0.13 * distance + sin(a * 0.88) * 0.034 + wind * depth + 0.06) * 1.16 - 0.08
    const angle = bud
      ? sin(a * 1.04) * 0.86 + 0.37 * cos(phase + 0.87 * t) + 0.17
      : a * 0.91 + cos(a * 1.12) * 0.7
    const roll = sin(a * 1.77 + phase)
    const k = unit * size * (bud ? 1.22 : 1) * (21 + 68 * depth + 45 * depth ** 5)
    const blur = z > 0.94 ? 13 : z > 0.85 ? 7 : z < 0.25 ? 5 : 0
    const text = small
      ? clamp((0.85 - u) * 14) * clamp((0.437 - v) * 23)
      : clamp((0.43 - u) * 12) * clamp((0.67 - v) * 20) * clamp((v - 0.08) * 20)
    const faces = small
      ? 0
      : clamp((v - 0.095) * 14) *
        clamp((0.36 - v) * 15) *
        Math.max(0, 1 - Math.min(abs(u - 0.74), abs(u - 0.89)) / 0.06)
    const field = clamp(((small ? 0.78 : 0.68) + 0.21 * depth - v) * 8)
    g.save()
    g.globalAlpha = (0.52 + 0.48 * clamp(z * 2)) * (1 - text * 0.91) * (1 - faces * 0.85) * field
    g.translate(u * w, v * h)
    g.rotate(angle)
    g.scale(bud ? 0.84 + 0.16 * roll : 1, bud ? 1 : 0.21 + 0.83 * abs(roll))
    g.drawImage(flower(kind, red, blur), -k * 0.5, -k * 0.5, k, k)
    g.restore()
  }
}
