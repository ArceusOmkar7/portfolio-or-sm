// Shared 3D look: flat toon shading plus a thick ink outline, so the objects match the cards' black borders.
import * as THREE from "./vendor/three.js"
export { THREE }

export const INK = 0x17181e
const steps = new THREE.DataTexture(new Uint8Array([150, 215, 255]), 3, 1, THREE.RedFormat)
steps.minFilter = steps.magFilter = THREE.NearestFilter
steps.needsUpdate = true
export const toon = (color, extra) => new THREE.MeshToonMaterial({ color, gradientMap: steps, ...extra })

// The outline is the same shape drawn inside out, pushed along its normals by a constant width on screen.
const outline = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide })
outline.onBeforeCompile = (s) => {
  s.uniforms.uInk = inkWidth
  s.vertexShader = "uniform float uInk;\n" + s.vertexShader.replace(
    "#include <project_vertex>",
    `#include <project_vertex>
    vec3 nrm = normal;
    #ifdef USE_INSTANCING
      nrm = mat3(instanceMatrix) * nrm;
    #endif
    vec4 np = projectionMatrix * modelViewMatrix * vec4(nrm, 0.0);
    gl_Position.xy += normalize(np.xy + 1e-6) * uInk * gl_Position.w * vec2(projectionMatrix[0][0] / projectionMatrix[1][1], 1.0);`
  )
}
export const inkWidth = { value: 0.012 }
/** Hard-edged shapes have split normals, which would tear the outline apart at the corners: average them per position. */
function hull(geometry) {
  const pos = geometry.attributes.position, nor = geometry.attributes.normal, sums = new Map(), keys = []
  for (let i = 0; i < pos.count; i++) {
    const k = [pos.getX(i), pos.getY(i), pos.getZ(i)].map((v) => Math.round(v * 1e5)).join()
    keys.push(k)
    const s = sums.get(k) || sums.set(k, [0, 0, 0]).get(k)
    s[0] += nor.getX(i); s[1] += nor.getY(i); s[2] += nor.getZ(i)
  }
  const out = new Float32Array(pos.count * 3)
  keys.forEach((k, i) => { const s = sums.get(k), l = Math.hypot(...s) || 1; out.set([s[0] / l, s[1] / l, s[2] / l], i * 3) })
  const g = new THREE.BufferGeometry()
  g.setAttribute("position", pos)
  g.setAttribute("normal", new THREE.BufferAttribute(out, 3))
  if (geometry.index) g.setIndex(geometry.index)
  return g
}
export function inked(geometry, material) {
  const m = new THREE.Mesh(geometry, material)
  m.add(new THREE.Mesh(hull(geometry), outline))
  return m
}
export const outlineMaterial = outline

export function roundedShape(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r)
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r)
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y)
  return s
}

/** A transparent canvas with lights and a loop that only runs while it is on screen and the tab is visible. */
export class Stage {
  constructor(host, { fov = 30, z = 10, onFrame }) {
    this.host = host
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" })
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    this.canvas = this.renderer.domElement
    this.canvas.setAttribute("aria-hidden", "true")
    host.append(this.canvas)
    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(fov, 1, 0.01, 100)
    this.camera.position.z = z
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xdfe2ea, 1.45))
    const key = new THREE.DirectionalLight(0xffffff, 1.75)
    key.position.set(-3, 5, 6)
    this.scene.add(key)
    this.onFrame = onFrame
    this.onResize = () => {}
    this.time = 0
    this.near = false
    this.lost = false
    const loop = (now) => {
      this.raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - this.last) / 1000)
      this.last = now
      this.time += dt
      this.onFrame(dt, this.time)
      this.renderer.render(this.scene, this.camera)
    }
    this.sync = () => {
      const run = this.near && !document.hidden && !this.lost && !this.frozen
      if (run && !this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame(loop) }
      if (!run && this.raf) { cancelAnimationFrame(this.raf); this.raf = 0 }
    }
    new IntersectionObserver(([e]) => { this.near = e.isIntersecting; this.sync() }, { rootMargin: "80px" }).observe(host)
    document.addEventListener("visibilitychange", this.sync)
    this.canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.lost = true; this.sync(); host.classList.remove("ready") })
    this.canvas.addEventListener("webglcontextrestored", () => { this.lost = false; this.sync(); host.classList.add("ready") })
    new ResizeObserver(() => this.resize()).observe(host)
    this.resize()
  }
  resize() {
    const w = this.host.clientWidth, h = this.host.clientHeight
    if (!w || !h) return
    this.w = w; this.h = h
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    inkWidth.value = 5 / h // about 2.5 CSS px whatever the canvas size
    this.onResize()
    this.draw()
  }
  /** One still frame (reduced motion, or right after a resize so the canvas never flashes empty). */
  draw() { this.onFrame(0, this.time); this.renderer.render(this.scene, this.camera) }
  /** World units per CSS pixel at the z = 0 plane. */
  get unit() { return (2 * Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.position.z) / this.h }
}
