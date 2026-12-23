import { smooth, glow, stroke, end } from './ink.js'

const { PI, sin, cos, max } = Math

// Time refers to the moment the lashes meet. Opening is slower than closing.
// Offsets for the far eye are measured in seconds, not in rendered frames.
export function blinkAt(t, at, hold = 0.055, speed = 1) {
  const p = (t - at) / speed
  return smooth(-0.115, 0, p) - smooth(hold, hold + 0.204, p)
}

// Canthi A,B stay fixed. The other three pairs of Bézier handles describe
// the upper margin, lower margin and line of contact in original scan pixels.
const left = [
  [319, 261, 376, 287],
  [334, 239, 367, 254],
  [323, 292, 353, 294],
  [332, 282, 354, 286],
]
const right = [
  [402, 293, 467, 289],
  [426, 259, 456, 271],
  [420, 311, 454, 316],
  [425, 303, 452, 305],
]
const far = [
  [1532, 146, 1572, 139],
  [1535, 118, 1562, 112],
  [1541, 152, 1566, 155],
  [1541, 149, 1566, 150],
]
const near = [
  [1594, 237, 1752, 276],
  [1631, 198, 1706, 211],
  [1583, 335, 1627, 319],
  [1609, 302, 1686, 307],
]

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
function margin([x, y, X, Y], [u, v, U, V], [k, h, K, H]) {
  return new Path2D('M' + [x, y] + 'C' + [u, v, U, V, X, Y] + 'C' + [K, H, k, h, x, y] + 'Z')
}
function lid(g, eye, close, paintEye, weight = 1) {
  const [anchors, top, bottom, seam] = eye
  const upper = mix(top, seam, close)
  const lower = mix(bottom, seam, close * close * (2 - close))
  const [x, y, X, Y] = anchors
  const [u, v, U, V] = upper
  const outer = margin(anchors, top, bottom)
  g.save()
  // Underpainting covers ink and screen tone all the way to the eye corners.
  // Both lids occlude the same unscaled drawing, including the catchlight.
  g.fillStyle = eye === near || eye === far ? '#171517' : '#050406'
  g.lineWidth = 2 * weight
  g.strokeStyle = g.fillStyle
  g.fill(outer)
  g.stroke(outer)
  if (close > 0.005) {
    g.save()
    g.clip(outer)
    for (let i = 0; i <= X - x; i += 2.7 * weight) {
      const d = i / (X - x)
      const y0 = y + (Y - y) * d - 33 * weight
      stroke(
        g,
        'M' + [x + i, y0] + 'l' + [-9 * weight, 67 * weight],
        'rgba(182,171,165,' + close * (0.04 + 0.09 * (1 - d)) + ')',
        0.69 * weight,
      )
    }
    end(g)
  }
  if (close < 0.999) {
    g.save()
    g.clip(margin(anchors, upper, lower))
    paintEye()
    end(g)
  }
  // A tapered ink stroke, with a much finer fold trailing the moving lash.
  const lash = 'M' + [x, y] + 'C' + [u, v, U, V, X, Y]
  g.fillStyle = '#080608'
  g.fill(new Path2D(lash + 'C' + [U, V - 5 * weight, u, v - 2.6 * weight, x, y] + 'Z'))
  stroke(g, lash, '#090709', 0.84 * weight)
  if (close > 0.06) {
    g.globalAlpha = close * 0.64
    const a = mix(top, upper, 0.74)
    stroke(g, 'M' + [x, y] + 'C' + a + ',' + [X, Y], '#756b6a', 0.62 * weight)
    stroke(g, 'M' + [x, y] + 'C' + lower + ',' + [X, Y], '#050405', weight)
  }
  end(g)
}

function dot(g, x, y, r, color) {
  g.fillStyle = color
  g.beginPath()
  g.arc(x, y, r, 0, PI * 2)
  g.fill()
}

export function surgeonEyes(g, img, t, look, breath) {
  const glance = smooth(1.02, 1.11, t) - smooth(2.16, 2.25, t)
  for (const [eye, cx, cy, delay] of [
    [left, 348, 274, 0],
    [right, 438, 291, 0.014],
  ]) {
    const v = t - delay
    const close = max(blinkAt(v, 3.37, 0.073), blinkAt(v, 5.72, 0.025, 0.82), 0.11 * (1 - look))
    lid(g, eye, close, () => {
      g.drawImage(img, cx - 39, cy - 30, 78, 60, cx - 39, cy - 30, 78, 60)
      const x = cx - 1.9 + look * 2.5 - 2.4 * glance,
        y = cy + 0.91 * breath + glance
      // Preserve the actual engraved iris and the hatching behind its edge.
      glow(g, x, y, 23, '#e90023', 0.25 + 0.37 * look)
      dot(g, x, y, 7.8, '#310612')
      g.strokeStyle = '#f72136'
      g.lineWidth = 1.65
      g.beginPath()
      g.arc(x, y, 7.8, 0, 2 * PI)
      g.stroke()
      dot(g, x, y, 4.7 - look, '#060406')
      dot(g, x + 2.5, y - 3, 1.65, '#ffddd4')
    })
  }
}

