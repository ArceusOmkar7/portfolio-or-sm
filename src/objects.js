// The hero's four objects. Each returns { root, tick(dt, t), enter?(tl, at) } and is about 2 units tall.
import { THREE, toon, inked, outlineMaterial, roundedShape, INK } from "./three-kit.js"
import { buildHand, buildPaddle, attachPaddle, applyCurl, GRIP } from "./glove-model.js"

const COLOURS = [0xfbfbf8, 0x8ee3c2, 0xc5b8ff, 0xff9e8a, 0x8ccbff]

/* ---------- "omkar" letter tiles, stacked like a loose hand of cards ---------- */
export function letterTiles() {
  const root = new THREE.Group()
  const geo = new THREE.ExtrudeGeometry(roundedShape(0.86, 1.06, 0.17), { depth: 0.2, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3, curveSegments: 8 })
  geo.center()
  const spots = [[-0.82, 0.62, 0.1, 0.24], [0.3, 0.86, -0.25, -0.12], [-0.12, -0.12, 0.42, 0.1], [0.94, -0.02, 0.02, -0.26], [-0.62, -0.92, -0.1, -0.16]]
  const tiles = [..."omkar"].map((letter, i) => {
    const c = document.createElement("canvas")
    c.width = c.height = 256
    const g = c.getContext("2d")
    g.fillStyle = "#17181e"
    g.font = '800 250px "Bricolage Grotesque", system-ui, sans-serif'
    g.textAlign = "center"
    g.textBaseline = "alphabetic"
    g.fillText(letter, 128, letter === "k" ? 212 : 190)
    const map = new THREE.CanvasTexture(c)
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = 4
    const body = inked(geo, toon(COLOURS[i]))
    for (const side of [1, -1]) {
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map, transparent: true }))
      face.position.z = side * 0.128
      if (side < 0) face.rotation.y = Math.PI
      body.add(face)
    }
    const [x, y, z, r] = spots[i]
    body.position.set(x, y, z)
    body.rotation.z = r
    body.userData = { x, y, z, r }
    root.add(body)
    return body
  })
  return {
    root,
    tick(dt, t) {
      tiles.forEach((b, i) => {
        const u = b.userData
        b.position.y = u.y + 0.05 * Math.sin(t * 1.1 + i * 1.7)
        b.rotation.z = u.r + 0.05 * Math.sin(t * 0.8 + i * 2.1)
        b.rotation.x = 0.1 * Math.sin(t * 0.7 + i)
        b.rotation.y = 0.16 * Math.sin(t * 0.6 + i * 1.3)
      })
    },
    // The tiles arrive scattered and gather, instead of spinning in as one lump.
    enter(tl, at) {
      tiles.forEach((b, i) => {
        const u = b.userData
        tl.fromTo(b.position, { x: u.x * 3.2, z: u.z + 2.5 }, { x: u.x, z: u.z, duration: 1.3, ease: "expo.out" }, at + i * 0.06)
        tl.fromTo(b.scale, { x: 0.01, y: 0.01, z: 0.01 }, { x: 1, y: 1, z: 1, duration: 0.7, ease: "back.out(1.6)" }, at + i * 0.06)
      })
    },
  }
}

/* ---------- Football: a truncated icosahedron painted onto a sphere ---------- */
export function football() {
  const root = new THREE.Group()
  const phi = (1 + Math.sqrt(5)) / 2
  const n = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l) }
  const pent = [], hex = []
  for (const a of [-1, 1]) for (const b of [-phi, phi]) pent.push(n([0, a, b]), n([a, b, 0]), n([b, 0, a]))
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) hex.push(n([a, b, c]))
  for (const a of [-1 / phi, 1 / phi]) for (const b of [-phi, phi]) hex.push(n([0, a, b]), n([a, b, 0]), n([b, 0, a]))
  const faces = [...pent.map((p) => [...p, 2.32744, 1]), ...hex.map((p) => [...p, 2.26728, 0])]
  const W = 1024, H = 512, c = document.createElement("canvas")
  c.width = W; c.height = H
  const g = c.getContext("2d"), img = g.createImageData(W, H)
  for (let y = 0; y < H; y++) {
    const th = ((y + 0.5) / H) * Math.PI, st = Math.sin(th), ct = Math.cos(th)
    for (let x = 0; x < W; x++) {
      const ph = ((x + 0.5) / W) * Math.PI * 2, dx = -Math.cos(ph) * st, dz = Math.sin(ph) * st
      let a = 0, b = 0, black = 0
      for (const f of faces) {
        const v = (dx * f[0] + ct * f[1] + dz * f[2]) / f[3]
        if (v > a) { b = a; a = v; black = f[4] } else if (v > b) b = v
      }
      const seam = a - b < 0.0085, o = (y * W + x) * 4
      const col = seam || black ? [23, 24, 30] : [255, 255, 255]
      img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255
    }
  }
  g.putImageData(img, 0, 0)
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  const ball = inked(new THREE.SphereGeometry(1.22, 64, 40), toon(0xffffff, { map }))
  root.add(ball)
  return {
    root,
    tick(dt) { ball.rotation.y += dt * 0.35; ball.rotation.x += dt * 0.12 },
  }
}

