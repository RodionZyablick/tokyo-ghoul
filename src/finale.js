import { flex } from './deform.js'
import { flower } from './petals.js'
import { matte, cut, pose, end, paint, stroke, wisp, smooth, peak, glow, documentCanvas } from './ink.js'
const { sin, cos, PI, min, max } = Math

// Small cached mattes keep the painter independent of the size of the
// original wallpaper. The same cut is used for every frame of a joint.
const parts = new Map()
function piece(img, path, ox, oy, left, top, w, h) {
  if (!parts.has(path)) {
    const c = documentCanvas(w, h)
    const p = c.getContext('2d')
    p.translate(-left, -top)
    p.clip(new Path2D(path))
    p.drawImage(img, -ox, -oy)
    parts.set(path, c)
  }
  return parts.get(path)
}
function wind(g, img, t, offset, span, height, r) {
  // The wave passes along the horizon. Each sliver has a fixed root and
  // a separately projected tip. This leaves the figures' feet untouched.
  g.save()
  g.translate(0, offset + height)
  const base = g.getTransform()
  for (let x = 0; x < span; x += 42) {
    const swell = 1 + 0.4 * cos(t * 1.63 - 0.005 * x)
    const lean = r * swell * (0.63 * sin(t * 1.73 - x * 0.006) + 0.41 * cos(t * 2.89 - x * 0.013))
    g.setTransform(base.a, 0, (-lean / height) * base.a, base.d, base.e, base.f)
    g.drawImage(img, x, offset, 46, height, x, -height, 46, height)
  }
  end(g)
}
export function field(g, img, t) {
  paint(g, img)
  wind(g, img, t, 970, 2560, 470, 11)
  // Drive the original silhouettes with a shared continuous displacement
  // field. No traced sky or replacement hems. Pivot the blade at the grip
  // and progressively lock both figures to their feet near the horizon.
  const sw = sin(t * 1.32),
    nod = sin(t * 1.54 - 0.9)
  const wrist = 0.098 * sin(t * 1.32 - 0.99) - 0.026
  const neck = 0.116 * sin(t * 1.54 - 0.67) - 0.058
  const arima = 0.067 * sin(t * 1.32 - 0.4) - 0.023
  const gust = sin(2.58 * t - 0.8)
  flex(g, img, [1604, 238, 856, 704], (u, v) => {
    const x = u - 1620,
      y = v - 230
    const anchor = smooth(702, 612, y) * smooth(8, 52, y)
    const A = smooth(475, 366, x) * smooth(38, 185, x)
    const B = smooth(548, 645, x) * smooth(828, 768, x)
    const head = smooth(192, 114, y) * A
    const fringe = smooth(275, 204, y) * B
    const tip = smooth(122, 64, Math.abs(y - 536 - 0.5 * (x - 253)))
    const hilt =
      smooth(5, 50, x) *
      smooth(590, 524, x) *
      smooth(295, 492, y) *
      max(tip, smooth(483, 640, y) * smooth(600, 320, x))
    const hand = hilt * smooth(722, 667, y)
    const sleeve = smooth(407, 537, y) * smooth(632, 554, x) * smooth(488, 554, x)
    const hair = smooth(668, 725, x) * smooth(254, 185, y) * B
    return [
      anchor *
        (A * (669 - y) * 0.011 * sw +
          (145 - y) * head * arima +
          B * (650 - y) * 0.027 * nod +
          (248 - y) * fringe * neck +
          hair * (4 * gust + 3 * sin(y * 0.13 + t * 3.5)) +
          8 * sleeve * gust) +
        (536 - y) * wrist * hand,
      anchor *
        (head * (2 * sw + (x - 258) * arima) +
          fringe * (4 * nod + (x - 698) * neck) +
          hair * 4 * sin(t * 2.25 + x * 0.1) +
          B * nod * 2 +
          3 * sleeve * sw) +
        hand * ((x - 250) * wrist - 3 * sw),
    ]
  })
  // Second, slightly quicker row of the breeze in front of both coats.
  wind(g, img, t + 0.76, 935, 2560, 154, 3.7)
}

