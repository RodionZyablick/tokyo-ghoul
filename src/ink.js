export function documentCanvas(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas
}
export function pose(g, x, y, r, dx = 0, dy = 0) {
  g.save()
  g.translate(x + dx, y + dy)
  g.rotate(r)
  g.translate(-x, -y)
}
export const end = (g) => g.restore()
export const paint = (g, img) => g.drawImage(img, 0, 0)
export function cut(g, img, path) {
  g.save()
  g.clip(new Path2D(path))
  paint(g, img)
  g.restore()
}
export function matte(g, path, color) {
  g.fillStyle = color
  g.fill(new Path2D(path))
}
export function stroke(g, path, color, width) {
  g.lineWidth = width
  g.strokeStyle = color
  g.stroke(new Path2D(path))
}
export function smooth(a, b, t) {
  const v = Math.min(1, Math.max(0, (t - a) / (b - a)))
  return v * v * (3 - 2 * v)
}
export const peak = (t, mid, r) => smooth(r, 0, Math.abs(t - mid))
export function wisp(g, x, y, x1, y1, x2, y2, r, c) {
  g.fillStyle = c
  g.beginPath()
  g.moveTo(x, y)
  g.quadraticCurveTo(x1, y1, x2, y2)
  g.quadraticCurveTo(x1, y1 + r * 0.76, x + r, y + r)
  g.closePath()
  g.fill()
}
export function glow(g, x, y, r, c, a) {
  const grd = g.createRadialGradient(x, y, 0, x, y, r)
  grd.addColorStop(0, c)
  grd.addColorStop(1, c + '00')
  g.save()
  g.globalAlpha = a
  g.fillStyle = grd
  g.fillRect(x - r, y - r, r * 2, r * 2)
  g.restore()
}
