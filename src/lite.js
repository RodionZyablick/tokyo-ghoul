// Small projected sprites keep the scene moving in browsers with a software GPU.
const { cos, sin, PI } = Math
function sprite(width, height, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const c = canvas.getContext('2d')
  c.translate(width / 2, height / 2)
  paint(c)
  return canvas
}
function colors(gradient, palette) {
  palette.forEach((col, i) => gradient.addColorStop(i / (palette.length - 1), col))
  return gradient
}
function link() {
  return sprite(82, 135, (c) => {
    c.lineWidth = 19
    c.strokeStyle = colors(c.createLinearGradient(-34, -31, 35, 60), [
      '#11131a',
      '#a3a3a6',
      '#25222b',
      '#121017',
      '#dcdbda',
      '#0b0b0d',
      '#41101d',
    ])
    c.beginPath()
    c.roundRect(-28, -54, 56, 108, 28)
    c.stroke()
    c.strokeStyle = '#0c0b0ad9'
    c.lineWidth = 3.8
    c.beginPath()
    c.roundRect(-36, -62, 72, 124, 36)
    c.stroke()
    c.strokeStyle = '#ec3042'
    c.lineWidth = 2.5
    c.beginPath()
    c.moveTo(35, -33)
    c.lineTo(35, 20)
    c.stroke()
  })
}
export function lite(canvas) {
  const c = canvas.getContext('2d')
  const ring = link()
  canvas.classList.add('flat-space')
  let w
  function size() {
    const d = Math.min(devicePixelRatio, 1.35, 1590 / innerWidth)
    canvas.width = d * innerWidth
    canvas.height = d * innerHeight
    w = (100 * innerWidth) / innerHeight
    const s = canvas.height / 100
    c.setTransform(s, 0, 0, s, 0, 0)
  }
  function draw(t, id, px, py) {
    canvas.hidden = id !== 'count' && id !== 'reaper'
    if (id !== 'count' && id !== 'reaper') return
    const sm = w < 101
    c.clearRect(0, 0, w, 100)
    if (id === 'count') {
      for (let k = 0; k < 2; k++) {
        let x = k ? w * (sm ? 0.43 : 0.41) : -4,
          y = k ? (sm ? 0 : -8) : sm ? 78 : 74
        const s = (sm ? 0.65 : 1) * (k ? 1 : 0.86)
        for (let i = 0; i < 35; i++) {
          const a = k
            ? (sm ? 1.06 : 1.14) + 0.16 * cos(t * 0.72 + i * 0.17) + px * 0.05
            : 0.94 + 0.17 * sin(t * 0.55 + i * 0.17) + py * 0.04
          const depth = 0.56 + 0.42 * cos(i * PI + t * 0.6 + 0.24 * i)
          const cx = 4.15 * sin(a) * s,
            cy = 4.15 * cos(a) * s
          c.save()
          c.globalAlpha = Math.min(1, Math.max(0, Math.min((y + 3) / 17, (94 - y) / 13)))
          c.translate(x, y)
          c.rotate(-a)
          c.scale(0.33 + 0.67 * depth, 1)
          c.drawImage(ring, -2.1 * s, -3.4 * s, 4.2 * s, 6.8 * s)
          c.restore()
          x += cx
          y += cy
        }
      }
    } else if (id === 'reaper') {
      for (let i = 0; i < 34; i++) {
        const s = 0.35 + 1.5 * (0.5 + 0.5 * sin(i * 42)) ** 3
        const u = ((i * 7 + t * 0.93) % 33) / 33
        const x = (0.37 + u * 0.63) * w + sin(i) * 4 + px * s * 3
        const y = ((i * 13.91 + u * 85) % 106) - py * s * 2
        const theta = t * 0.67 + i * 8
        c.save()
        c.globalAlpha = Math.min(1, Math.max(0, Math.min((y - 3) / 16, (97 - y) / 15)))
        c.translate(x, y)
        c.rotate(theta)
        c.beginPath()
        c.moveTo(-1.7 * s, 0)
        c.lineTo(0, -0.57 * s * cos(theta))
        c.lineTo(2.2 * s, 0.36 * s)
        c.lineTo(0, 0.67 * s * cos(theta))
        c.closePath()
        c.fillStyle = sin(i + theta * 1.91) > 0.97 ? '#f5ebe5' : i % 4 ? '#210e15' : '#cc0b20'
        c.fill()
        c.beginPath()
        c.moveTo(0, 0)
        c.lineTo(s * 2.2, 0.36 * s)
        c.lineTo(0, 0.68 * s * cos(theta))
        c.fillStyle = '#0505089f'
        c.fill()
        c.restore()
      }
    }
  }
  size()
  return { size, draw }
}
