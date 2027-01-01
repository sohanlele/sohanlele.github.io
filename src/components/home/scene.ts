import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { now } from './now'

export type Workshop = {
  scene: THREE.Scene
  /** Groups a visitor can point at, keyed by project slug. */
  things: Map<string, THREE.Group>
  /** The Now board. Touching it zooms in to read it. */
  board: THREE.Group
  /** Move everything to time t, in seconds. The car has its own clock, `drive`; `boost` is its nitro, 0 to 1. */
  update: (t: number, drive: number, boost: number) => void
  dispose: () => void
}

const color = {
  floor: '#dcc6a2',
  slab: '#a98d68',
  wallA: '#8a9f8d',
  wallB: '#7d9381',
  wood: '#b98a5a',
  woodDark: '#7d5636',
  steel: '#4d4a45',
  black: '#2a2825',
  white: '#f3efe7',
  tape: '#e0b04a',
  blue: '#4a6480',
  green: '#4d7359',
  orange: '#c4683f',
  red: '#a24a3c',
  solar: '#2f3c52',
}

/** What the board answers to when it is touched, next to the project slugs. */
export const BOARD = 'board'

type Vec = [number, number, number]

const mat = (c: string, roughness = 0.75, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color: c, roughness, metalness })

function add(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, at: Vec = [0, 0, 0], turn: Vec = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(...at)
  mesh.rotation.set(...turn)
  mesh.castShadow = true
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

const box = (w: number, h: number, d: number, r = 0.04) =>
  new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01))
const rod = (r: number, h: number, r2 = r) => new THREE.CylinderGeometry(r, r2, h, 28)

function group(parent: THREE.Object3D, at: Vec, turnY = 0) {
  const g = new THREE.Group()
  g.position.set(...at)
  g.rotation.y = turnY
  parent.add(g)
  return g
}

/** A screen drawn with 2D canvas, so it stays sharp and can move. */
function screen(w: number, h: number, draw: (c: CanvasRenderingContext2D, t: number) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const context = canvas.getContext('2d')!
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  const material = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false })
  return {
    material,
    render: (t: number) => {
      draw(context, t)
      texture.needsUpdate = true
    },
  }
}

function drawPhone(c: CanvasRenderingContext2D, t: number) {
  c.fillStyle = '#f4f0e7'
  c.fillRect(0, 0, 300, 620)
  const widths = [40, 70, 34, 62, 26]
  const shades = ['#26241f', '#a5a29a', '#26241f', '#74716a', '#e2a62a']
  const shown = Math.min(1, (t % 9) / 1.6)
  let x = 34
  c.save()
  c.beginPath()
  c.rect(34, 0, 232 * shown, 620)
  c.clip()
  widths.forEach((w, i) => {
    c.fillStyle = shades[i]
    c.fillRect(x, 96, w, 26)
    x += w
  })
  c.restore()
  c.fillStyle = '#1c1a17'
  c.font = '700 58px Geist, system-ui, sans-serif'
  c.fillText('STEADY', 32, 214)
  ;['Train', 'Last coffee', 'Lights out'].forEach((label, i) => {
    const y = 268 + i * 104
    c.fillStyle = '#ffffff'
    c.beginPath()
    c.roundRect(26, y, 248, 88, 18)
    c.fill()
    c.fillStyle = '#3a3733'
    c.font = '500 27px Geist, system-ui, sans-serif'
    c.fillText(label, 46, y + 53)
    const done = t % 9 > 2.6 + i * 1.1
    c.beginPath()
    c.arc(242, y + 44, 15, 0, 7)
    c.fillStyle = done ? '#1c1a17' : '#e4dfd4'
    c.fill()
  })
}