export function hungryEyes(g, img, t, px, py, draw, take, shudder) {
  const blink = (s) => max(blinkAt(s, 1.83, 0.052), blinkAt(s, 4.94, 0.088, 1.16))
  const close = blink(t),
    cx = 1691 + px * 5 - 5 * draw + 2.7 * shudder,
    cy = 275 + py * 4 + draw * 3
  const glare = (0.62 + 0.23 * sin(t * 3.45) + take * 0.18) * (1 - close)
  lid(
    g,
    far,
    blink(t + 0.013),
    () => {
      g.drawImage(img, 1528, 110, 52, 53, 1528, 110, 52, 53)
    },
    1.24,
  )
  g.fillStyle = '#1a1618'
  g.fill(new Path2D('M1595 239 Q1586 274 1603 307 L1641 301 Q1619 262 1595 239'))
  lid(
    g,
    near,
    close,
    () => {
      g.drawImage(img, 1570, 200, 210, 143, 1570, 200, 210, 143)
      glow(g, 1691, 275, 62, '#150f10', 1)
      dot(g, 1691, 275, 23, '#161113')
      glow(g, cx, cy, 70, '#f5001a', 0.43)
      for (let i = 0; i < 13; i++) {
        const a = 2.7 + i * 0.296,
          len = 27 + 19 * draw + 6 * sin(i * 3)
        g.beginPath()
        g.moveTo(cx + 17 * cos(a), cy + 17 * sin(a))
        for (let j = 2; j < 6; j++) {
          const r = len * j * 0.25,
            theta = a + 0.072 * sin(i * 87 + j * 21)
          g.lineTo(cx + r * cos(theta), cy + r * sin(theta))
        }
        g.strokeStyle = 'rgba(255,15,44,' + 0.7 * glare + ')'
        g.lineWidth = 0.91
        g.stroke()
      }
      dot(g, cx, cy, 14.5 + 2 * take, '#ef001a')
      dot(g, cx, cy, 5.7 - 2 * draw, '#360409')
      g.strokeStyle = '#ff6a47'
      g.lineWidth = 1.4
      g.beginPath()
      g.arc(cx, cy, 11.3, -2.6, 1.9)
      g.stroke()
      dot(g, cx - 4, cy - 4, 2.6, '#fff9e0')
    },
    1.94,
  )
  if (glare > 0.01) glow(g, cx, cy, 118, '#f0001b', 0.34 * glare * glare)
}

// In the cover the painted irises are already part of the illustration.
// A transparent strip above the colour pass preserves both reflections.
const cover = [
  [
    [304, 467, 423, 487],
    [339, 446, 387, 450],
    [332, 510, 374, 514],
    [338, 493, 376, 508],
  ],
  [
    [521, 502, 673, 470],
    [551, 454, 602, 450],
    [567, 514, 635, 546],
    [562, 508, 638, 520],
  ],
]
export function coverEyes(g, t) {
  g.clearRect(278, 412, 419, 138)
  const b = t % 8.1
  for (const [index, eye] of cover.entries()) {
    const time = b - 0.012 * index
    const close = max(blinkAt(time, 2.7, 0.066, 1.16), blinkAt(time, 6.79, 0.04, 0.93))
    if (close < 0.002) continue
    const [anchors, top, bottom, seam] = eye
    const [x, y, X, Y] = anchors
    const upper = mix(top, seam, close),
      lower = mix(bottom, seam, close * close)
    const tint = g.createLinearGradient(x, 463, x, 524)
    tint.addColorStop(0, '#0c080c')
    tint.addColorStop(0.6, '#34262b')
    tint.addColorStop(1, '#100d10')
    g.save()
    g.fillStyle = tint
    g.strokeStyle = '#0e0b0e'
    g.lineWidth = 2
    g.globalAlpha = smooth(0, 0.19, close)
    for (const path of [margin(anchors, top, upper), margin(anchors, bottom, lower)]) {
      g.fill(path)
      g.stroke(path)
    }
    const [a, h, c, d] = upper
    const line = 'M' + [x, y] + 'C' + [a, h, c, d, X, Y]
    g.fillStyle = '#080609'
    g.fill(new Path2D(line + 'C' + [c, d - 8, a, h - 5, x, y] + 'Z'))
    stroke(g, 'M' + [x, y] + 'C' + mix(top, upper, 0.83) + ',' + [X, Y], '#59444b', 1.41)
    stroke(g, line, '#060508', 1.42)
    end(g)
  }
}