// Paint once under the moving forearm with the neighbouring paper and
// dark fabric. Include the neck, elbow and shoulder hidden by the sleeve.
let underArm
function prepareStrike(img) {
  const sheet = documentCanvas(728, 410),
    c = sheet.getContext('2d')
  paint(c, img)
  matte(
    c,
    'M556 310L593 266Q607 249 613 245L625 233Q641 210 647 185L672 171H716V213L673 248L621 298Q605 302 600 290L592 280L558 315Z',
    '#e9e9e9',
  )
  matte(
    c,
    'M609 249Q616 243 622 232Q626 225 631 228L659 229Q679 236 681 267Q667 275 652 269Q645 288 627 303Q602 296 602 278Z',
    '#181719',
  )
  matte(c, 'M616 241Q626 225 630 223L646 232L635 246L620 251Z', '#383638')
  matte(c, 'M605 269Q621 241 640 238Q654 239 659 260L649 298Q624 304 606 287Z', '#08080a')
  stroke(c, 'M610 284Q632 299 642 283L654 264', '#322e31', 1.34)
  return sheet
}
const sleeve =
  'M593 276Q601 264 611 252L626 231C635 220 644 200 649 191Q655 185 665 189Q678 176 697 174L689 183Q705 188 708 195Q706 209 692 218Q688 222 685 232Q682 244 656 251Q644 255 636 279L628 289Q612 286 593 276Z'

// A physical cut on the weapon. The first 1.4s are a draw-back, followed
// by four fast action frames, a held contact and a much slower release.
export function strike(g, img, t) {
  const b = t % 5.6,
    draw = smooth(0.06, 1.33, b) - smooth(1.34, 1.54, b)
  const hit = smooth(1.35, 1.54, b) - smooth(3.63, 5.52, b)
  const recoil = peak(b, 1.75, 0.28)
  const burst = smooth(1.46, 1.57, b) * (1 - smooth(1.59, 2.26, b))
  const sh = sin(b * 64) * burst,
    float = sin((PI * b) / 2.8)
  g.fillStyle = '#e9e9e9'
  g.fillRect(0, 0, 728, 410)
  const push = 0.088 * smooth(1.31, 1.59, b) - 0.088 * smooth(1.86, 4.68, b)
  g.save()
  g.translate(576, 307)
  g.scale(1 + push, 1 + push)
  g.translate(-576, -307)
  pose(g, 566, 324, 0, sh * 2.3, sh * 1.2)
  underArm ||= prepareStrike(img)
  paint(g, underArm)
  // The chin, the supporting fingers and the neck share the same pull.
  flex(g, underArm, [440, 150, 288, 260], (x, y) => {
    const head = smooth(55, 24, Math.hypot(x - 541, y - 322))
    const weight = smooth(395, 337, y) * smooth(578, 533, x) * smooth(474, 520, x)
    const chest = smooth(381, 279, y) * smooth(554, 623, x) * smooth(725, 670, x)
    const pull = hit + 0.27 * recoil
    return [
      chest * (3.5 * draw - 2.1 * hit) + head * (y - 348) * pull * 0.12 - 3.2 * weight * pull,
      -head * (x - 545) * 0.11 * pull +
        weight * 1.45 * pull +
        chest * (float * 1.3 - 3.4 * draw + 1.2 * hit),
    ]
  })
  const reach = 18 * draw - 19.4 * hit - 2 * recoil
  pose(g, 645, 225, 0.036 * draw, reach * 0.89, -reach * 0.84 + 0.45 * float)
  // Tapered blade, sitting behind the grip so there is no visible joint.
  matte(g, 'M554 313L608 256L613 260Z', '#07070a')
  stroke(g, 'M554 313L607 258', '#09080a', 0.62)
  if (draw > 0.23) stroke(g, 'M558 310L597 271', '#e9e6e2', 0.42)
  cut(g, img, sleeve)
  end(g)
  if (hit > 0.32) {
    const len = (hit - 0.32) * 36
    matte(g, 'M511 346L516 349L' + (513 - len) + ' ' + (348 + len * 0.94) + 'Z', '#0a090b')
  }
  if (burst > 0) {
    g.save()
    g.globalAlpha = burst
    const span = (b - 1.43) * 202
    g.translate(542, 319)
    for (let j = 0; j < 80; j++) {
      const a = 2.49 + 0.54 * sin(j * 104.71),
        dist = (0.06 + sin(j * 3.91) ** 4) * span + 19
      const len = ((j % 9) + 1) * 0.65
      g.save()
      g.rotate(a)
      g.fillStyle = j % 7 ? '#141115' : '#fffaef'
      g.beginPath()
      g.ellipse(dist, 0, len, 0.29 + (j % 4) * 0.137, 0, 0, 2 * PI)
      g.fill()
      end(g)
    }
    for (let j = 0; j < 44; j++) {
      const a = j * 2.399
      g.save()
      g.rotate(a)
      const radius = 88 + sin(j * 81) * 24
      matte(g, 'M' + radius + ' 0L278 -.34L243 1.6Z', j % 4 ? '#242123' : '#fff')
      end(g)
    }
    end(g)
  }
  end(g)
  end(g)
}

