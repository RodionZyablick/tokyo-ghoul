// Each edit has two spatial timing maps. Pixels of the cover and the reveal
// travel independently. The plate changes only while the matte is opaque.
const { sin, cos, sqrt, abs, min, max, floor, PI } = Math
const sat = (n) => max(0, min(1, n))
const smooth = (x) => x * x * (3 - 2 * x)
const rand = (i) => {
  const n = sin(i * 43.15 + 174.22) * 3075.11
  return n - floor(n)
}
export const cuts = {
  lab: ['shutters', 1120, 'black'],
  bridge: ['parting', 1370, 'paper'],
  hide: ['water', 1460, 'paper'],
  clash: ['crossfire', 790, 'carmine'],
  fracture: ['fingers', 1040, 'black'],
  rush: ['dash', 851, 'paper'],
  district: ['pages', 1030, 'paper'],
  surgery: ['stitch', 940, 'black'],
  aogiri: ['roots', 1060, 'carmine'],
  departure: ['glass', 1120, 'black'],
  siege: ['scorch', 1290, 'paper'],
  prologue: ['pupil', 1050, 'black'],
  encounter: ['rain', 980, 'black'],
  hunger: ['blink', 820, 'black'],
  touka: ['wing', 1070, 'paper'],
  mask: ['split', 890, 'black'],
  count: ['tiles', 1090, 'black'],
  visitor: ['echo', 1170, 'paper'],
  route: ['tunnel', 1110, 'black'],
  silence: ['dawn', 1700, 'paper'],
  ghoul: ['bloom', 1080, 'carmine'],
  centipede: ['spine', 1040, 'black'],
  reaper: ['blade', 910, 'black'],
  flowers: ['snow', 1450, 'paper'],
}
let paper
function buildPaper(w, h) {
  if (paper?.w === w && paper.h === h) return paper
  let seed = 7193
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5
  const noise = new Float32Array(w * h)
  const fibers = new Float32Array(w * h)
  const speckle = new Uint8Array(w * h)
  for (let i = 0; i < w * h; i++) speckle[i] = (next() + 0.5) * 255
  // A few scales of interpolated ink diffusion, plus grain in the paper.
  for (let cell = 128, amp = 0.77; cell >= 2; cell /= 2, amp *= 0.72) {
    const nx = Math.ceil(w / cell) + 2
    const grid = Float32Array.from({ length: nx * (Math.ceil(h / cell) + 2) }, next)
    for (let y = 0, i = 0; y < h; y++) {
      const iy = floor(y / cell),
        fy = smooth(y / cell - iy)
      for (let x = 0; x < w; x++, i++) {
        const ix = floor(x / cell),
          fx = smooth(x / cell - ix)
        const k = iy * nx + ix
        const a = grid[k] * (1 - fx) + grid[k + 1] * fx
        const b = grid[k + nx] * (1 - fx) + grid[k + nx + 1] * fx
        noise[i] += (a * (1 - fy) + b * fy) * amp
      }
    }
  }
  for (let y = 0, i = 0; y < h; y++) {
    let wet = 0
    for (let x = 0; x < w; x++, i++) {
      wet = wet * 0.96 + next() * 0.08
      fibers[i] = wet
    }
  }
  const mask = document.createElement('canvas')
  mask.width = w
  mask.height = h
  const g = mask.getContext('2d')
  const pixels = g.createImageData(w, h)
  return (paper = {
    w,
    h,
    mask,
    noise,
    fibers,
    speckle,
    g,
    pixels,
    enter: new Uint8Array(w * h),
    exit: new Uint8Array(w * h),
  })
}
function dimensions() {
  const s = min(1, 730 / max(innerWidth, innerHeight))
  return [Math.round(innerWidth * s), Math.round(innerHeight * s)]
}
export function prepareCuts() {
  buildPaper(...dimensions())
}
function mapTimes(m, kind, dir) {
  const { w, h, noise, fibers, speckle, enter, exit } = m
  const tall = w < h
  const pitch = min(w, h) / 5.3
  for (let j = 0, i = 0; j < h; j++) {
    const y = j / h,
      v = y - 0.5
    const bend = sin(y * 7.4 + 0.47) * 0.15
    const streak = rand(j) - 0.5
    for (let k = 0; k < w; k++, i++) {
      const x = dir > 0 ? k / w : 1 - k / w,
        u = x - 0.5
      const dust = speckle[i] / 255 - 0.5
      const n = noise[i] + 0.13 * dust
      const d = sqrt((u * u * w * w + v * v * h * h) / (w * w + h * h)) * 2
      let a, b
      switch (kind) {
        case 'shutters': {
          const slat = y * 9 - 0.8 * u
          const edge = slat - floor(slat)
          a = 0.04 + edge * 0.42 + 0.46 * y + 0.048 * n
          b = 0.1 + (1 - edge) * 0.44 + 0.37 * x + 0.036 * streak
          break
        }
        case 'parting': {
          const spine = abs(u + 0.12 * v + 0.024 * n)
          a = 0.88 - 1.38 * spine + 0.08 * sin(8 * y)
          b = 0.055 + 1.5 * spine + 0.05 * n + 0.06 * rand(floor(x * 83))
          break
        }
        case 'water': {
          const wave = 0.032 * sin(19 * x + 7 * y) + 0.014 * sin(97 * x) + 0.014 * streak
          const r = sqrt((u - 0.19) ** 2 + (v - 0.08) ** 2 * 2)
          a = 0.89 - 0.76 * y + wave + 0.11 * n
          b = 0.11 + 0.72 * r + 0.063 * sin(51 * r) + wave
          break
        }
        case 'crossfire': {
          const blade = min(abs(x + y - 1.13), abs(x - 0.81 * y - 0.15))
          a = 0.05 + blade * 1.28 + 0.13 * (1 - x) + 0.08 * n
          b = 0.09 + 0.78 * (1 - x) + 0.24 * v + 0.1 * streak + 0.065 * n
          break
        }
        case 'fingers': {
          const sweep = x + 0.25 * v - 0.095 * sin(y * 3.51)
          const p = sweep * 8
          const stripe = abs(p - floor(p) - 0.5)
          a = 0.13 + 0.61 * stripe + 0.39 * abs(u) + 0.19 * y + 0.065 * n
          b = 0.16 + 0.55 * (1 - y) + stripe * 0.42 + 0.08 * n
          break
        }
        case 'dash': {
          const slash = floor((y + 0.24 * x) * 8)
          const comb = 0.28 * rand(slash) + 0.14 * streak
          a = 0.14 + 0.61 * (1 - x) + comb + 0.047 * n
          b = 0.15 + 0.65 * (1 - x) - 0.15 * v + comb * 0.67 + 0.14 * fibers[i]
          break
        }
        case 'echo': {
          const ripple = sin(d * 36 + n * 0.5)
          a = 0.79 - 0.65 * d + 0.057 * ripple + n * 0.08
          b = 0.14 + 0.65 * d + 0.04 * ripple + 0.07 * n
          break
        }
        case 'tunnel': {
          const strip = max(abs(u) * 1.4, abs(v) * 1.88)
          a = 0.91 - strip * 0.74 + 0.09 * rand(floor(strip * 8))
          b = 0.13 + 0.69 * strip + 0.12 * rand(floor(x * 23))
          break
        }
        case 'dawn': {
          const gust = 0.048 * sin(u * 13 + v * 2) + 0.022 * sin(45 * u - 6 * y) + 0.23 * n
          a = 0.88 - y * 0.71 + gust
          b = 0.15 + y * 0.71 + gust * 0.67
          break
        }
        case 'pages': {
          const leaf = x + 0.37 * v * v - 0.19 * v
          const fold = leaf * 4 - floor(leaf * 4)
          a = 0.9 - 0.63 * leaf - 0.12 * fold + 0.045 * n
          b = 0.82 - 0.6 * leaf + 0.13 * fold - 0.075 * v
          break
        }
        case 'stitch': {
          const strand = floor(x * 31)
          const dy = rand(strand) * 0.25
          a = 0.07 + 0.59 * (strand % 2 ? y : 1 - y) + dy + 0.09 * x
          b = abs(x - 0.52) * 1.37 + 0.08 + dy * 0.64 + 0.035 * n
          break
        }
        case 'roots': {
          const theta = Math.atan2(v, u - 0.2)
          const vein = 0.22 * sin(theta * 6 + d * 9) + 0.087 * cos(theta * 11 - d * 16)
          a = 0.07 + (d + vein) * 0.71 + 0.24 * n
          b = 0.92 - (d + vein) * 0.77 - 0.19 * n
          break
        }
        case 'glass': {
          const theta = Math.atan2(v + 0.16, u - 0.19)
          const ray = floor((theta + PI) * 4)
          const shard = rand(ray) * 0.33
          a = 0.05 + d * 0.61 + shard
          b = 0.67 - d * 0.53 + shard - 0.043 * v
          break
        }
        case 'scorch': {
          const fire = 0.36 * n + 0.11 * sin(x * 31 + y * 5) + 0.055 * sin(x * 59 - y * 9)
          a = 0.83 - y * 0.66 + fire
          b = 0.1 + y * 0.81 + fire - 0.19 * u
          break
        }
        case 'rain': {
          const brush = fibers[i] + 0.075 * streak
          a = 0.14 + 0.75 * y + 0.16 * u + n * 0.32 + brush
          b = 0.18 + 0.64 * (1 - x) + 0.16 * v + n * 0.18 + brush
          break
        }
        case 'blink': {
          const slit = abs(v + u * 0.08) * (1.64 + u * u)
          a = 0.93 - slit + u * u * 0.26 + n * 0.026
          b = 0.12 + slit * 0.86 + u * u * 0.45 + n * 0.05
          break
        }
        case 'wing': {
          const slope = x - 0.37 * v + 0.1 * sin(v * 4)
          const fiber = fibers[i] * 0.75 + 0.085 * streak
          a = 0.85 - slope * 0.7 + fiber + 0.07 * n
          b = 0.13 + 0.74 * y + 0.14 * u + 0.21 * n + fiber
          break
        }
        case 'split': {
          const p = x + v * 0.18
          const col = floor(6 * p)
          const delay = abs(col - 2.5) * 0.092
          a = 0.04 + 0.57 * (col % 2 ? y : 1 - y) + delay + 0.016 * n
          b = 0.09 + 0.56 * (col % 2 ? 1 - y : y) + delay + 0.08 * n
          break
        }
        case 'tiles': {
          const X = (x * w + y * 42) / pitch,
            Y = (y * h) / pitch
          const col = floor(X),
            row = floor(Y)
          const odd = (col + row) % 2
          const box = max(abs(X - col - 0.5), abs(Y - row - 0.5))
          a = 0.05 + 0.24 * x + 0.23 * y + 0.21 * odd + 0.4 * box + 0.025 * n
          b = 0.1 + 0.61 * (1 - y) + 0.15 * x + 0.08 * (1 - odd) + 0.2 * n
          break
        }
        case 'bloom': {
          const stain = sqrt((u - 0.15) ** 2 + (v + 0.09) ** 2)
          a = 0.09 + 0.91 * stain + 0.57 * n
          b = 0.04 + 0.97 * d + 0.32 * noise[(i + 2523) % noise.length] + 0.12 * dust
          break
        }
        case 'spine': {
          const curve = abs(u - bend)
          a = 0.07 + 0.41 * curve + 0.6 * y + 0.26 * n
          b = 0.12 + 0.91 * abs(u + 0.09 * cos(y * 5)) + 0.38 * y + 0.12 * n + fibers[i]
          break
        }
        case 'blade': {
          const split = v + (tall ? 0.38 : 0.86) * u
          a = 0.087 + abs(split) * 0.93 + 0.018 * dust
          b = 0.045 + abs(split) * 0.87 + 0.09 * (split < 0 ? 1 - x : x) + 0.079 * n
          break
        }
        case 'snow': {
          const field = sqrt((u - 0.22) ** 2 + (v - 0.17) ** 2)
          a = 0.06 + 0.72 * field + 0.36 * n
          b = 0.23 + 0.52 * y + 0.26 * (1 - x) + 0.34 * n
          break
        }
        default:
          a = 0.93 - 0.86 * d + n * 0.19
          b = 0.06 + 0.88 * d + n * 0.2
      }
      enter[i] = 8 + sat(a) * 238
      exit[i] = 8 + sat(b) * 238
    }
  }
}
function matte(m, first, t, theme, kind) {
  const { pixels, speckle, g, enter, exit } = m
  const p = pixels.data,
    map = first ? enter : exit
  const edge =
    kind === 'snow' ? 43 : kind === 'blade' ? 4 : kind === 'blink' ? 6 : kind === 'bloom' ? 16 : 10
  const paper = theme === 'paper',
    red = theme === 'carmine'
  const tint =
    kind === 'snow'
      ? [242, 235, 230]
      : kind === 'scorch'
        ? [101, 4, 14]
        : kind === 'bloom' || kind === 'roots'
          ? [16, 5, 8]
          : [196, 6, 31]
  const base = paper ? [240, 238, 234] : red ? [183, 3, 26] : [5, 4, 7]
  const fade = first ? t : 1 - t
  const threshold = first ? (255 + edge * 3) * fade - edge * 1.5 : (255 + edge * 3) * t - edge * 1.5
  const lut = new Uint8ClampedArray(1024)
  for (let i = 0; i < 256; i++) {
    const n = (first ? threshold - i : i - threshold) / edge
    const k = sat(n + 0.48)
    const color = sat(1.34 - n * 0.82) * sat(5 * fade) * sat(5 * (1 - fade))
    for (let j = 0; j < 3; j++) lut[i * 4 + j] = base[j] + (tint[j] - base[j]) * color
    lut[i * 4 + 3] = 255 * smooth(k)
  }
  for (let i = 0, j = 0; i < map.length; i++, j += 4) {
    const idx = map[i] * 4,
      grain = (speckle[i] - 128) * 0.084
    p[j] = lut[idx] + grain
    p[j + 1] = lut[idx + 1] + grain
    p[j + 2] = lut[idx + 2] + grain
    p[j + 3] = lut[idx + 3]
  }
  g.putImageData(pixels, 0, 0)
}
function sword(ctx, w, h, t, dir, blink) {
  const d = Math.hypot(w, h),
    angle = blink ? 0.08 : w < h ? 0.38 : 0.86
  ctx.save()
  ctx.translate(w * 0.5, h * 0.5)
  ctx.scale(dir, 1)
  ctx.rotate(-Math.atan2(angle * h, w))
  const strike = smooth(sat((t - 0.03) / 0.26)),
    trail = smooth(sat((t - 0.32) / 0.36))
  const x0 = d * (trail - 0.5),
    x1 = d * (strike - 0.5)
  const shine = sin(PI * sat(t / 0.71))
  const height = 2 + shine ** 8 * h * 0.105
  const flare = ctx.createLinearGradient(0, -height, 0, height)
  for (const [stop, alpha] of [
    [0, 0],
    [0.42, 0.13],
    [0.5, 0.97],
    [0.58, 0.13],
    [1, 0],
  ])
    flare.addColorStop(stop, 'rgba(255,0,24,' + alpha + ')')
  ctx.fillStyle = flare
  ctx.fillRect(x0, -height, x1 - x0, height * 2)
  ctx.fillStyle = blink ? '#ff2645' : '#fff8ea'
  ctx.fillRect(x0, -0.85, x1 - x0, 1.7)
  if (!blink)
    for (let i = 0; i < 145; i++) {
      const f = sat((t - rand(i) * 0.22) / 0.73)
      const x = d * ((rand(i + 16) - 0.5) * 1.2 + f * 0.28)
      const y = (rand(i + 61) - 0.5) * h * f * f * 0.93
      ctx.globalAlpha = sin(f * PI)
      ctx.fillStyle = i % 3 ? '#dd0320' : '#fff4e8'
      ctx.fillRect(x, y, d * (0.01 + rand(i + 124) * 0.14) * (1 - f), 0.5 + (i % 3) * 0.45)
    }
  ctx.restore()
}
function inscription(ctx, w, h, t, kanji, kind) {
  const last = kind === 'snow',
    dark = ['tiles', 'spine', 'rain'].includes(kind)
  const f = sat((t - 0.17) / 0.56)
  if (!f || f === 1) return
  const height = Math.min(h, w)
  const size = (last ? 0.236 : 0.41) * height
  ctx.save()
  ctx.globalCompositeOperation = 'source-atop'
  ctx.globalAlpha = sin(f * PI) ** 1.8
  ctx.translate(w * (0.5 + (f - 0.5) * (last ? 0 : 0.083)), h * 0.51)
  ctx.rotate(last ? 0 : -0.095)
  ctx.scale(1.19 - 0.28 * f, 1.19 - 0.28 * f)
  ctx.fillStyle = last ? '#ba1425' : dark ? '#d80a20' : '#11060a'
  ctx.font = size + 'px Brush,serif'
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  ctx.fillText(kanji, 0, 0)
  ctx.restore()
}
export function transition(canvas, { dir, scene, kanji, swap, finish }) {
  const [kind, duration, theme] = cuts[scene]
  const w = innerWidth,
    h = innerHeight
  const ratio = min(1.25, devicePixelRatio, 1680 / w)
  const ctx = canvas.getContext('2d')
  canvas.width = Math.round(w * ratio)
  canvas.height = Math.round(h * ratio)
  ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
  const m = buildPaper(...dimensions())
  mapTimes(m, kind, dir)
  const start = performance.now()
  let swapped = false
  function tick(now) {
    const t = sat((now - start) / duration)
    if (t >= 0.392 && !swapped) {
      swapped = true
      swap()
    }
    ctx.clearRect(0, 0, w, h)
    if (t === 1) {
      finish()
      return
    }
    // Fast attack, brief hold, longer release. The end of the outgoing
    // action and beginning of the incoming action meet in the hold.
    const attack = sat(t / 0.384),
      release = sat((t - 0.414) / 0.586)
    matte(m, !swapped, swapped ? 1 - (1 - release) ** 1.62 : attack ** 1.35, theme, kind)
    ctx.drawImage(m.mask, 0, 0, w, h)
    if (kind === 'blade' || kind === 'blink') sword(ctx, w, h, t, dir, kind === 'blink')
    if (['snow', 'bloom', 'tiles', 'spine'].includes(kind)) inscription(ctx, w, h, t, kanji, kind)
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
