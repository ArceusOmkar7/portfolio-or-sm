// Microalgae illustration: 3,500 drawn cells in a round microscope view. It is shown whole, cut into 16 tiles, and then
// each tile's cells get outlined and counted. Nothing here is real data; the two scores are the ones on the project page.
import { gsap } from "./vendor/gsap.js"
import { calm, whenSeen } from "./motion.js"

const CELLS = 3500, GRID = 4, S = 800

export async function startTiles(el) {
  const canvas = el.querySelector("canvas"), g = canvas.getContext("2d")
  const score = el.querySelector("[data-from]"), count = el.querySelector("[data-count]"), btn = el.querySelector(".tiles-btn"), label = btn.querySelector(".roll")
  let seed = 23
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647

  /* ---------- Cells: a shaken hexagonal grid inside a circle, thinned to exactly 3,500 ---------- */
  const R = S / 2 - 8, pitch = Math.sqrt((Math.PI * (R - 10) ** 2) / (CELLS * 1.09) / 0.866)
  let cells = []
  for (let y = -R, row = 0; y < R; y += pitch * 0.866, row++) for (let x = -R + (row % 2) * pitch * 0.5; x < R; x += pitch) {
    const px = x + (rnd() - 0.5) * pitch * 0.5, py = y + (rnd() - 0.5) * pitch * 0.5
    if (Math.hypot(px, py) < R - 10) cells.push({ x: px + S / 2, y: py + S / 2, r: pitch * (0.33 + rnd() * 0.24), k: rnd() })
  }
  cells = cells.sort((a, b) => a.k - b.k).slice(0, CELLS)
  cells.forEach((c) => (c.k = rnd()))
  const perTile = new Array(GRID * GRID).fill(0)
  const T = S / GRID
  cells.forEach((c) => perTile[Math.floor(c.y / T) * GRID + Math.floor(c.x / T)]++)

  const GREEN = ["#58b86d", "#6dc97c", "#49a862", "#86d588", "#3c9a58"]
  const paint = (found) => {
    const c = document.createElement("canvas"), q = Math.min(2, devicePixelRatio)
    c.width = c.height = S * q
    const h = c.getContext("2d")
    h.scale(q, q)
    h.fillStyle = "#2b3a45"; h.fillRect(0, 0, S, S)
    h.fillStyle = found ? "#fdfcf5" : "#dfeede"; h.beginPath(); h.arc(S / 2, S / 2, R, 0, 7); h.fill()
    for (const o of cells) {
      h.fillStyle = GREEN[Math.floor(o.k * 5)]
      h.globalAlpha = found ? 1 : 0.72
      h.beginPath(); h.ellipse(o.x, o.y, o.r, o.r * (0.86 + o.k * 0.14), o.k * 6, 0, 7); h.fill()
      if (found) { h.lineWidth = 1.25; h.strokeStyle = "#17181e"; h.stroke() }
      h.fillStyle = "#1f6b43"; h.globalAlpha = found ? 0.75 : 0.35
      h.beginPath(); h.arc(o.x + o.r * 0.25 * Math.cos(o.k * 20), o.y + o.r * 0.25 * Math.sin(o.k * 20), o.r * 0.38, 0, 7); h.fill()
    }
    return c
  }
  const raw = paint(false), found = paint(true)

  /* ---------- Drawing ---------- */
  const st = { split: 0, scan: 0 }, lift = new Float32Array(16)
  let over = -1, raf = 0
  // Tiles light up along the diagonal, like a scan.
  const order = Array.from({ length: 16 }, (_, i) => ((i % GRID) + Math.floor(i / GRID)) / 6)
  const tilt = Array.from({ length: 16 }, () => (rnd() - 0.5) * 0.07)
  function draw() {
    const W = canvas.width, k = W / S
    g.setTransform(k, 0, 0, k, 0, 0)
    g.clearRect(0, 0, S, S)
    const gap = 15 * st.split, size = T - (gap * 3 + 16 * st.split) / 4
    const one = (i) => {
      const cx = (i % GRID) * (size + gap) + size / 2 + 4 * st.split, cy = Math.floor(i / GRID) * (size + gap) + size / 2 + 4 * st.split
      const f = Math.min(1, Math.max(0, st.scan * 1.6 - order[i] * 0.6) * 1), z = 1 + lift[i] * 0.16 + Math.sin(Math.min(1, f) * Math.PI) * 0.06
      g.save()
      g.translate(cx, cy)
      g.rotate(tilt[i] * st.split * (1 - lift[i]))
      g.scale(z, z)
      const h = size / 2
      if (st.split > 0.02) { g.fillStyle = "#17181e"; const d = 6 * st.split + lift[i] * 7; g.fillRect(-h + d, -h + d, size, size) }
      const q = raw.width / S, sx = (i % GRID) * T * q, sy = Math.floor(i / GRID) * T * q
      g.drawImage(raw, sx, sy, T * q, T * q, -h, -h, size, size)
      if (f > 0) { const v = f * f * (3 - 2 * f); g.drawImage(found, sx, sy, T * q, T * q * v, -h, -h, size, size * v) }
      if (f > 0 && f < 1) { const v = f * f * (3 - 2 * f); g.fillStyle = "#ffd447"; g.fillRect(-h, -h + size * v - 3, size, 6) }
      if (st.split > 0.02) { g.lineWidth = 3 * st.split; g.strokeStyle = "#17181e"; g.strokeRect(-h, -h, size, size) }
      g.restore()
    }
    for (let i = 0; i < 16; i++) if (i !== over) one(i)
    if (over >= 0) one(over)
    if (!tl?.isActive() || st.scan > 0) {
      const n = perTile.reduce((sum, c, i) => sum + c * Math.min(1, Math.max(0, st.scan * 1.6 - order[i] * 0.6)), 0)
      count.textContent = Math.round(n).toLocaleString("en-US")
    }
  }
  const settle = () => {
    let moving = false
    for (let i = 0; i < 16; i++) { const want = i === over ? 1 : 0; lift[i] += (want - lift[i]) * 0.2; if (Math.abs(want - lift[i]) > 0.004) moving = true; else lift[i] = want }
    draw()
    raf = moving ? requestAnimationFrame(settle) : 0
  }
  const setOver = (i) => { if (i === over || st.split < 0.9) return; over = i; raf ||= requestAnimationFrame(settle) }
  canvas.addEventListener("pointermove", (e) => {
    const b = canvas.getBoundingClientRect()
    setOver(Math.min(3, Math.floor(((e.clientY - b.top) / b.height) * 4)) * 4 + Math.min(3, Math.floor(((e.clientX - b.left) / b.width) * 4)))
  })
  canvas.addEventListener("pointerleave", () => setOver(-1))

  const size = () => { const w = Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio)); if (w && w !== canvas.width) { canvas.width = canvas.height = w; draw() } }
  const num = { v: Number(score.dataset.from) }, showScore = () => (score.textContent = num.v.toFixed(3))
  let cut = false, tl = null
  function cutUp() {
    cut = true
    tl?.kill()
    tl = gsap.timeline({ onUpdate: draw })
      .to(st, { split: 1, duration: 1.1, ease: "expo.inOut" }, 0)
      .to(st, { scan: 1, duration: 2.6, ease: "power1.inOut" }, 0.85)
      .to(num, { v: Number(score.dataset.to), duration: 2.6, ease: "power2.inOut", onUpdate: showScore }, 0.85)
    name("Put it back together")
  }
  function join() {
    cut = false
    over = -1
    tl?.kill()
    tl = gsap.timeline({ onUpdate: draw })
      .to(st, { scan: 0, duration: 0.6, ease: "power2.in" }, 0)
      .to(num, { v: Number(score.dataset.from), duration: 0.8, ease: "power2.inOut", onUpdate: showScore }, 0)
      .to(st, { split: 0, duration: 1, ease: "expo.inOut" }, 0.35)
    name("Cut it into tiles")
  }
  const name = (t) => { label.dataset.t = t; label.firstElementChild.textContent = t }

  el.classList.add("ready")
  new ResizeObserver(size).observe(canvas)
  if (calm) { st.split = st.scan = 1; size(); draw(); return }
  showScore()
  size()
  draw()
  btn.hidden = false
  btn.addEventListener("click", () => (cut ? join() : cutUp()))
  whenSeen([canvas], cutUp, 0.55)
}
