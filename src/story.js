// Teamsheet, told by scrolling. 7,980 dots = 21 seasons x 38 rounds x 10 matches. They fall into 21 season blocks; all but
// 2025/26 drop away; those 380 spread out, then the same 380 slide along each forecaster's line to its log loss.
// Scroll position drives everything, so it runs backwards too.
import { gsap, ScrollTrigger } from "./vendor/gsap.js"
import { calm } from "./motion.js"

gsap.registerPlugin(ScrollTrigger)
const SEASONS = 21, ROUNDS = 38, GAMES = 10, PER = ROUNDS * GAMES, N = SEASONS * PER
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)
const part = (p, a, b) => clamp((p - a) / (b - a))
const outCubic = (t) => 1 - (1 - t) ** 3
const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const mix = (a, b, t) => a + (b - a) * t
const INK = "#17181e"
const BLEED = [48, 260] // px the canvas sticks out of the plot, see scenes.css

export function startStory(el) {
  if (!el || calm) return // the static card already shows the result
  // A phone on its side (or a very small one) has no room for the pinned scene: it keeps the static card, also after turning.
  gsap.matchMedia().add("(min-height: 600px)", () => tell(el))
}

function tell(el) {
  const pin = el.querySelector(".story-pin"), card = el.querySelector(".story-card")
  const canvas = el.querySelector("canvas"), g = canvas.getContext("2d")
  const steps = [...el.querySelectorAll(".story-step")], plot = el.querySelector(".dotplot"), list = plot.querySelector("ol")
  const targets = [...list.children].map((li) => parseFloat(li.style.getPropertyValue("--x")) / 100)
  const frame = Object.assign(document.createElement("div"), { className: "story-frame" })
  frame.setAttribute("aria-hidden", "true")
  pin.append(frame)
  el.classList.add("ready")

  // Fixed random numbers per dot, so the same dot always behaves the same way.
  const rnd = new Float32Array(N)
  let s = 5
  for (let i = 0; i < N; i++) rnd[i] = (s = (s * 16807) % 2147483647) / 2147483647
  // Positions inside a round pile of 380 (sunflower pattern).
  const pile = Array.from({ length: PER }, (_, i) => { const r = Math.sqrt((i + 0.5) / PER), a = i * 2.399963; return [r * Math.cos(a), r * Math.sin(a)] })

  let W = 0, H = 0, L = null, last = -1, p = 0
  function layout() {
    const dpr = Math.min(devicePixelRatio, 2)
    W = canvas.clientWidth - BLEED[0] * 2; H = canvas.clientHeight - BLEED[1] * 2
    if (W < 50 || H < 50) return
    canvas.width = Math.round((W + BLEED[0] * 2) * dpr); canvas.height = Math.round((H + BLEED[1] * 2) * dpr)
    g.setTransform(dpr, 0, 0, dpr, BLEED[0] * dpr, BLEED[1] * dpr)
    // Season blocks are 38 wide and 10 tall; use the number of columns that gives the biggest dots.
    let best = null
    for (const cols of [1, 2, 3, 4]) {
      const rows = Math.ceil(SEASONS / cols), unit = Math.min(W / (cols * ROUNDS + (cols - 1) * 3), H / (rows * (GAMES + 4.2)))
      if (!best || unit > best.unit) best = { cols, rows, unit }
    }
    const { cols, rows, unit } = best
    const gw = (cols * ROUNDS + (cols - 1) * 3) * unit, gh = rows * (GAMES + 4.2) * unit
    const x0 = (W - gw) / 2, y0 = (H - gh) / 2
    const X = new Float32Array(N), Y = new Float32Array(N), labels = []
    for (let k = 0; k < SEASONS; k++) {
      const bx = x0 + (k % cols) * (ROUNDS + 3) * unit, by = y0 + Math.floor(k / cols) * (GAMES + 4.2) * unit + 3.4 * unit
      labels.push([bx, by - 0.9 * unit, `${2005 + k}/${String((6 + k) % 100).padStart(2, "0")}`])
      for (let r = 0; r < ROUNDS; r++) for (let q = 0; q < GAMES; q++) { const i = k * PER + r * GAMES + q; X[i] = bx + (r + 0.5) * unit; Y[i] = by + (q + 0.5) * unit }
    }
    const big = Math.min(W / ROUNDS, (H * 0.8) / GAMES), sx = (W - big * ROUNDS) / 2, sy = (H - big * GAMES) / 2
    const rowH = list.offsetHeight / 4, top = list.offsetTop
    L = { unit, X, Y, labels, big, sx, sy, rowH, top, pileR: Math.min(rowH * 0.36, W * 0.065, innerWidth < 900 ? 29 : 44) }
    plot.style.setProperty("--gap", `${Math.round(L.pileR + 12)}px`) // labels start where the pile ends
    last = -1
    draw()
  }

  function draw() {
    if (!L || Math.abs(p - last) < 0.00005) return
    last = p
    g.clearRect(-BLEED[0], -BLEED[1], W + BLEED[0] * 2, H + BLEED[1] * 2)
    const fall = part(p, 0, 0.36), away = part(p, 0.4, 0.54), spread = inOut(part(p, 0.44, 0.6)), gather = part(p, 0.66, 0.78), slide = part(p, 0.74, 0.9)
    const d = Math.max(1.4, L.unit * 0.72)
    g.fillStyle = INK
    /* 1. Falling into seasons, oldest first; 2. the first twenty drop out through the floor */
    if (away < 1) {
      g.beginPath()
      for (let i = 0; i < N - PER; i++) {
        const wait = (i / N) * 0.62 + rnd[i] * 0.12, t = clamp((fall - wait) / 0.24)
        if (t <= 0) continue
        let y = mix(-H * (0.25 + rnd[i] * 0.4), L.Y[i], outCubic(t)), x = L.X[i]
        if (away) { const f = clamp(away * 1.7 - rnd[i] * 0.7); y += f * f * (H + BLEED[1]) * 1.2; x += (rnd[(i * 7) % N] - 0.5) * f * 60 }
        if (y > H + BLEED[1] || y < -BLEED[1]) continue
        g.rect(x - d / 2, y - d / 2, d, d)
      }
      g.fill()
      g.font = `600 ${Math.max(9, Math.min(13, L.unit * 2.2))}px Outfit, sans-serif`
      L.labels.forEach(([x, y, text], k) => {
        g.globalAlpha = part(fall, (k / SEASONS) * 0.62 + 0.1, (k / SEASONS) * 0.62 + 0.24) * (1 - part(away, 0, 0.35))
        g.fillText(text, x, y)
      })
      g.globalAlpha = 1
    }
    /* 3. The last season: into its block, out to a big 38 x 10 grid, then onto the four lines */
    const base = (SEASONS - 1) * PER, r1 = Math.min(L.big * 0.36, 9)
    for (let row = 0; row < (gather > 0 ? 4 : 1); row++) {
      const hero = row === 2
      g.beginPath()
      for (let j = 0; j < PER; j++) {
        const i = base + j, wait = (i / N) * 0.62 + rnd[i] * 0.12, t = clamp((fall - wait) / 0.24)
        if (t <= 0) continue
        let x = L.X[i], y = mix(-H * (0.25 + rnd[i] * 0.4), L.Y[i], outCubic(t)), r = d / 2
        const round = Math.floor(j / GAMES), q = j % GAMES
        if (spread) {
          x = mix(x, L.sx + (round + 0.5) * L.big, spread); y = mix(y, L.sy + (q + 0.5) * L.big, spread)
          y -= Math.sin(spread * Math.PI) * 26 * rnd[i]
          r = mix(r, r1, spread)
        }
        if (gather) {
          const e = inOut(clamp(gather * 1.5 - rnd[i] * 0.5)), sl = inOut(clamp(slide * 1.25 - rnd[i] * 0.25))
          // Every forecaster starts at the "guessing" mark and slides to its own score.
          const px = mix(targets[0], targets[row], sl) * W + pile[j][0] * L.pileR, py = L.top + (row + 0.5) * L.rowH + pile[j][1] * L.pileR
          x = mix(x, px, e); y = mix(y, py, e)
          r = mix(r, Math.max(1.1, L.pileR * (hero ? 0.05 : 0.036)), e)
        }
        g.moveTo(x + r, y)
        g.arc(x, y, r, 0, 6.2832)
      }
      g.fill()
    }
  }

  const steer = () => {
    const now = p < 0.4 ? 0 : p < 0.68 ? 1 : 2
    steps.forEach((x, i) => { x.classList.toggle("on", i === now); x.classList.toggle("past", i < now) })
    plot.classList.toggle("on", p > 0.7)
    plot.classList.toggle("told", p > 0.86)
  }
  const state = { p: 0 }
  gsap.to(state, {
    p: 1, ease: "none",
    scrollTrigger: { trigger: el, start: "top 65%", end: "bottom bottom", scrub: 0.5 },
    onUpdate() { p = state.p; steer(); draw() },
  })
  /* The card grows to the whole screen as it arrives, and shrinks back as it leaves. */
  const rim = { v: 1 }
  const setRim = () => {
    const side = Math.max(20, (innerWidth - 1216) / 2 + 20)
    pin.style.setProperty("--cx", `${side * rim.v}px`)
    pin.style.setProperty("--cy", `${28 * rim.v}px`)
    pin.style.setProperty("--cr", `${26 * rim.v}px`)
    pin.style.setProperty("--co", rim.v > 0.01 ? 1 : 0)
    pin.style.setProperty("--cs", (1 - (2 * side * rim.v) / innerWidth).toFixed(4))
  }
  setRim()
  gsap.fromTo(rim, { v: 1 }, { v: 0, ease: "power2.inOut", onUpdate: setRim, scrollTrigger: { trigger: el, start: "top 45%", end: "top -12%", scrub: true } })
  gsap.fromTo(rim, { v: 0 }, { v: 1, ease: "power2.inOut", immediateRender: false, onUpdate: setRim, scrollTrigger: { trigger: el, start: "bottom 104%", end: "bottom 62%", scrub: true } })
  const watch = new ResizeObserver(layout)
  watch.observe(canvas)
  document.fonts?.ready.then(() => { last = -1; draw() })
  // Keyboard users who tab into the last step get taken to it.
  const jump = () => { if (p < 0.7) scrollTo({ top: el.getBoundingClientRect().top + scrollY + (el.offsetHeight - innerHeight) * 0.95, behavior: "instant" }) }
  steps[2].addEventListener("focusin", jump)
  // Everything GSAP made is undone by matchMedia itself.
  return () => {
    watch.disconnect()
    steps[2].removeEventListener("focusin", jump)
    frame.remove()
    plot.style.removeProperty("--gap")
    el.classList.remove("ready")
  }
}