// Foreground flowers from the manga, arranged as individual cuttings.
// The stem of each cutting stays rooted as the wave moves down the row.
const sprays = [
  [
    267,
    771,
    'M139 830L128 650 159 582 201 567Q179 523 231 548Q246 480 292 508L318 500 329 548 358 609 413 650 367 799Z',
  ],
  [
    110,
    815,
    'M0 888V470L24 477 43 468 77 478 96 465 105 494 155 491 204 521 181 592 148 665 242 823 194 888Z',
  ],
  [
    511,
    859,
    'M329 888L361 622 419 571 437 544 471 521 483 541 520 551 535 578 589 543 628 581 673 719 726 888Z',
  ],
  [628, 866, 'M490 888L542 609 577 545 594 578 611 538 666 510 703 543 737 550 737 888Z'],
  [
    301,
    873,
    'M120 888L175 671 204 610 239 607 258 588 288 663 326 639 360 654 380 635 432 602 491 653 537 887Z',
  ],
]
let cuttings
function bouquet(img) {
  const bounds = [
    [125, 480, 294],
    [0, 457, 245],
    [322, 510, 411],
    [479, 501, 258],
    [115, 580, 430],
  ]
  return sprays.map(([x, y, path], i) => {
    const [left, top, width] = bounds[i]
    const canvas = documentCanvas(width, 888 - top),
      c = canvas.getContext('2d')
    c.translate(-left, -top)
    cut(c, img, path)
    c.globalCompositeOperation = 'destination-in'
    const fade = c.createLinearGradient(0, 487, 0, 658)
    fade.addColorStop(0, '#0000')
    fade.addColorStop(1, '#000')
    c.fillStyle = fade
    c.fillRect(0, 0, 737, 888)
    return { canvas, x: x - left, y: y - top }
  })
}
function bed(g, img, t, level) {
  cuttings ||= bouquet(img)
  const far = level === 0
  const number = far ? 23 : 16
  for (let j = 0; j < number; j++) {
    const n = (j * 3 + (far ? 2 : 0)) % 5,
      { canvas, x, y } = cuttings[n]
    const f = sin(107 * j + level),
      z = (far ? 0.69 : 0.99) + 0.15 * f
    const pos = far ? j * 83 - 54 : j * 133 - 122
    const base = (far ? 889 : 1030) + (far ? 61 : 48) * cos(17 * j) - (!far && j === 10 ? 46 : 0)
    const gust = sin(t * 1.5 - pos * 0.006 + level * 0.9) * 0.068 + 0.035 * sin(t * 2.78 - pos * 0.01 + j)
    pose(g, 0, 0, 0.11 * f + gust * (far ? 0.75 : 1.48), pos, base)
    g.scale(j % 2 ? z : -z, z)
    g.drawImage(canvas, -x, -y)
    end(g)
  }
}
let backdrop, undergrowth
function base(g, img) {
  const portrait = document.querySelector('#ghoul img')
  g.fillStyle = 'white'
  g.fillRect(0, 0, 1680, 1040)
  g.save()
  g.globalAlpha = 0.59
  bed(g, img, 0, 0)
  end(g)
  // Turn the supplied profile onto the flower bed. Hold the face still.
  g.save()
  g.translate(1222, 567)
  g.rotate(1.171)
  g.scale(0.96, 0.96)
  g.translate(-1492, -380)
  g.globalCompositeOperation = 'multiply'
  cut(g, portrait, 'M1179 0H1788V975L1481 1300H1022L1090 890 1170 729Z')
  const stain = g.createRadialGradient(1486, 410, 4, 1486, 410, 48)
  stain.addColorStop(0, '#170f11')
  stain.addColorStop(0.67, '#291d22bf')
  stain.addColorStop(1, '#24171b00')
  g.fillStyle = stain
  g.fillRect(1416, 343, 141, 139)
  for (let i = 0; i < 7; i++) {
    wisp(g, 1473 + 5 * i, 383, 1497 + 10 * i, 405, 1535 + 7 * i, 390 + 28 * sin(i * 89), 3, '#261216')
  }
  end(g)
}
export function epilogue(g, img, t) {
  if (!backdrop) {
    backdrop = documentCanvas(1680, 1040)
    base(backdrop.getContext('2d'), img)
    undergrowth = documentCanvas(1680, 545)
    const leaves = undergrowth.getContext('2d')
    leaves.translate(0, -495)
    bed(leaves, img, 0, 1)
  }
  g.drawImage(backdrop, 0, 0)
  // One petal settles on the cheek, twists and lifts with the breeze.
  const cycle = t % 8.3
  const land = smooth(0, 3.91, cycle),
    lift = smooth(5.05, 8.18, cycle),
    fly = smooth(6.06, 8.18, cycle)
  const x = 1320 - 194 * land + sin(cycle * 4.3) * 36 * (1 - land) - 337 * lift
  const y = -70 + 558 * land + cos(4.3 * cycle) * 20 * (1 - land) - 115 * lift + 637 * fly
  pose(g, 0, 0, 0.52 + 3.92 * land - 2.1 * lift + 0.26 * sin(t * 3), x, y)
  g.scale(1, 0.58 + 0.28 * sin(4 * t))
  g.drawImage(flower(0, true, 0), -33, -33, 66, 66)
  end(g)
  // The dense lower leaves move in bigger groups than individual flowers.
  g.save()
  g.translate(0, 495)
  wind(g, undergrowth, t, 0, 1680, 545, 12)
  end(g)
  blooms(g, img, t)
  // Large foreground blooms beyond the focal plane.
  for (let i = 0; i < 4; i++) {
    const { canvas, x, y } = cuttings[i]
    pose(g, 0, 0, 0.21 * sin(i * 7 + t * 1.31), 252 + i * 501, 1348)
    g.scale(1.53, 1.53)
    g.drawImage(canvas, -x, -y)
    end(g)
  }
}