function drawTraces(c: CanvasRenderingContext2D, t: number) {
  c.fillStyle = '#15191e'
  c.fillRect(0, 0, 640, 400)
  const inks = ['#6db1ff', '#ffcb1f', '#ff8a4c', '#74d39a', '#d9dde2']
  inks.forEach((ink, row) => {
    c.strokeStyle = ink
    c.lineWidth = 5
    c.beginPath()
    for (let x = 24; x <= 616; x += 6) {
      const s = x / 46 + t * 1.5 + row * 5
      const burst = Math.max(0, Math.sin(s * 0.42 + row * 1.9)) ** 2
      const y = 62 + row * 70 - burst * Math.abs(Math.sin(s * 2.2)) * 46 + Math.sin(s * 5) * 2
      if (x === 24) c.moveTo(x, y)
      else c.lineTo(x, y)
    }
    c.stroke()
  })
}

function drawCode(c: CanvasRenderingContext2D, t: number) {
  c.fillStyle = '#1f2226'
  c.fillRect(0, 0, 480, 300)
  c.fillStyle = '#30353b'
  c.fillRect(238, 20, 3, 260)
  const lines = [150, 96, 176, 120, 64, 160, 110]
  ;[0, 1].forEach((side) => {
    const typed = ((t * 1.1 + side * 3.4) % 9) as number
    lines.forEach((w, i) => {
      const progress = Math.max(0, Math.min(1, typed - i))
      const width = (side ? lines[(i + 3) % 7] : w) * progress
      c.fillStyle = i % 3 === 0 ? (side ? '#74d39a' : '#ff9a63') : '#8d959e'
      c.fillRect(28 + side * 230 + (i % 3 ? 18 : 0), 36 + i * 34, width, 13)
    })
  })
}

