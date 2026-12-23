// Three small toys: the cat in the window, a table tennis ball, and the receipt that prints itself.
import { gsap } from "./vendor/gsap.js"
import { calm, whenSeen } from "./motion.js"

export function startExtras() {
  cat(document.querySelector(".kitty"))
  document.querySelectorAll("[data-ball]").forEach(ball)
  receipt(document.querySelector("[data-receipt]"))
}

/* ---------- Cat ----------
   Left alone it plays its GIF exactly as before: 18 frames, 120 ms each. The shop sign says to ring the bell if you need the
   witch, so the bell works: the cat sits up and follows the cursor for a while, then goes back to its loop. */
function cat(box) {
  const img = box?.querySelector("img")
  if (!img || calm) return
  const sheet = new Image()
  sheet.onload = () => {
    const FW = 376, FH = 480, WAKE = [9, 10, 11], FRONT = 12, LEFT = [13, 14, 15, 16, 17]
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
    let f = 0, queue = [], awake = 0, side = "front", seen = true, swing = 0
    // The sheet holds one full frame and, for all 18, only the part around the cat (nothing else in the GIF moves).
    g.drawImage(sheet, 0, 0, FW, FH, 0, 0, FW, FH)
    show(0)
    setInterval(() => {
      if (!seen || document.hidden) return
      if (queue.length) f = queue.shift()
      else if (awake > 0) {
        awake--
        const at = LEFT.indexOf(f)
        if (side === "left") f = at < 0 ? LEFT[0] : LEFT[Math.min(LEFT.length - 1, at + 1)]
        else f = at > 0 ? LEFT[at - 1] : FRONT
        if (!awake) say.classList.remove("on")
      } else f = (f + 1) % 18
      show(f)
    }, 120)
    new IntersectionObserver(([e]) => (seen = e.isIntersecting)).observe(box)
    // Put the button over the painted bell, wherever object-fit: cover has moved it.
    const place = () => {
      const k = Math.max(box.clientWidth / FW, box.clientHeight / FH), ox = (box.clientWidth - FW * k) * 0.3, oy = (box.clientHeight - FH * k) * 0.6
      bell.style.left = `${Math.min(box.clientWidth - 60, 336 * k + ox - 28)}px`
      bell.style.top = `${Math.max(2, 80 * k + oy - 34)}px`
    }
    new ResizeObserver(place).observe(box)
    place()
    const wake = () => { if (f < 9 || f === 0) queue = [...WAKE]; awake = 50 }
    bell.addEventListener("click", () => {
      wake()
      say.textContent = ["yes?", "mrrp.", "the witch is out", "again?", "I was asleep"][swing++ % 5]
      say.classList.add("on")
      ding()
      bell.animate([{ boxShadow: "0 0 0 0 rgb(255 212 71 / .9)" }, { boxShadow: "0 0 0 26px rgb(255 212 71 / 0)" }], { duration: 700, easing: "ease-out" })
    })
    box.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && !awake) { say.textContent = "the sign says: ring the bell"; say.classList.add("on") } })
    box.addEventListener("pointerleave", () => { if (!awake) say.classList.remove("on") })
    addEventListener("pointermove", (e) => {
      if (!awake) return
      const b = box.getBoundingClientRect()
      side = e.clientX < b.left + b.width * 0.38 ? "left" : "front"
    }, { passive: true })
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
      for (const c of document.querySelectorAll(".card, .hero-tab, .receipt")) {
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

/* ---------- Receipt: fed out line by line, like a thermal printer ---------- */
function receipt(el) {
  if (!el || calm) return
  const wrap = el.parentElement
  const st = { v: 0 }
  const put = () => {
    const h = el.offsetHeight, hidden = (1 - st.v) * h
    el.style.transform = `translateY(${-hidden}px)`
    el.style.clipPath = `inset(${hidden}px -10px 0 -10px)`
  }
  put()
  whenSeen([wrap.querySelector(".receipt-slot")], () => {
    // Uneven steps: print, pause, print. The last push has a little spring in it.
    gsap.timeline({ onUpdate: put, onComplete: () => { el.style.clipPath = el.style.transform = "" } })
      .to(st, { v: 0.2, duration: 0.45, ease: "steps(6)" }, 0.15)
      .to(st, { v: 0.62, duration: 0.8, ease: "steps(12)" }, "+=0.12")
      .to(st, { v: 0.94, duration: 0.6, ease: "steps(9)" }, "+=0.08")
      .to(st, { v: 1, duration: 0.5, ease: "back.out(3)" }, "+=0.1")
  }, 0.5)
}
