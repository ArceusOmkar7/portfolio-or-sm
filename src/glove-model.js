// Cadence's glove and paddle (from the project's own recorder/src/hand.ts), redrawn in the site's toon style.
// The model is a LEFT hand (thumb on +x); mirror it for a right hand. Units: metres.
import { THREE, toon, inked, roundedShape } from "./three-kit.js"
const D2R = Math.PI / 180
const JOINT = { finger: { mcp: 85, pip: 100, dip: 0.67 }, thumb: { yaw: [38, -20], pitch: [10, 40], mcp: 55, ip: 70 } }

function limb(len, r0, r1) {
  const g = new THREE.CylinderGeometry(r1, r0, len, 18, 1)
  g.rotateX(-Math.PI / 2)
  g.translate(0, 0, -len / 2)
  return g
}
export function buildHand() {
  const M = { glove: toon(0x4a5568), box: toon(0x23262e), strip: toon(0xffd447), cuff: toon(0x2e333d), cable: toon(0x23262e), led: new THREE.MeshBasicMaterial({ color: 0x37d67a }) }
  const root = new THREE.Group(), model = new THREE.Group()
  root.add(model)
  const slab = new THREE.ExtrudeGeometry(roundedShape(0.074, 0.084, 0.014), { depth: 0.014, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 3, curveSegments: 8 })
  slab.rotateX(-Math.PI / 2)
  slab.center()
  model.add(inked(slab, M.glove))
  const chain = (parent, lens, r, strips) => {
    const js = []
    let p = parent
    lens.forEach((L, i) => {
      const j = new THREE.Group()
      if (i > 0) j.position.z = -lens[i - 1]
      p.add(j)
      js.push(j)
      const r0 = r * (1 - 0.07 * i)
      j.add(inked(limb(L, r0, r * (1 - 0.07 * (i + 1))), M.glove))
      j.add(inked(new THREE.SphereGeometry(r0 * 1.02, 18, 14), M.glove))
      if (strips && i < 2) {
        const s = new THREE.Mesh(new THREE.BoxGeometry(0.0072, 0.003, L * 0.92), M.strip)
        s.position.set(0, r0 + 0.0006, -L / 2)
        j.add(s)
      }
      p = j
    })
    const tip = inked(new THREE.SphereGeometry(r * (1 - 0.07 * lens.length), 18, 14), M.glove)
    tip.position.z = -lens[lens.length - 1]
    p.add(tip)
    return js
  }
  const fingers = [
    { x: 0.028, z: -0.044, l: [0.04, 0.023, 0.018], r: 0.0088, s: 5 },
    { x: 0.0095, z: -0.047, l: [0.044, 0.027, 0.019], r: 0.009, s: 1 },
    { x: -0.0095, z: -0.045, l: [0.041, 0.025, 0.018], r: 0.0086, s: -3 },
    { x: -0.027, z: -0.04, l: [0.032, 0.019, 0.016], r: 0.0075, s: -8 },
  ].map((d) => {
    const g = new THREE.Group()
    g.position.set(d.x, 0.002, d.z)
    g.rotation.y = -d.s * D2R
    model.add(g)
    return chain(g, d.l, d.r, true)
  })
  const thumbRoot = new THREE.Group()
  thumbRoot.position.set(0.037, -0.004, 0.014)
  thumbRoot.rotation.order = "YXZ"
  model.add(thumbRoot)
  const thumb = chain(thumbRoot, [0.04, 0.031, 0.025], 0.0105, false)
  const hb = inked(new THREE.BoxGeometry(0.046, 0.014, 0.036), M.box)
  hb.position.set(0, 0.019, -0.004)
  model.add(hb)
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.0034, 12, 10), M.led)
  led.position.set(0.014, 0.027, -0.004)
  model.add(led)
  const cuff = inked(new THREE.CylinderGeometry(0.033, 0.033, 0.07, 28), M.cuff)
  cuff.rotation.x = Math.PI / 2
  cuff.scale.set(1, 1, 0.72)
  cuff.position.set(0, 0, 0.082)
  model.add(cuff)
  const fb = inked(new THREE.BoxGeometry(0.044, 0.014, 0.042), M.box)
  fb.position.set(0, 0.033, 0.085)
  model.add(fb)
  model.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.021, 0.014), new THREE.Vector3(0, 0.03, 0.036), new THREE.Vector3(0, 0.033, 0.058)]), 16, 0.003, 8), M.cable))
  return { root, model, fingers, thumbRoot, thumb, led }
}