/* ---------- Cadence glove holding its paddle ---------- */
export function glove() {
  const root = new THREE.Group()
  const hand = buildHand()
  attachPaddle(hand.model, buildPaddle())
  applyCurl(hand, GRIP)
  hand.model.scale.set(-1, 1, 1) // the model is a left hand; the player is right-handed
  hand.root.scale.setScalar(9.6)
  hand.root.rotation.set(1.4, -0.4, 0.2)
  hand.root.position.set(0.3, -0.75, 0)
  root.add(hand.root)
  return {
    root,
    tick(dt, t) { hand.root.rotation.z = 0.2 + 0.09 * Math.sin(t * 1.3); hand.root.rotation.x = 1.4 + 0.07 * Math.sin(t * 0.9) },
  }
}

/* ---------- Chlorella cells: round, green, each with a darker cup inside ---------- */
export function cells() {
  const root = new THREE.Group()
  const COUNT = 34
  const geo = new THREE.SphereGeometry(1, 28, 20)
  const skin = new THREE.InstancedMesh(geo, toon(0xffffff), COUNT)
  const ink = new THREE.InstancedMesh(geo, outlineMaterial, COUNT)
  const dot = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), toon(0x1f7a4d), COUNT)
  skin.frustumCulled = ink.frustumCulled = dot.frustumCulled = false
  let seed = 11
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const list = []
  for (let guard = 0; list.length < COUNT && guard < 9000; guard++) {
    const r = 0.17 + rnd() ** 2 * 0.34, d = Math.pow(rnd(), 0.6) * 1.35, a = rnd() * 6.283, b = Math.acos(2 * rnd() - 1)
    const p = new THREE.Vector3(d * Math.sin(b) * Math.cos(a), d * Math.cos(b) * 0.92, d * Math.sin(b) * Math.sin(a) * 0.6)
    if (list.every((o) => o.p.distanceTo(p) > (o.r + r) * 0.84)) list.push({ p, r, k: rnd() * 6.283, d })
  }
  const greens = [0x5cc774, 0x7ed68a, 0x49b566, 0x9be08f, 0x3fa85f]
  list.forEach((o, i) => skin.setColorAt(i, new THREE.Color(greens[i % 5])))
  root.add(ink, skin, dot)
  const m = new THREE.Object3D(), grow = { v: 1 }
  return {
    root,
    tick(dt, t) {
      for (let i = 0; i < COUNT; i++) {
        const o = list[i]
        if (!o) { m.scale.setScalar(0); m.updateMatrix(); for (const x of [skin, ink, dot]) x.setMatrixAt(i, m.matrix); continue }
        const g = Math.min(1, Math.max(0, grow.v * 1.6 - (i / COUNT) * 0.6)), w = 1 + 0.035 * Math.sin(t * 2 + o.k)
        m.position.copy(o.p).multiplyScalar(g * (1 + 0.025 * Math.sin(t * 1.1 + o.k)))
        m.rotation.set(o.k, o.k * 2 + t * 0.2, 0)
        m.scale.set(o.r * g * w, (o.r * g) / w, o.r * g)
        m.updateMatrix(); skin.setMatrixAt(i, m.matrix); ink.setMatrixAt(i, m.matrix)
        m.position.x += o.r * 0.25 * Math.cos(o.k); m.position.y += o.r * 0.25 * Math.sin(o.k); m.position.z += o.r * 0.62
        m.scale.multiplyScalar(0.42)
        m.updateMatrix(); dot.setMatrixAt(i, m.matrix)
      }
      skin.instanceMatrix.needsUpdate = ink.instanceMatrix.needsUpdate = dot.instanceMatrix.needsUpdate = true
    },
    // Cells multiply outwards from one in the middle.
    enter(tl, at) { tl.fromTo(grow, { v: 0 }, { v: 1, duration: 1.7, ease: "expo.out" }, at) },
  }
}
