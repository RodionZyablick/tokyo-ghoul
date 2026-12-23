import {
  WebGLRenderer,
  Scene,
  OrthographicCamera,
  DirectionalLight,
  HemisphereLight,
  Group,
  MeshPhongMaterial,
  TorusGeometry,
  InstancedMesh,
  Object3D,
  DoubleSide,
  Color,
  OctahedronGeometry,
} from 'three'
const { sin, cos } = Math
const metal = (color, shine = 45, specular = 0x969699) =>
  new MeshPhongMaterial({ color, shininess: shine, specular, side: DoubleSide })

const dummy = new Object3D()

function batch(root, geometry, material, count) {
  const mesh = new InstancedMesh(geometry, material, count)
  mesh.frustumCulled = false
  root.add(mesh)
  const set = (i, x, y, z, rx, ry, rz, sx = 1, sy = sx, sz = sx) => {
    dummy.position.set(x, y, z)
    dummy.rotation.set(rx, ry, rz, 'ZXY')
    dummy.scale.set(sx, sy, sz)
    dummy.updateMatrix()
    mesh.setMatrixAt(i, dummy.matrix)
    mesh.instanceMatrix.needsUpdate = true
  }
  set.tint = (i, c) => mesh.setColorAt(i, new Color(c))
  return set
}
function chains(group) {
  const ring = new TorusGeometry(1.46, 0.48, 9, 36)
  const pos = ring.attributes.position
  // Split the circular torus into two semicircles with straight sides.
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i)
    pos.setY(i, y + (y > 0.0001 ? 1.03 : -1.03))
  }
  const count = 56
  const links = batch(group, ring, metal(0x262628, 19, 0xdcdde0), count)
  return (t, w, px, py) => {
    const sm = w < 101
    let x, y
    for (let i = 0; i < count; i++) {
      const lower = i >= 34,
        j = lower ? i - 34 : i
      const s = (sm ? 0.66 : 1) * (lower ? 0.89 : 1.04)
      if (!j) {
        x = lower ? -4 : w * 0.48
        y = lower ? (sm ? -78 : -73) : sm ? 0 : 12
      }
      const a = lower
        ? 0.79 + sin(t * 0.62 + 0.2 * j) * 0.21
        : (sm ? 1.055 : 1.145) + sin(t * 0.57 + 0.1 * j) * 0.26 + 0.024 * px
      links(
        i,
        x,
        y,
        0,
        0.09 * cos(t * 0.56 + 0.4 * j),
        (i % 2) * 1.571 + 0.71 + cos(j * 0.23 + t * 0.75) * 0.27,
        a,
        s,
      )
      x += 4.08 * s * sin(a)
      y -= 4.08 * s * cos(a)
    }
  }
}
function shards(group) {
  const n = 33,
    glass = batch(group, new OctahedronGeometry(1), metal(0xb2adac, 51), n)
  for (let i = 0; i < n; i++) glass.tint(i, i % 3 ? 0x301b1f : 0xec0a20)
  return (t, w, px, py) => {
    for (let i = 0; i < n; i++) {
      const k = sin(i * 152) * 0.5 + 0.5
      const u = ((i * 7 + t * 0.93) % 33) / 33
      const s = 0.24 + k ** 3 * 1.7
      glass(
        i,
        (0.34 + u * 0.66) * w + sin(i) * 4 + px * s * 3,
        -((i * 13.91 + u * 85) % 106) + py * s * 2,
        4 * sin(i * 3),
        i * 7 + t * 0.83,
        i + sin(t + i),
        t * 0.3 + i * 11,
        s * 0.65,
        s * 2,
        0.28 * s,
      )
    }
  }
}
export function world(canvas) {
  const probe = document.createElement('canvas').getContext('webgl2')
  if (!probe) return null
  const ext = probe.getExtension('WEBGL_debug_renderer_info')
  const software =
    ext && /swiftshader|software|llvmpipe/i.test(probe.getParameter(ext.UNMASKED_RENDERER_WEBGL))
  probe.getExtension('WEBGL_lose_context')?.loseContext()
  if (software) return null
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true })
  if (!gl) return null
  const renderer = new WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true })
  renderer.setClearColor(0, 0)
  const camera = new OrthographicCamera(0, 100, 0, -100, 0.1, 230)
  camera.position.z = 100
  const scene = new Scene(),
    key = new DirectionalLight(0xfff5f7, 3.9),
    rim = new DirectionalLight(0xff333a, 2.5)
  key.position.set(-20, 50, 24)
  rim.position.set(36, -15, 9)
  scene.add(new HemisphereLight(0xfff9f3, 0x444148, 1.4), key, rim)
  let width = 0,
    current = -1,
    groups = {}
  function size() {
    width = (100 * innerWidth) / innerHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.35, 1620 / innerWidth))
    renderer.setSize(innerWidth, innerHeight, false)
    camera.right = width
    camera.updateProjectionMatrix()
  }
  function draw(t, id, px, py) {
    const build = { count: chains, reaper: shards }[id]
    if (current !== id) {
      current = id
      canvas.hidden = !build
      if (!build) return
      if (!groups[id]) {
        const group = new Group()
        scene.add(group)
        groups[id] = { group, update: build(group) }
      }
      for (const [i, g] of Object.entries(groups)) g.group.visible = i === id
      rim.intensity = 2.8
    }
    if (!build) return
    key.position.x = -21 + 12 * px + 7 * sin(t * 0.83)
    groups[id].update(t, width, px, py)
    renderer.render(scene, camera)
  }
  size()
  return { size, draw }
}
