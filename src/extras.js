// Two small toys: the cat in the window and a table tennis ball.
import { calm } from "./motion.js"

export function startExtras() {
  cat(document.querySelector(".kitty"))
  document.querySelectorAll("[data-ball]").forEach(ball)
}

/* ---------- Cat ----------
   Left alone it plays its GIF exactly as before: 18 frames, 120 ms each. The shop sign says to ring the bell if you need the
   witch, so the bell works: the cat sits up, looks around and lies down again, then its loop goes on. It never holds still. */
function cat(box) {
  const img = box?.querySelector("img")
  if (!img || calm) return
  const sheet = new Image()
  sheet.onload = () => {
    const FW = 376, FH = 480, RING = [9, 10, 11, 12, 12, 12, 13, 14, 15, 16, 17, 16, 15, 14, 13, 12, 12, 12, 11, 10, 9, 0]
    const c = document.createElement("canvas"), g = c.getContext("2d")
    c.width = FW; c.height = FH
    c.setAttribute("aria-hidden", "true")
    img.after(c)
    img.style.opacity = 0 // still there for screen readers and "save image"
    const bell = document.createElement("button")
    bell.type = "button"
    bell.className = "bell"
    bell.setAttribute("aria-label", "Ring the shop bell")
    const say = document.createElement("span")
    say.className = "say"
    say.setAttribute("aria-hidden", "true")
    say.textContent = "the sign says: ring the bell"
    box.append(bell, say)
    const show = (i) => g.drawImage(sheet, FW + (i % 6) * 206, Math.floor(i / 6) * 160, 206, 160, 50, 190, 206, 160)
    let f = 0, queue = [], seen = true, swing = 0
    // The sheet holds one full frame and, for all 18, only the part around the cat (nothing else in the GIF moves).
    g.drawImage(sheet, 0, 0, FW, FH, 0, 0, FW, FH)
    show(0)
    setInterval(() => {
      if (!seen || document.hidden) return
      if (queue.length) {
        f = queue.shift()
        if (!queue.length) say.classList.remove("on")
      } else f = (f + 1) % 18
      show(f)
    }, 120)
    new IntersectionObserver(([e]) => (seen = e.isIntersecting)).observe(box)
    // Put the button over the painted bell, wherever object-fit: cover has moved it.
    const place = () => {
      const k = Math.max(box.clientWidth / FW, box.clientHeight / FH), ox = (box.clientWidth - FW * k) * (parseFloat(getComputedStyle(box).getPropertyValue("--cat-x")) / 100), oy = (box.clientHeight - FH * k) * 0.6
      bell.style.left = `${Math.min(box.clientWidth - 60, 336 * k + ox - 28)}px`
      bell.style.top = `${Math.max(2, 80 * k + oy - 34)}px`
    }
    new ResizeObserver(place).observe(box)
    place()
    bell.addEventListener("click", () => {
      queue = RING.slice(f < 9 ? 0 : RING.indexOf(f) + 1) // from the pose it is in, so ringing twice does not make it jump
      say.textContent = ["yes?", "mrrp.", "the witch is out", "again?", "I was asleep"][swing++ % 5]
      say.classList.add("on")
      ding()
      bell.animate([{ boxShadow: "0 0 0 0 rgb(255 212 71 / .9)" }, { boxShadow: "0 0 0 26px rgb(255 212 71 / 0)" }], { duration: 700, easing: "ease-out" })
    })
    box.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && !queue.length) { say.textContent = "the sign says: ring the bell"; say.classList.add("on") } })
    box.addEventListener("pointerleave", () => { if (!queue.length) say.classList.remove("on") })
  }
  sheet.src = "/images/kitty-frames.webp"
}
let audio
function ding() {
  try {
    audio ||= new AudioContext()
    const t = audio.currentTime
    for (const [hz, vol] of [[1568, 0.05], [3951, 0.018]]) {
      const o = audio.createOscillator(), v = audio.createGain()
      o.frequency.value = hz
      v.gain.setValueAtTime(vol, t)
      v.gain.exponentialRampToValueAtTime(0.0001, t + 1.1)
      o.connect(v).connect(audio.destination)
      o.start(t)
      o.stop(t + 1.2)
    }
  } catch {}
}