/** Shakehand paddle: handle centre at the origin, blade towards -z, red face +x, black face -x. */
const BLADE = 0.135
function buildPaddle() {
  const g = new THREE.Group()
  const wood = toon(0xe0b277)
  const blade = (depth, rx, ry) => {
    const s = new THREE.Shape()
    s.absellipse(0, 0, rx, ry, 0, Math.PI * 2, false, 0)
    const e = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 40 })
    e.rotateY(Math.PI / 2)
    e.translate(-depth / 2, 0, 0)
    return e
  }
  const add = (mesh, x, z) => { mesh.position.set(x, 0, z); g.add(mesh) }
  add(inked(blade(0.0104, 0.079, 0.074), wood), 0, -BLADE)
  add(new THREE.Mesh(blade(0.0024, 0.0765, 0.0715), toon(0xf0483e)), 0.0052, -BLADE)
  add(new THREE.Mesh(blade(0.0024, 0.0765, 0.0715), toon(0x2b2d36)), -0.0052, -BLADE)
  const handle = inked(new THREE.CylinderGeometry(0.0118, 0.0145, 0.112, 20), wood)
  handle.rotation.x = Math.PI / 2
  g.add(handle)
  return g
}
const GRIP_AXIS = new THREE.Vector3(0.8, 0, -0.6)
const PADDLE_POS = new THREE.Vector3(0, -0.032, 0).addScaledVector(GRIP_AXIS, 0.012) // far enough out that the index finger clears the blade
export const PADDLE_CENTER = PADDLE_POS.clone().addScaledVector(GRIP_AXIS, BLADE)
function attachPaddle(model, paddle) {
  const zb = GRIP_AXIS.clone().negate(), xb = new THREE.Vector3(0, 1, 0), yb = new THREE.Vector3().crossVectors(zb, xb)
  paddle.position.copy(PADDLE_POS)
  paddle.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xb, yb, zb))
  model.add(paddle)
}
const GRIP = [0.12, 0.65, 0.78, 0.84, 0.86] // thumb along the face, the other fingers round the handle
function applyCurl(h, curl) {
  const f = JOINT.finger, t = JOINT.thumb
  h.fingers.forEach((j, i) => {
    const c = curl[i + 1]
    j[0].rotation.x = -f.mcp * c * D2R
    j[1].rotation.x = -f.pip * c * D2R
    j[2].rotation.x = -f.pip * c * f.dip * D2R
  })
  const c = curl[0]
  h.thumbRoot.rotation.y = -(t.yaw[0] + (t.yaw[1] - t.yaw[0]) * c) * D2R
  h.thumbRoot.rotation.x = -(t.pitch[0] + (t.pitch[1] - t.pitch[0]) * c) * D2R
  h.thumb[1].rotation.x = -t.mcp * c * D2R
  h.thumb[2].rotation.x = -t.ip * c * D2R
}
/** The shakehand grip: fingers round the handle, thumb flat on the red face (the plain curl would push it through the blade). */
export function holdPaddle(h) {
  attachPaddle(h.model, buildPaddle())
  applyCurl(h, GRIP)
  h.thumbRoot.rotation.x = -12 * D2R
  h.thumb[1].rotation.x = 8 * D2R
  h.thumb[2].rotation.x = 0
}
/** Sensor world frame (X forward, Y left, Z up), roll/pitch/yaw in radians, as a three.js quaternion. */
export function sensorQuat(roll, pitch, yaw, out) {
  const cr = Math.cos(roll / 2), sr = Math.sin(roll / 2), cp = Math.cos(pitch / 2), sp = Math.sin(pitch / 2), cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2)
  const w = cr * cp * cy + sr * sp * sy, x = sr * cp * cy - cr * sp * sy, y = cr * sp * cy + sr * cp * sy, z = cr * cp * sy - sr * sp * cy
  return out.set(-y, z, -x, w)
}
