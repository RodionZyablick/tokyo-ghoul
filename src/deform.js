import { documentCanvas } from './ink.js'

// Inverse skinning in the drawing's own coordinates. Every adjacent cell
// shares the same vertices and texture. There are no transparent edges to
// overlap or fill, even when the neck, fringe and collar move differently.
const maps = new WeakMap()
const { floor, min, max, ceil } = Math
const step = 8
function buffer(img, l, t, w, h) {
  const source = documentCanvas(w, h).getContext('2d', { willReadFrequently: true })
  source.translate(-l, -t)
  source.drawImage(img, 0, 0)
  const canvas = documentCanvas(w, h),
    dest = canvas.getContext('2d')
  const stride = ceil(w / step) + 1,
    rows = ceil(h / step) + 1
  const map = {
    source,
    canvas,
    dest,
    output: dest.createImageData(w, h),
    stride,
    rows,
    dx: new Float32Array(stride * rows),
    dy: new Float32Array(stride * rows),
  }
  try {
    map.scan = source.getImageData(0, 0, w, h)
  } catch {
    map.blocked = true
  } // file:// in browsers with opaque local origins
  maps.set(img, map)
  return map
}

// Each source uses one fixed working region. If the artist redraws eyes or
// highlights, only the input plate changes. Output never feeds the next frame.
export function flex(g, img, rect, offset, details) {
  const [l, t, w, h] = rect
  const m = maps.get(img) || buffer(img, l, t, w, h)
  const { source, canvas, dest, output, stride, rows, dx, dy } = m
  if (m.blocked) {
    g.drawImage(img, l, t, w, h, l, t, w, h)
    details?.(g)
    return
  }
  if (details) {
    source.drawImage(img, 0, 0)
    details(source)
    m.scan = source.getImageData(0, 0, w, h)
  }
  const src = m.scan.data,
    out = output.data
  for (let y = 0, k = 0; y < rows; y++) {
    for (let x = 0; x < stride; x++, k++) {
      const shift = offset(l + x * step, t + y * step)
      dx[k] = -shift[0]
      dy[k] = -shift[1]
    }
  }
  // Linear increments across each scanline, bilinear filtering in the scan.
  for (let y = 0, i = 0; y < h; y++) {
    const row = floor(y / step),
      f = y / step - row,
      u = 1 - f
    for (let x = 0, k = row * stride; x < w; x += step, k++) {
      const ax = u * dx[k] + f * dx[k + stride],
        ay = u * dy[k] + f * dy[k + stride]
      const vx = 1 + (u * dx[k + 1] + f * dx[k + stride + 1] - ax) / step
      const vy = (u * dy[k + 1] + f * dy[k + stride + 1] - ay) / step
      let X = x + ax,
        Y = y + ay
      for (let stop = min(w, x + step), j = x; j < stop; j++, X += vx, Y += vy) {
        const sx = max(0, min(w - 1.001, X)),
          sy = max(0, min(h - 1.001, Y))
        const ix = floor(sx),
          iy = floor(sy),
          fx = sx - ix,
          fy = sy - iy
        const a = 4 * (ix + iy * w),
          b = a + 4 * w
        const s = (1 - fx) * (1 - fy),
          r = fx * (1 - fy),
          p = fy * (1 - fx),
          q = fx * fy
        for (let c = 0; c < 3; c++) {
          out[i++] = src[a + c] * s + src[a + c + 4] * r + src[b + c] * p + src[b + c + 4] * q
        }
        out[i++] = 255
      }
    }
  }
  dest.putImageData(output, 0, 0)
  g.drawImage(canvas, l, t)
}