export function buildWorkshop(): Workshop {
  const scene = new THREE.Scene()
  const things = new Map<string, THREE.Group>()
  const updates: ((t: number) => void)[] = []
  const thing = (slug: string, at: Vec, turnY = 0) => {
    const g = group(scene, at, turnY)
    things.set(slug, g)
    return g
  }

  const wood = mat(color.wood, 0.7)
  const woodDark = mat(color.woodDark, 0.7)
  const steel = mat(color.steel, 0.45, 0.5)
  const black = mat(color.black, 0.6)
  const white = mat(color.white, 0.5)
  const tape = mat(color.tape, 0.8)

  // Light: a warm window from the left and a cool fill.
  scene.add(new THREE.HemisphereLight('#ffffff', '#d9cfc0', 1.9))
  const sun = new THREE.DirectionalLight('#fff1dc', 2.9)
  sun.position.set(7, 11, 6)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.radius = 6
  sun.shadow.normalBias = 0.03
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 })
  scene.add(sun)

  // Room
  add(scene, box(10.6, 0.5, 8.6, 0.12), mat(color.slab), [0, -0.27, 0])
  add(scene, box(10.4, 0.06, 8.4, 0.02), mat(color.floor, 0.9), [0, 0, 0])
  add(scene, box(10.6, 3.9, 0.2, 0.06), mat(color.wallA, 0.95), [0, 1.9, -4.2])
  add(scene, box(0.2, 3.9, 8.6, 0.06), mat(color.wallB, 0.95), [-5.2, 1.9, 0])

  // Floorboards
  const gap = mat('#b99f78', 0.95)
  for (let i = 1; i < 12; i++) add(scene, box(10.36, 0.012, 0.022, 0.004), gap, [0, 0.03, -4.2 + i * 0.7]).castShadow = false

  // Window
  const frame = group(scene, [-5.07, 2.55, 1.7])
  add(frame, box(0.1, 1.9, 2.6, 0.03), white)
  add(frame, box(0.06, 1.66, 2.36, 0.01), new THREE.MeshBasicMaterial({ color: '#dfe7e2' }), [0.04, 0, 0])
  add(frame, box(0.1, 1.7, 0.07, 0.02), white, [0.05, 0, 0])
  add(frame, box(0.1, 0.07, 2.4, 0.02), white, [0.05, 0, 0])

  // The board: what is on the bench now
  const board = group(scene, [-5.06, 2.72, -1.75])
  const plan = screen(720, 470, (c) => {
    c.fillStyle = '#f8f4ea'
    c.fillRect(0, 0, 720, 470)
    c.fillStyle = '#22201d'
    c.font = '400 128px "Instrument Serif", Georgia, serif'
    c.fillText('Now', 48, 132)
    now.slice(0, 3).forEach((n, i) => {
      c.fillStyle = '#1f5c3a'
      c.fillRect(50, 196 + i * 92, 46, 46)
      c.fillStyle = '#22201d'
      c.font = '500 58px Geist, system-ui, sans-serif'
      c.fillText(n.name, 124, 241 + i * 92)
    })
  })
  plan.render(0)
  document.fonts?.ready.then(() => plan.render(0))
  add(board, box(0.08, 1.62, 2.44, 0.03), mat(color.woodDark))
  add(board, new THREE.PlaneGeometry(2.28, 1.48), plan.material, [0.045, 0, 0], [0, Math.PI / 2, 0]).castShadow = false

  // The shared memory: a wire from the board to each current project, with one pulse on it
  const cream = new THREE.MeshBasicMaterial({ color: '#fbf6ea', toneMapped: false })
  const wire = (points: Vec[], delay: number) => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.3)
    add(scene, new THREE.TubeGeometry(curve, 90, 0.018, 8), cream).castShadow = false
    const pulse = add(scene, new THREE.SphereGeometry(0.085, 18, 12), cream)
    pulse.castShadow = false
    updates.push((t) => {
      const u = 0.5 - 0.5 * Math.cos((t + delay) * 0.9)
      pulse.position.copy(curve.getPointAt(u))
    })
  }
  wire([[-5.04, 2.2, -0.62 - 1.75], [-5.04, 1.98, -3.2], [-4.98, 1.9, -3.95], [-4.5, 1.8, -4.04], [-4.0, 1.5, -3.6]], 0)
  wire([[-5.04, 2.95, -0.62 - 1.75], [-5.04, 3.05, -3.3], [-4.95, 3.08, -4.0], [-3.6, 3.12, -4.05], [-1.6, 3.12, -4.05], [-1.0, 2.9, -4.03], [-0.85, 2.3, -3.5]], 1.7)

  // Pegboard and tools
  const peg = group(scene, [1.55, 2.85, -4.05])
  add(peg, box(3.7, 1.5, 0.07, 0.03), mat('#cfae82', 0.9))
  add(peg, box(0.09, 0.7, 0.06, 0.02), mat(color.red), [-1.45, -0.12, 0.08])
  add(peg, box(0.42, 0.17, 0.12, 0.03), steel, [-1.45, 0.3, 0.09])
  add(peg, new THREE.TorusGeometry(0.17, 0.045, 12, 28, 4.8), steel, [-0.85, 0.32, 0.08], [0, 0, 2.3])
  add(peg, box(0.1, 0.72, 0.05, 0.02), steel, [-0.85, -0.18, 0.08])
  ;[color.blue, color.tape, color.green].forEach((c, i) => {
    add(peg, rod(0.065, 0.36), mat(c, 0.5), [-0.3 + i * 0.27, 0.28, 0.1])
    add(peg, rod(0.022, 0.44), steel, [-0.3 + i * 0.27, -0.1, 0.1])
  })
  add(peg, new THREE.TorusGeometry(0.29, 0.06, 12, 36), mat(color.orange), [0.9, 0.12, 0.1])
  add(peg, new THREE.TorusGeometry(0.2, 0.05, 12, 36), black, [1.45, 0.18, 0.1])

  // Benches
  const bench = (at: Vec, w: number, d: number) => {
    const g = group(scene, at)
    add(g, box(w, 0.14, d, 0.04), wood, [0, 1.35, 0])
    add(g, box(w - 0.3, 0.07, d - 0.25, 0.02), woodDark, [0, 0.4, 0])
    ;[-1, 1].forEach((x) =>
      [-1, 1].forEach((z) => add(g, box(0.13, 1.3, 0.13, 0.03), steel, [x * (w / 2 - 0.13), 0.68, z * (d / 2 - 0.13)]))
    )
    return g
  }
  const main = bench([-1.05, 0, -3.3], 7.1, 1.5)
  bench([-4.4, 0, -0.75], 1.4, 3)
  ;[color.blue, color.white, color.orange].forEach((c, i) => add(main, box(0.75, 0.45, 0.7, 0.05), mat(c), [-2.6 + i * 0.95, 0.67, 0]))
  add(main, box(1.2, 0.6, 0.8, 0.05), mat('#c9a77c'), [1.9, 0.74, 0])
  const top = 1.42

  // Finger movement decoding: five live traces
  const bci = thing('bci-finger-decoding', [-2.25, top, -3.55], 0.12)
  const traces = screen(640, 400, drawTraces)
  updates.push(traces.render)
  add(bci, box(1.55, 1, 0.09, 0.04), black, [0, 0.82, 0])
  add(bci, new THREE.PlaneGeometry(1.43, 0.88), traces.material, [0, 0.82, 0.05])
  add(bci, box(0.12, 0.4, 0.1), steel, [0, 0.2, -0.05])
  add(bci, box(0.6, 0.05, 0.4, 0.02), steel, [0, 0.03, 0])

  // The AI setup: two agents typing side by side
  const laptop = thing('ai-setup', [-3.7, top, -3.15], 0.3)
  const code = screen(480, 300, drawCode)
  updates.push(code.render)
  add(laptop, box(1, 0.05, 0.68, 0.02), mat('#b9bec4', 0.35, 0.6), [0, 0.03, 0])
  add(laptop, box(0.86, 0.01, 0.34, 0.004), black, [0, 0.06, -0.08])
  const lid = group(laptop, [0, 0.05, -0.33])
  lid.rotation.x = -0.28
  add(lid, box(1, 0.66, 0.04, 0.02), mat('#b9bec4', 0.35, 0.6), [0, 0.33, 0])
  add(lid, new THREE.PlaneGeometry(0.93, 0.58), code.material, [0, 0.33, 0.025])

  // IRIX on its stand
  const phone = thing('irix-coach', [-0.72, top, -3.05], 0.42)
  const stand = group(phone, [0, 0, 0])
  stand.scale.setScalar(1.32)
  const app = screen(300, 620, drawPhone)
  updates.push(app.render)
  add(stand, box(0.66, 0.1, 0.5, 0.04), woodDark, [0, 0.05, 0])
  const handset = group(stand, [0, 0.1, 0])
  handset.rotation.x = -0.16
  add(handset, box(0.72, 1.44, 0.09, 0.09), black, [0, 0.73, 0])
  add(handset, new THREE.PlaneGeometry(0.63, 1.3), app.material, [0, 0.73, 0.047])

  // MRI headphones and the dome prototypes
  const mri = thing('mri-headphones', [0.75, top, -3.2])
  add(mri, new THREE.TorusGeometry(0.34, 0.05, 14, 40, Math.PI), white, [-0.2, 0.56, -0.3])
  ;[-1, 1].forEach((s) => add(mri, rod(0.2, 0.15), black, [-0.2 + s * 0.34, 0.45, -0.3], [0, 0, Math.PI / 2]))
  add(mri, rod(0.05, 0.86), woodDark, [-0.2, 0.43, -0.32])
  add(mri, rod(0.24, 0.05), woodDark, [-0.2, 0.03, -0.32])
  const cup = new THREE.LatheGeometry(
    [[0.0, 0.03], [0.11, 0.03], [0.17, 0.24], [0.2, 0.24], [0.17, 0], [0, 0]].map(([x, y]) => new THREE.Vector2(x, y)),
    32
  )
  ;[color.orange, color.blue, color.green].forEach((c, i) => {
    const m = mat(c, 0.55)
    m.side = THREE.DoubleSide
    add(mri, cup, m, [-0.62 + i * 0.45, 0, 0.36])
  })

  // PrepCaddy, with its drawers sliding out
  const caddy = thing('prepcaddy', [1.85, top, -3.3], -0.08)
  add(caddy, box(1.05, 0.34, 0.8, 0.03), woodDark, [0, 0.18, 0])
  add(caddy, box(1.13, 0.07, 0.88, 0.02), wood, [0, 0.39, 0])
  const drawers = [0.42, 0.3, 0.2].map((w, i) => add(caddy, box(w - 0.02, 0.25, 0.7, 0.03), black, [[-0.28, 0.1, 0.37][i], 0.18, 0.1]))
  updates.push((t) => drawers.forEach((d, i) => (d.position.z = 0.17 + 0.13 * (1 + Math.sin(t * 0.7 - i * 0.8)))))

  // Steerable needle bending through gel
  const needle = thing('steerable-needle', [-4.35, top, -1.35])
  add(needle, box(0.85, 0.05, 1.15, 0.02), white, [0, 0.03, 0])
  const gel = new THREE.MeshPhysicalMaterial({ color: '#bfe3ea', transparent: true, opacity: 0.42, roughness: 0.12, clearcoat: 1 })
  const block = add(needle, box(0.66, 0.42, 0.9, 0.05), gel, [0, 0.27, 0])
  block.castShadow = false
  const bend = new THREE.CatmullRomCurve3(
    [[0, 0.3, 0.95], [0, 0.3, 0.45], [0.02, 0.3, 0.1], [0.12, 0.33, -0.15], [0.26, 0.38, -0.32]].map((p) => new THREE.Vector3(...(p as Vec)))
  )
  const needleTube = new THREE.TubeGeometry(bend, 60, 0.02, 10)
  const shaft = add(needle, needleTube, mat(color.red, 0.4))
  const indexCount = needleTube.index!.count
  updates.push((t) => {
    const reach = 0.5 + 0.5 * (0.5 - 0.5 * Math.cos(t * 0.6))
    shaft.geometry.setDrawRange(0, Math.floor((indexCount * reach) / 60) * 60)
  })
  add(needle, box(0.24, 0.3, 0.24), steel, [0, 0.2, 0.98])

  // The launcher, sweeping for a target
  const launcher = thing('autonomous-turret', [-4.35, top, 0.2])
  add(launcher, rod(0.3, 0.12, 0.36), black, [0, 0.06, 0])
  const pan = group(launcher, [0, 0.12, 0])
  ;[-1, 1].forEach((s) => add(pan, box(0.07, 0.52, 0.34, 0.03), mat('#6b7076', 0.6), [0, 0.28, s * 0.2]))
  const tilt = group(pan, [0, 0.42, 0])
  add(tilt, box(0.62, 0.3, 0.27, 0.06), mat('#6b7076', 0.6), [0.05, 0, 0])
  add(tilt, rod(0.075, 0.42), black, [0.53, 0.03, 0], [0, 0, Math.PI / 2])
  add(tilt, rod(0.078, 0.07), mat(color.orange), [0.74, 0.03, 0], [0, 0, Math.PI / 2])
  add(tilt, box(0.2, 0.14, 0.18, 0.03), black, [0.1, 0.22, 0])
  updates.push((t) => {
    pan.rotation.y = -0.45 + Math.sin(t * 0.55) * 0.55
    tilt.rotation.z = Math.sin(t * 0.8) * 0.12
  })

  // Squat rack: the gym tracking prototypes
  const rack = thing('irix', [-4.05, 0, 2.75], 0)
  ;[-1, 1].forEach((s) => {
    add(rack, box(0.13, 2.6, 0.13, 0.03), black, [0, 1.3, s * 0.62])
    add(rack, box(1.1, 0.12, 0.13, 0.03), black, [0.15, 0.08, s * 0.62])
    add(rack, box(0.24, 0.07, 0.13, 0.02), steel, [0.14, 1.5, s * 0.62])
  })
  add(rack, box(0.12, 0.12, 1.36, 0.03), black, [0, 2.58, 0])
  const bar = group(rack, [0.17, 1.6, 0])
  add(bar, rod(0.032, 2.5), mat('#c4c9ce', 0.3, 0.8), [0, 0, 0], [Math.PI / 2, 0, 0])
  ;[-1, 1].forEach((s) => {
    add(bar, rod(0.41, 0.1), mat(color.green, 0.6), [0, 0, s * 0.89], [Math.PI / 2, 0, 0])
    add(bar, rod(0.33, 0.08), mat(color.blue, 0.6), [0, 0, s * 0.99], [Math.PI / 2, 0, 0])
  })

  // Solar lighting tower
  const tower = thing('apollo-x-etower', [4.1, 0, -3.05], 0.4)
  add(tower, box(0.44, 0.95, 0.44, 0.06), black, [0, 0.55, 0])
  add(tower, rod(0.085, 1.6), steel, [0, 1.75, 0])
  add(tower, rod(0.055, 1.4), mat('#9aa0a6', 0.35, 0.6), [0, 3.1, 0])
  const lamp = new THREE.MeshStandardMaterial({ color: '#fff3cf', emissive: '#ffdf90', emissiveIntensity: 1.2 })
  ;[0, 1, 2, 3].forEach((i) => {
    const arm = group(tower, [0, 0, 0], (i * Math.PI) / 2)
    add(arm, box(0.95, 0.05, 0.4, 0.02), mat(color.solar, 0.3, 0.3), [0.72, 0.12, 0])
    ;[0.45, 0.72, 0.99].forEach((x) => add(arm, box(0.015, 0.055, 0.38, 0.005), white, [x, 0.123, 0]))
    add(arm, box(0.34, 0.05, 0.05, 0.01), steel, [0.18, 3.75, 0])
    add(arm, box(0.24, 0.1, 0.3, 0.03), black, [0.4, 3.75, 0])
    add(arm, box(0.2, 0.03, 0.26, 0.01), lamp, [0.4, 3.69, 0])
  })

  // Track: two white lines and yellow lane tape, as in the class course
  const centre = new THREE.Vector3(1.15, 0.035, 1.1)
  const [rx, rz] = [3.05, 2.2]
  const oval = (scale: number, y: number) =>
    new THREE.CatmullRomCurve3(
      Array.from({ length: 48 }, (_, i) => {
        const a = (i / 48) * Math.PI * 2
        const pinch = 1 + 0.07 * Math.cos(2 * a) - 0.05 * Math.cos(3 * a)
        return new THREE.Vector3(centre.x + Math.cos(a) * (rx + scale) * pinch, y, centre.z + Math.sin(a) * (rz + scale) * pinch)
      }),
      true
    )
  const ribbon = (curve: THREE.CatmullRomCurve3, width: number, from = 0, to = 1, steps = 160, shift = 0) => {
    const positions: number[] = []
    const index: number[] = []
    for (let i = 0; i <= steps; i++) {
      const u = (from + ((to - from) * i) / steps) % 1
      const p = curve.getPointAt(u)
      const d = curve.getTangentAt(u)
      const out = new THREE.Vector3(-d.z, 0, d.x)
      p.addScaledVector(out, shift)
      const side = out.multiplyScalar(width / 2)
      positions.push(p.x + side.x, p.y, p.z + side.z, p.x - side.x, p.y, p.z - side.z)
      if (i < steps) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    g.setIndex(index)
    g.computeVertexNormals()
    return g
  }
  const flat = (geometry: THREE.BufferGeometry, c: string) => {
    const m = mat(c, 0.95)
    m.side = THREE.DoubleSide
    add(scene, geometry, m).castShadow = false
  }
  const lane = oval(0, 0.05)
  flat(ribbon(oval(0, 0.038), 1.12), '#6b6862')
  ;[-0.55, 0.55].forEach((shift) => flat(ribbon(oval(0, 0.046), 0.08, 0, 1, 160, shift), '#ffffff'))
  for (let i = 0; i < 24; i++) flat(ribbon(lane, 0.075, i / 24, (i + 0.5) / 24, 6), color.tape)

  // The RC car
  const car = thing('autonomous-car', [0, 0, 0])
  add(car, box(0.86, 0.1, 0.4, 0.04), black, [0, 0.2, 0])
  add(car, box(0.34, 0.17, 0.3, 0.03), mat('#aeb4ba', 0.5), [-0.12, 0.34, 0])
  add(car, rod(0.022, 0.42), steel, [0.24, 0.45, 0])
  add(car, box(0.1, 0.11, 0.28, 0.03), mat(color.blue), [0.26, 0.67, 0])
  add(car, rod(0.1, 0.05), white, [-0.34, 0.5, 0])
  add(car, rod(0.018, 0.26), steel, [-0.34, 0.36, 0])
  const wheels = [-1, 1].flatMap((x) =>
    [-1, 1].map((z) => {
      const hub = group(car, [x * 0.29, 0.16, z * 0.25])
      add(hub, rod(0.16, 0.13), mat('#1b1c1e', 0.9), [0, 0, 0], [Math.PI / 2, 0, 0])
      add(hub, box(0.17, 0.05, 0.14, 0.01), tape)
      return hub
    })
  )
  // Nitro: two flames at the back, and smoke that stays where the car left it
  const fire = ['#ff8a3c', '#ffe28a'].map((c, i) => {
    const flame = group(car, [-0.42, 0.22, 0])
    const cone = add(flame, new THREE.ConeGeometry(0.15 - i * 0.06, 0.8 - i * 0.3, 18), new THREE.MeshBasicMaterial({ color: c, toneMapped: false }), [-0.4 + i * 0.15, i * 0.02, 0], [0, 0, Math.PI / 2])
    cone.castShadow = cone.receiveShadow = false
    return flame
  })
  const PUFFS = 16
  const GAP = 0.016
  const smoke = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.2, 14, 10),
    new THREE.MeshBasicMaterial({ color: '#f3efe7', transparent: true, opacity: 0.55, depthWrite: false }),
    PUFFS
  )
  smoke.frustumCulled = false
  smoke.raycast = () => {}
  scene.add(smoke)
  const puffAt = new THREE.Matrix4()
  const driveCar = (t: number, boost: number) => {
    const along = 0.12 + t / 15
    const u = along % 1
    const p = lane.getPointAt(u)
    const d = lane.getTangentAt(u)
    car.position.x = p.x
    car.position.z = p.z
    // At full speed the tail hangs out and the nose lifts
    car.rotation.set(0, Math.atan2(-d.z, d.x) - boost * 0.3, boost * 0.09)
    wheels.forEach((w) => (w.rotation.z = -t * 7))
    fire.forEach((f, i) => f.scale.set(Math.max(0.001, boost * (0.85 + 0.3 * Math.sin(t * 9 + i * 2))), boost || 0.001, boost || 0.001))
    smoke.visible = boost > 0.02
    const newest = Math.floor(along / GAP)
    for (let i = 0; i < PUFFS; i++) {
      const spot = (newest - i) * GAP
      const age = (along - spot) / (PUFFS * GAP)
      const size = boost * Math.min(1, age * 6) * (1 - age) * (0.8 + age)
      const at = lane.getPointAt(((spot - 0.025) % 1 + 1) % 1)
      smoke.setMatrixAt(i, puffAt.makeScale(size, size, size).setPosition(at.x, 0.16 + age * 0.35, at.z))
    }
    smoke.instanceMatrix.needsUpdate = true
  }

  // Robot arm, tracing its figure-eight
  const robot = thing('robot-sim-test-harness', [centre.x - 0.1, 0, centre.z - 0.1], -Math.PI / 4)
  add(robot, box(2.5, 0.5, 1.75, 0.08), mat('#e9e5dc'), [0.35, 0.28, 0])
  const deck = 0.535
  const path = (a: number) => new THREE.Vector3(1.02 + 0.3 * Math.sin(2 * a), deck + 0.02, 0.6 * Math.sin(a))
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 10, 8), mat(color.orange, 0.6), 110)
  dots.frustumCulled = false
  robot.add(dots)
  const shell = mat('#fbfaf8', 0.35)
  const joint = mat('#54595f', 0.5)
  const [upper, fore, hand] = [1.0, 0.95, 0.34]
  add(robot, rod(0.27, 0.1, 0.32), joint, [-0.45, 0.58, 0])
  const yaw = group(robot, [-0.45, 0.6, 0])
  add(yaw, rod(0.2, 0.45, 0.24), shell, [0, 0.22, 0])
  const shoulder = group(yaw, [0, 0.55, 0])
  const link = (parent: THREE.Object3D, length: number, r: number) => {
    add(parent, rod(r * 1.28, r * 2.7), joint, [0, 0, 0], [Math.PI / 2, 0, 0])
    add(parent, new THREE.CapsuleGeometry(r, length - r, 10, 24), shell, [length / 2, 0, 0], [0, 0, Math.PI / 2])
  }
  link(shoulder, upper, 0.155)
  const elbow = group(shoulder, [upper, 0, 0])
  link(elbow, fore, 0.125)
  const wrist = group(elbow, [fore, 0, 0])
  add(wrist, rod(0.13, 0.3), joint, [0, 0, 0], [Math.PI / 2, 0, 0])
  add(wrist, rod(0.095, hand - 0.12), shell, [0, -hand / 2 + 0.03, 0])
  add(wrist, new THREE.ConeGeometry(0.05, 0.14, 20), mat(color.orange), [0, -hand + 0.05, 0], [Math.PI, 0, 0])
  const dotAt = new THREE.Matrix4()
  updates.push((t) => {
    const a = t * 0.9
    const tip = path(a)
    const [x, z] = [tip.x + 0.45, tip.z]
    yaw.rotation.y = Math.atan2(-z, x)
    const reach = Math.hypot(x, z)
    const rise = tip.y + hand - 1.15
    const span = Math.min(Math.hypot(reach, rise), upper + fore - 0.01)
    const inner = Math.acos((upper ** 2 + span ** 2 - fore ** 2) / (2 * upper * span))
    const bendAngle = Math.acos((upper ** 2 + fore ** 2 - span ** 2) / (2 * upper * fore))
    shoulder.rotation.z = Math.atan2(rise, reach) + inner
    elbow.rotation.z = bendAngle - Math.PI
    wrist.rotation.z = -(shoulder.rotation.z + elbow.rotation.z)
    for (let i = 0; i < 110; i++) {
      const p = path(a - i * 0.052)
      const s = 1 - (i / 110) ** 2 * 0.85
      dots.setMatrixAt(i, dotAt.makeScale(s, s * 0.5, s).setPosition(p))
    }
    dots.instanceMatrix.needsUpdate = true
  })

  // A plant, beside the bench
  const plant = group(scene, [2.95, 0, -3.65])
  add(plant, rod(0.27, 0.42, 0.2), mat(color.white), [0, 0.24, 0])
  for (let i = 0; i < 9; i++) {
    const leaf = add(plant, new THREE.SphereGeometry(0.2, 14, 10), mat(i % 2 ? '#55795c' : '#44684c'), [
      Math.cos(i * 2.4) * 0.17,
      0.6 + (i % 4) * 0.13,
      Math.sin(i * 2.4) * 0.17,
    ])
    leaf.scale.set(0.7, 1.25, 0.7)
  }

  things.forEach((g, slug) => g.traverse((o) => (o.userData.slug = slug)))
  board.traverse((o) => (o.userData.slug = BOARD))

  return {
    scene,
    things,
    board,
    update: (t, drive, boost) => {
      updates.forEach((u) => u(t))
      driveCar(drive, boost)
    },
    dispose: () =>
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return
        o.geometry.dispose()
        ;[o.material].flat().forEach((m: THREE.MeshBasicMaterial) => {
          m.map?.dispose()
          m.dispose()
        })
      }),
  }
}
