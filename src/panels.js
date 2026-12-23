import { flex } from './deform.js'
import { end, glow, peak, smooth, stroke } from './ink.js'
const { hypot, abs, sin, cos, PI } = Math
const pin = (x, y, a, b, w, h) => smooth(1, 0, hypot((x - a) / w, (y - b) / h))

// The grip tightens from the wrist to the finger tips, one joint at a time.
// Two iris centres were measured separately in the unlettered panel.
export function fracture(g, img, t, px, py) {
  const beat = t % 6.12
  const tense = smooth(0.88, 2.61, beat) - smooth(3.8, 5.97, beat)
  const tremor = peak(beat, 3.11, 0.42) * sin(40 * t)
  const shift = sin(t * 2.053)
  const step = peak(beat, 2.57, 0.63) + 0.65 * peak(beat, 3.32, 0.5)
  flex(
    g,
    img,
    [0, 0, 735, 1083],
    (x, y) => {
      const wrist = pin(x, y, 290, 721, 268, 412)
      const fingers = pin(x, y, 222, 543, 119, 255)
      const knuckle = pin(x, y, 512, 598, 160, 267)
      const face = pin(x, y, 368, 356, 358, 510)
      const locks = pin(x, y, 293, 221, 358, 229)
      const wind = sin(t * 3.08 + x * 0.025 - y * 0.009)
      return [
        7 * shift * face + tense * (10 * fingers - 12 * knuckle + 7 * wrist) + locks * wind * 6,
        (shift * 4 + 17 * tense + 3 * tremor) * face -
          tense * (17 * wrist + 22 * fingers + 30 * knuckle) +
          3 * wind * locks,
      ]
    },
    (c) => {
      for (const [x, y] of [
        [314, 490],
        [480, 436],
      ]) {
        c.save()
        c.translate(x, y)
        c.rotate(-1)
        c.beginPath()
        c.ellipse(0, 0, 11, 7, 0, 0, 2 * PI)
        c.fillStyle = '#1b1619'
        c.fill()
        c.translate(-1 + px * 2 + step * 2, py * 1.6)
        glow(c, 0, 0, 35, '#e10724', 0.26 + 0.53 * step)
        c.fillStyle = '#da071b'
        c.beginPath()
        c.ellipse(0, 0, 8.5, 5.5, 0, 0, 2 * PI)
        c.fill()
        glow(c, 4, 0, 3.3, '#fff4db', 0.87)
        end(c)
      }
    },
  )
}

// Three waves propagate from the lower back out to
// the tips. Keep the planted foot and the lettering on the page still.
export function rush(g, img, t, px, py) {
  const phase = t % 4.8
  const load = smooth(0.08, 1.85, phase) - smooth(1.89, 2.21, phase)
  const lunge = smooth(1.88, 2.25, phase) - smooth(2.44, 4.77, phase)
  const snap = peak(phase, 2.21, 0.33)
  const breathe = sin((phase * PI) / 2.4)
  const reach = load * 8 - lunge * 21 + px * 3
  flex(
    g,
    img,
    [0, 0, 882, 730],
    (x, y) => {
      const root = pin(x, y, 365, 280, 366, 403)
      const face = pin(x, y, 223, 165, 149, 169)
      const a = smooth(421, 765, x) * smooth(88, 0, abs(y - (571 - 0.64 * x)))
      const b = smooth(508, 802, x) * smooth(96, 0, abs(y - (0.81 * x - 125)))
      const tip = pin(x, y, 154, 240, 177, 128)
      const tail = pin(x, y, 183, 600, 293, 132)
      const wind = sin(phase * PI * 1.25 - x * 0.012)
      return [
        reach * (root + 0.59 * face) + wind * (5 * tip - 10 * tail) + 3 * sin(t * 4) * a,
        (19 * load - 6 * lunge + 5 * breathe + py * 4) * root +
          (8 * load - 3 * breathe) * face +
          (13 * wind - 24 * load + 17 * lunge) * a -
          (15 * wind + 22 * load - 20 * lunge) * b +
          (14 * sin(t * 4.1) + 19 * load) * tip +
          tail * (7 * wind - 8 * load),
      ]
    },
    (c) => {
      glow(c, 213, 181, 36, '#f00920', 0.46 + 0.42 * load)
      glow(c, 213, 181, 9, '#ed0628', 0.94)
    },
  )
  if (snap > 0.01) {
    g.save()
    g.globalAlpha = snap * 0.9
    for (let j = 0; j < 44; j++) {
      const d = sin(3.3 * j)
      const x = (j * 173) % 861,
        y = 375 + 359 * d
      const offset = (phase - 2.2) * 340
      stroke(
        g,
        'M' + [x - offset, y] + 'l' + [91 + 78 * cos(j), d * 28],
        j % 5 ? '#150d10' : '#cc0318',
        j % 4 ? 0.74 : 1.7,
      )
    }
    end(g)
  }
}