// Individual silhouettes, traced in the field scan from y=418. The flowers
// are cut along petal edges so the wind opens gaps through to the coat.
const shapes = [
  [
    276,
    146,
    'M271 206Q261 184 269 157Q213 186 192 140L208 121 238 123Q228 97 237 61Q254 60 274 109Q313 80 322 89Q326 105 313 133L331 158Q359 184 353 190Q327 199 291 174Q304 216 285 223Z',
  ],
  [
    57,
    118,
    'M38 181Q-2 178 2 146L5 93Q27 72 38 85Q42 56 78 57Q104 78 108 110L103 133Q84 147 96 161L72 160Q55 179 38 181Z',
  ],
  [
    185,
    289,
    'M102 304Q125 270 166 287L175 258Q196 203 227 197Q268 214 247 269Q268 241 295 239L291 270Q274 293 245 296L255 318Q219 305 187 341Q175 350 169 327L130 313Z',
  ],
  [
    382,
    291,
    'M314 303Q323 265 355 279Q325 246 356 232L387 234Q413 238 409 258L445 245 455 257Q472 281 431 300Q452 320 418 340Q400 367 372 342L350 336Q345 315 314 303Z',
  ],
  [93, 226, 'M50 234Q49 205 79 209Q100 168 148 185L170 205Q174 227 146 251Q100 272 69 250Z'],
  [
    544,
    232,
    'M449 225Q473 218 494 242L482 214 515 206Q545 189 579 207L608 220 612 251Q582 289 551 275L524 290 481 276Z',
  ],
  [
    566,
    162,
    'M500 182L517 153 534 162Q527 138 530 122L558 133 572 135 586 128 585 162 603 169 591 187 569 199 561 197 545 185Z',
  ],
  [432, 191, 'M365 194L401 179Q427 157 458 174L472 189 457 210 449 233 423 225 389 224Z'],
]
function blooms(g, img, t) {
  for (let strip = 0; strip < 2; strip++) {
    const count = strip === 0 ? 22 : 15
    for (let i = 0; i < count; i++) {
      const index = (i * 7 + Math.floor(i / 4) * 2 + 5 * strip) % shapes.length
      const [sx, sy, p] = shapes[index]
      const factor = cos(i * 12.886 + 196 * strip)
      const x = (strip ? 128 : 85) * i - 35,
        y = (strip ? 812 : 689) + 33 * factor + 16 * sin(i * 13.9) + 48 * peak(x, 1215, 166)
      const scale = (strip ? 1.29 : 0.97) + 0.25 * cos(i * 3.96) + (index === 6 ? 0.27 : 0)
      const gust = 0.105 * sin(1.75 * t - i * 0.56) + 0.03 * sin(3.2 * t - 1.6 * i)
      pose(g, x, y + 105, 0.015 + gust, 0, 5 * sin(i + t * 2))
      g.translate(x, y)
      g.rotate(sin(i * 73) * 0.65 + 0.084 * sin(t * 1.75 - i))
      g.scale((i % 3 ? 1 : -1) * scale, scale)
      g.drawImage(piece(img, p, 0, 418, sx - 116, sy - 107, 232, 214), -116, -107)
      end(g)
    }
  }
}
