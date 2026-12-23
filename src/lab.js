// Cadence: replays recorded strokes on the 3D glove and classifies them on the visitor's device.
// Orientation: starts at the recorded roll and pitch and then follows the gyroscope (checked against the recorded tilt over
// all 39 strokes: the worst moment of a typical stroke is about 4 degrees off). Arm position is not measured by the glove, so the
// hand simply swings on an invisible forearm. The model never saw these recording sets (see stroke-model.js).
import { THREE, Stage } from "./three-kit.js"
import { buildHand, buildPaddle, attachPaddle, applyCurl, sensorQuat, GRIP, PADDLE_CENTER } from "./glove-model.js"
import { loadStrokes, FS, PK, POST_MS } from "./stroke-model.js"
import { calm, whenSeen } from "./motion.js"

const NAMES = { forehand_drive: "Forehand", backhand_drive: "Backhand", smash: "Smash", push: "Push", none: "No stroke" }
const D2R = Math.PI / 180, DECIDE = PK + (POST_MS * FS) / 1000, TRAIL = 46

export async function startLab(el) {
  const { strokes, classes, classify } = await loadStrokes()
  /* ---------- Every stroke is classified here, now ---------- */
  const t0 = performance.now()
  for (const s of strokes) { s.p = classify(s); s.guess = classes[s.p.indexOf(Math.max(...s.p))]; s.ok = s.guess === s.label }
  const each = (performance.now() - t0) / strokes.length

  const picks = el.querySelector(".lab-picks"), verdict = el.querySelector(".lab-verdict"), speedBtn = el.querySelector(".lab-speed")
  const trace = el.querySelector(".lab-trace"), g = trace.getContext("2d")
  const bars = Object.fromEntries([...el.querySelectorAll(".lab-bars li")].map((li) => [li.dataset.k, li]))
  strokes.forEach((s) => {
    const b = document.createElement("button")
    b.type = "button"
    b.textContent = s.ok ? "✓" : "✗"
    b.className = s.ok ? "" : "miss"
    b.setAttribute("aria-pressed", "false")
    b.setAttribute("aria-label", `Play ${NAMES[s.label].toLowerCase()} stroke, model said ${NAMES[s.guess].toLowerCase()}`)
    b.addEventListener("click", () => {
      play(s)
      // On a phone the squares and the glove don't fit on one screen: go to the glove.
      const v = el.querySelector(".lab-view"), top = v.getBoundingClientRect().top
      if (top > innerHeight * 0.55) v.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" })
    })
    s.button = b
    el.querySelector(`[data-label="${s.label}"] .lab-cells`).append(b)
  })
  const right = strokes.filter((s) => s.ok).length
  el.querySelector(".lab-score").textContent = `${right} of ${strokes.length} right, worked out on your device in about ${each < 0.95 ? "a millisecond" : `${Math.round(each)} ms`} each.`
  picks.hidden = speedBtn.hidden = false
  el.classList.add("ready")

  /* ---------- Orientation per sample ---------- */
  const quats = (s) => {
    if (s.q) return s.q
    const [gx, gy, gz, , , , roll, pitch] = s.ch
    const q = [sensorQuat(roll[0] * D2R, pitch[0] * D2R, 0, new THREE.Quaternion())], d = new THREE.Quaternion()
    for (let i = 1; i < gx.length; i++) {
      const x = gx[i] + gx[i - 1], y = gy[i] + gy[i - 1], z = gz[i] + gz[i - 1], w = Math.hypot(x, y, z), a = (w / 2) * (D2R / FS), k = w ? Math.sin(a / 2) / w : 0
      q.push(q[i - 1].clone().multiply(d.set(-y * k, z * k, -x * k, Math.cos(a / 2))).normalize()) // sensor axes to three.js, as in sensorQuat
    }
    // Turn the whole stroke so that contact faces away from the viewer, and frame the space the blade moves through.
    const p = blade(q[PK]), turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(p.x, -p.z))
    q.forEach((v) => v.premultiply(turn))
    s.mid = new THREE.Vector3()
    for (let i = 20; i < 150; i += 10) s.mid.add(blade(q[i]))
    s.mid.divideScalar(13).multiplyScalar(0.8)
    return (s.q = q)
  }
  const ELBOW = 0.15
  const blade = (q, out = new THREE.Vector3()) => { out.copy(PADDLE_CENTER); out.x *= -1; out.z -= ELBOW; return out.applyQuaternion(q) }

  let now = null, at = 0, told = false, real = false
  const m = new THREE.Object3D()

  /* ---------- 3D ---------- */
  const host = el.querySelector(".lab-stage")
  let stage = null, scene3d = null
  const inner = new THREE.Group(), eye = new THREE.Vector3(0, 0, -0.2), arm = new THREE.Group(), cur = new THREE.Quaternion(), aim = new THREE.Quaternion(), tip = new THREE.Vector3()
  let trail, pts = []
  const spin = { x: 0, y: 0, tx: 0, ty: 0 }
  try {
    host.classList.add("ready")
    const view = new THREE.Group(), hand = buildHand()
    attachPaddle(hand.model, buildPaddle())
    applyCurl(hand, GRIP)
    hand.model.scale.x = -1
    hand.root.position.set(0, 0, -ELBOW) // the elbow is the pivot
    arm.add(hand.root)
    inner.add(arm)
    view.add(inner)
    trail = new THREE.InstancedMesh(new THREE.SphereGeometry(0.011, 12, 9), new THREE.MeshBasicMaterial({ color: 0xffffff }), TRAIL)
    trail.frustumCulled = false
    inner.add(trail)
    scene3d = view
    stage = new Stage(host, { fov: 30, z: 0.92, onFrame: tick })
    stage.scene.add(view)
    stage.onResize = () => { view.scale.setScalar(Math.min(1, stage.camera.aspect / 1.25)) }
    stage.resize()
    // Looking from behind the player's shoulder; dragging turns the scene.
    let down = null
    host.style.touchAction = "pan-y"
    host.style.cursor = "grab"
    host.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY, spin.tx, spin.ty]; host.setPointerCapture(e.pointerId) })
    host.addEventListener("pointermove", (e) => { if (down) { spin.ty = down[3] + (e.clientX - down[0]) * 0.01; spin.tx = Math.max(-0.9, Math.min(0.9, down[2] + (e.clientY - down[1]) * 0.007)); if (calm) stage.draw() } })
    for (const t of ["pointerup", "pointercancel"]) host.addEventListener(t, () => (down = null))
  } catch (err) {
    console.warn("3D is off:", err)
    el.querySelector(".lab-stage").classList.remove("ready")
    el.classList.add("flat")
    if (stage) stage.frozen = true
    stage = null
  }

  /* ---------- Playback ---------- */
  speedBtn.addEventListener("click", () => {
    real = !real
    speedBtn.textContent = real ? "Real speed" : "Slow motion"
    speedBtn.setAttribute("aria-label", `${speedBtn.textContent}, change playback speed`)
    if (now) play(now)
  })
  speedBtn.setAttribute("aria-label", "Slow motion, change playback speed")

  function play(s) {
    quats(s)
    if (!now) cur.copy(s.q[0])
    now?.button.setAttribute("aria-pressed", "false")
    s.button.setAttribute("aria-pressed", "true")
    now = s
    told = false
    at = -26 // samples: a short beat to move into the starting pose
    pts = []
    verdict.innerHTML = `<small>Playing a ${NAMES[s.label].toLowerCase()}, recorded ${real ? "and shown at full speed" : "at full speed, shown slower"}</small>`
    for (const li of Object.values(bars)) { li.style.setProperty("--p", 0); li.querySelector("em").textContent = "" }
    if (calm || !stage) { at = s.ch[0].length - 1; if (stage) { cur.copy(s.q[PK]); stage.draw() } drawTrace(); tell() }
  }
  function tell() {
    told = true
    const s = now, pct = Math.round(Math.max(...s.p) * 100)
    verdict.innerHTML = `<span>${NAMES[s.guess]}${s.ok ? "" : "?"}</span><small>${s.ok ? `Right, ${pct}% sure` : `Wrong, ${pct}% sure. It was a ${NAMES[s.label].toLowerCase()}.`}</small>`
    classes.forEach((c, i) => { bars[c].style.setProperty("--p", s.p[i].toFixed(3)); bars[c].querySelector("em").textContent = `${Math.round(s.p[i] * 100)}%` })
  }
  function tick(dt, t) {
    const n = now?.ch[0].length ?? 0
    if (now && at < n + 90) {
      at += dt * FS * (real ? 1 : 0.3)
      if (at >= DECIDE && !told) tell()
      if (at < n + 2) drawTrace()
      const q = now.q, i = Math.max(0, Math.min(n - 1, at)), a = Math.floor(i)
      aim.copy(q[a]).slerp(q[Math.min(n - 1, a + 1)], i - a)
      if (at < 0) cur.slerp(aim, 1 - Math.exp(-dt * 9)); else cur.slerp(aim, 1 - Math.exp(-dt * (real ? 90 : 40)))
    } 
    arm.quaternion.copy(cur)
    if (dt) arm.rotateZ(0.01 * Math.sin(t * 1.2))
    const k = dt ? 1 - Math.exp(-dt * 7) : 1
    spin.x += (spin.tx - spin.x) * k; spin.y += (spin.ty - spin.y) * k
    scene3d.rotation.set(0.38 + spin.x, -0.35 + spin.y, 0)
    eye.lerp(now?.mid || eye, dt ? 1 - Math.exp(-dt * 6) : 1)
    inner.position.copy(eye).negate()
    scene3d.position.set(0, -0.06, -0.32 * Math.max(0, 1.5 - host.clientWidth / (host.clientHeight || 1))) // step back on narrow screens
    /* The blade's path, as beads that thin out behind it */
    if (dt && now && at > 0 && at < n) {
      blade(arm.quaternion, tip)
      const last = pts[0]
      if (!last || last.distanceTo(tip) > 0.012) pts.unshift(tip.clone())
      if (pts.length > TRAIL) pts.length = TRAIL
    } else if (dt && at >= n && pts.length && Math.random() < 0.5) pts.pop()
    for (let i = 0; i < TRAIL; i++) { m.position.copy(pts[i] || tip); m.scale.setScalar(pts[i] ? 1 - i / TRAIL : 0); m.updateMatrix(); trail.setMatrixAt(i, m.matrix) }
    trail.instanceMatrix.needsUpdate = true
  }

  /* ---------- Gyro trace ---------- */
  const LINES = [[0, "side", [2, 5]], [1, "tilt", []], [2, "turn", [9, 5]]]
  function drawTrace() {
    const W = trace.clientWidth, H = trace.clientHeight, dpr = Math.min(2, devicePixelRatio)
    if (!W) return
    if (trace.width !== Math.round(W * dpr)) { trace.width = Math.round(W * dpr); trace.height = Math.round(H * dpr) }
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.clearRect(0, 0, W, H)
    const n = 160, plotH = H - 20, X = (i) => (i / (n - 1)) * W, mid = plotH / 2
    let top = 200
    for (const [c] of LINES) for (const v of now.ch[c]) top = Math.max(top, Math.abs(v))
    g.strokeStyle = "rgb(23 24 30 / .3)"; g.lineWidth = 1.5
    g.beginPath(); g.moveTo(0, mid); g.lineTo(W, mid); g.stroke()
    const end = Math.max(0, Math.min(n - 1, at))
    g.fillStyle = "rgb(255 255 255 / .38)"; g.fillRect(0, 0, X(Math.min(end, DECIDE)), plotH)
    g.lineJoin = "round"; g.lineWidth = 2.4; g.strokeStyle = "#17181e"
    for (const [c, , dash] of LINES) {
      g.setLineDash(dash)
      g.beginPath()
      for (let i = 0; i <= end; i++) { const y = mid - (now.ch[c][i] / top) * (mid - 3); i ? g.lineTo(X(i), y) : g.moveTo(X(i), y) }
      g.stroke()
    }
    g.setLineDash([])
    g.fillStyle = "#17181e"
    g.fillRect(X(DECIDE) - 1, 0, 2, plotH)
    if (end < n - 1 && at > 0) g.fillRect(X(end) - 1.5, 0, 3, plotH)
    g.font = "600 12px Outfit, sans-serif"
    g.textAlign = "left"; g.fillText("Gyroscope, 0.8 s", 0, H - 4)
    g.textAlign = "center"; g.fillText("model decides here", Math.min(X(DECIDE), W - 56), H - 4)
  }
  new ResizeObserver(() => now && drawTrace()).observe(trace)

  whenSeen([el.querySelector(".lab-view")], () => now || play(strokes.filter((s) => s.label === "backhand_drive")[1]), 0.4)
}