/* ---------- Ball ----------
   Served from the words "table tennis". It bounces on the top edges of whatever cards are on screen and on the bottom of
   the window, squashing as it lands. Hit it with the cursor or a tap; it gives up after a few quiet seconds. */
function ball(btn) {
  if (calm) return void btn.replaceWith(btn.textContent)
  let el = null, tally = null, raf = 0
  btn.setAttribute("aria-label", "table tennis, serve a ball")
  btn.addEventListener("click", () => {
    if (el) return hit(0)
    const b = btn.getBoundingClientRect()
    el = Object.assign(document.createElement("button"), { type: "button", className: "pong", tabIndex: -1 })
    el.setAttribute("aria-hidden", "true")
    el.style.position = "fixed"
    tally = Object.assign(document.createElement("div"), { className: "rally" })
    tally.setAttribute("role", "status")
    document.body.append(el, tally)
    el.addEventListener("pointerdown", (e) => { e.preventDefault(); hit((x - e.clientX) * 14) })
    x = b.left + b.width / 2; y = b.top - 10; vx = 260; vy = -1050; idle = 0; score = 0; flat = 0; last = performance.now()
    addEventListener("pointermove", swat, { passive: true })
    raf = requestAnimationFrame(step)
  })
  const Rr = 15, GR = 2500
  let x, y, vx, vy, idle, score, flat, last, cool = 0
  function hit(push) {
    if (cool > 0) return
    cool = 0.22
    vy = -Math.max(950, Math.min(1500, Math.abs(vy) * 0.5 + 950))
    vx = Math.max(-700, Math.min(700, vx * 0.4 + push + (Math.random() - 0.5) * 160))
    idle = 0
    flat = 1
    score++
    tally.textContent = score === 1 ? "Rally: 1" : `Rally: ${score}${score >= 10 ? ", nice" : ""}`
    tally.classList.add("on")
  }
  function swat(e) { if (e.pointerType === "mouse" && vy > -200 && Math.hypot(e.clientX - x, e.clientY - y) < 26) hit((x - e.clientX) * 16 + e.movementX * 14) }
  function step(now) {
    const dt = Math.min(0.032, (now - last) / 1000)
    last = now
    cool -= dt
    idle += dt
    vy += GR * dt
    const y0 = y
    x += vx * dt; y += vy * dt
    if (x < Rr || x > innerWidth - Rr) { x = Math.max(Rr, Math.min(innerWidth - Rr, x)); vx *= -0.85 }
    const land = (top) => { y = top - Rr; flat = Math.min(1, Math.abs(vy) / 1300); vy = -Math.abs(vy) * 0.8; vx *= 0.985; if (Math.abs(vy) < 90) vy = 0 }
    if (vy > 0 && idle < 7) {
      for (const c of document.querySelectorAll(".card, .hero-tab")) {
        const r = c.getBoundingClientRect()
        if (x > r.left && x < r.right && y0 + Rr <= r.top + 6 && y + Rr >= r.top) { land(r.top); break }
      }
      if (vy > 0 && y + Rr > innerHeight) { if (score) { score = 0; tally.classList.remove("on") } land(innerHeight) }
    }
    flat *= Math.exp(-dt * 16)
    el.style.transform = `translate(${x - Rr}px, ${y - Rr + flat * 6}px) scale(${1 + flat * 0.32}, ${1 - flat * 0.38})`
    if (y > innerHeight + 60 && idle > 7) {
      const t = tally
      t.classList.remove("on")
      setTimeout(() => t.remove(), 500)
      el.remove()
      el = null
      removeEventListener("pointermove", swat)
      return
    }
    raf = requestAnimationFrame(step)
  }
}
