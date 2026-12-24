// The hero: four "channels" (me and three projects) in one card. Choosing one sends the old headline out through the top
// letter by letter while the new one rises, wipes the colour out from the key you pressed, and swaps the 3D object.
// It can be interrupted: a new choice makes the running switch hurry up, and only the latest choice is played after it.
import { gsap } from "./vendor/gsap.js"
import { calm, pen } from "./motion.js"

const IN = { duration: 1, ease: "expo.out" }
const OUT = { duration: 0.45, ease: "power3.in" }
const MOVE = { duration: 1.15, ease: "expo.inOut" }
const RUSH = 2.4

export function startHero(hero) {
  if (!hero) return
  const root = document.documentElement
  const bg = hero.querySelector(".hero-bg")
  const list = hero.querySelector(".hero-tabs")
  const tabs = [...list.querySelectorAll(".hero-tab")]
  const panels = Object.fromEntries([...hero.querySelectorAll(".hero-panel")].map((p) => [p.dataset.key, p]))
  const keys = tabs.map((t) => t.dataset.key)
  hero.classList.add("ready")
  let current = "me", queued = null, tl = null, object = null // object: the 3D side, once loaded

  /* ---------- The links become tabs ---------- */
  list.setAttribute("role", "tablist")
  list.setAttribute("aria-label", "Me and three projects")
  tabs.forEach((t) => {
    t.setAttribute("role", "tab")
    t.removeAttribute("aria-current")
    t.setAttribute("aria-controls", `hero-${t.dataset.key}`)
    const p = panels[t.dataset.key]
    p.setAttribute("role", "tabpanel")
    p.setAttribute("aria-labelledby", t.id)
  })
  const mark = (key) => tabs.forEach((t) => {
    const on = t.dataset.key === key
    t.setAttribute("aria-selected", String(on))
    t.tabIndex = on ? 0 : -1
  })
  mark("me")
  list.addEventListener("click", (e) => {
    const t = e.target.closest(".hero-tab")
    if (!t || e.metaKey || e.ctrlKey || e.shiftKey) return // still a link: new-tab clicks open the project
    e.preventDefault()
    go(t.dataset.key)
  })
  list.addEventListener("keydown", (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (e.key === " ") { e.preventDefault(); e.target.click(); return }
    const at = keys.indexOf(e.target.dataset.key)
    const next = step ? (at + step + keys.length) % keys.length : { Home: 0, End: keys.length - 1 }[e.key]
    if (next === undefined) return
    e.preventDefault()
    tabs[next].focus()
    go(keys[next])
  })

  /* ---------- Letters ---------- */
  const letters = {}
  for (const k of keys) {
    const h = panels[k].querySelector(".mega")
    const lines = [...h.querySelectorAll(".ln")]
    const label = lines.map((l) => l.textContent).join(" ")
    if (calm) { letters[k] = []; continue }
    lines.forEach((l) => {
      l.innerHTML = [...l.textContent].map((c) => `<span class="ch">${c}</span>`).join("")
      l.classList.add("cut")
      l.setAttribute("aria-hidden", "true")
    })
    h.insertAdjacentHTML("afterbegin", `<span class="sr">${label}</span>`)
    letters[k] = [...h.querySelectorAll(".ch")]
  }
  // Delay by where the letter sits, not by its index, so two words of different length still move as one wave.
  const wave = (els, spread = 0.34) => {
    const box = hero.getBoundingClientRect()
    const at = els.map((c) => { const r = c.getBoundingClientRect(); return ((r.left - box.left) / box.width) * spread + ((r.top - box.top) / box.height) * 0.14 })
    return (i) => at[i]
  }
  const copyOf = (k) => [panels[k].querySelector(".hello"), ...panels[k].querySelector(".hero-copy").children]

  /* ---------- Notes ---------- */
  const notes = {}
  // Points on each object an arrow may aim at, in the object's own units (x right, y up; see place.s in hero3d.js).
  const EDGES = {
    me: [[-1.24, 0.66], [0.34, 1.34]],
    teamsheet: [[-1.02, 0.72], [0, 1.25]],
    cadence: [[-0.98, 0.72], [-0.36, 1.36]],
    algae: [[-1.3, 0.3], [-0.55, 0.95], [0.1, 0.9]],
  }
  const spot = hero.querySelector(".hero-spot")
  const inHero = (el) => { let x = 0, y = 0; for (let n = el; n && n !== hero; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop } return [x, y] }
  /** From the note to the nearest edge of its object, in the note's own (tilted) coordinates: sideways if there is room, else from under the text. */
  const aimAt = (k, el) => () => {
    const [sx, sy] = inHero(spot), [nx, ny] = inHero(el), sw = spot.offsetWidth, sh = spot.offsetHeight, w = el.offsetWidth, h = el.offsetHeight
    const u = Math.min(sw, sh * 1.05) / 2.75, a = (-gsap.getProperty(el, "rotation") * Math.PI) / 180
    const ends = EDGES[k].map(([ex, ey]) => {
      const x = sx + sw / 2 + ex * u - nx, y = sy + sh / 2 - ey * u - ny - h / 2
      return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a) + h / 2]
    })
    // The object floats and can be turned, so the arrow stops well short of it instead of trying to touch.
    const reach = (d) => Math.max(d * 0.55, Math.min(d - 20, Math.max(82, d * 0.7))) / d
    const ways = [], add = (from, to, ok) => { const d = Math.hypot(to[0] - from[0], to[1] - from[1]); if (ok) ways.push({ from, to: to.map((v, i) => from[i] + (v - from[i]) * reach(d)), d }) }
    for (const to of ends) add([w + 8, h * 0.55], to, to[0] > w + 34)
    if (!ways.length) for (const to of ends) add([Math.max(w * 0.3, Math.min(w * 0.9, to[0])), h + 4], to, to[1] > h + 14)
    return ways.sort((p, q) => p.d - q.d)[0] || { from: [w + 8, h * 0.55], to: [w + 48, h * 0.55 + 30] }
  }
  for (const k of keys) {
    const el = panels[k].querySelector(".hero-note")
    notes[k] = { el, arrow: pen(el, "arrow", { aim: aimAt(k, el), width: 3 }) }
    if (!calm) gsap.set(el, { scale: 0, autoAlpha: 0 })
  }
  const january = pen(panels.me.querySelector("[data-scribble-late]"), "underline")
  const refit = new ResizeObserver(() => { for (const k of keys) notes[k].arrow.refit(); january.refit() })
  for (const el of [hero, spot, ...keys.map((k) => notes[k].el)]) refit.observe(el)
  const noteIn = (t, k, at) => {
    t.to(notes[k].el, { scale: 1, autoAlpha: 1, duration: 0.35, ease: "back.out(2)" }, at)
    t.call(() => notes[k].arrow.draw(), null, at + 0.1)
  }

  /* ---------- Switching ---------- */
  function go(key) {
    mark(key)
    if (tl) { queued = key === current ? null : key; tl.timeScale(RUSH); object?.hurry(RUSH); return }
    if (key !== current) run(key)
  }
  function run(key) {
    const from = current
    current = key
    const oldP = panels[from], newP = panels[key]
    newP.hidden = false
    if (calm) {
      oldP.hidden = true
      bg.className = `hero-bg c-${newP.dataset.colour}`
      object?.show(key)
      return
    }
    oldP.inert = true
    const wipe = document.createElement("div")
    wipe.className = `hero-bg wipe c-${newP.dataset.colour}`
    wipe.setAttribute("aria-hidden", "true")
    bg.after(wipe)
    const box = hero.getBoundingClientRect(), tb = tabs[keys.indexOf(key)].getBoundingClientRect()
    const cx = tb.left + tb.width / 2 - box.left, cy = tb.top + tb.height / 2 - box.top
    const far = Math.hypot(Math.max(cx, box.width - cx), Math.max(cy, box.height - cy)) + 10

    tl = gsap.timeline({
      onComplete() {
        bg.className = `hero-bg c-${newP.dataset.colour}`
        wipe.remove()
        oldP.hidden = true
        oldP.inert = false
        gsap.set(letters[from], { clearProps: "transform" })
        gsap.set(copyOf(from), { clearProps: "opacity,transform,visibility" })
        tl = null
        const next = queued
        queued = null
        if (next && next !== current) run(next)
      },
    })
    tl.fromTo(wipe, { clipPath: `circle(0px at ${cx}px ${cy}px)` }, { clipPath: `circle(${far}px at ${cx}px ${cy}px)`, ...MOVE }, 0)
    notes[from].arrow.erase()
    if (from === "me") january.erase()
    tl.to(notes[from].el, { scale: 0, autoAlpha: 0, duration: 0.22, ease: "power2.in" }, 0.05)
    tl.to(copyOf(from), { y: -14, autoAlpha: 0, ...OUT, stagger: 0.03 }, 0)
    tl.fromTo(letters[from], { yPercent: 0 }, { yPercent: -125, ...MOVE, stagger: wave(letters[from]) }, 0)
    tl.fromTo(letters[key], { yPercent: 125 }, { yPercent: 0, ...MOVE, stagger: wave(letters[key]) }, 0.12)
    tl.fromTo(copyOf(key), { y: 26, autoAlpha: 0 }, { y: 0, autoAlpha: 1, ...IN, stagger: 0.07 }, 0.62)
    if (key === "me") tl.call(() => january.draw(), null, 1.3)
    noteIn(tl, key, 1.35)
    object?.swap(key)
  }

  /* ---------- First entrance: only together with the intro, so a normal page load never hides the headline ---------- */
  const introWait = root.classList.contains("intro") ? Math.max(0, 1.42 - performance.now() / 1000) : 0
  if (calm) { notes.me.arrow.draw(); january.draw() }
  else {
    const t = gsap.timeline({ delay: introWait })
    if (introWait) {
      t.fromTo(letters.me, { yPercent: 125 }, { yPercent: 0, ...MOVE, ease: "expo.out", stagger: wave(letters.me, 0.5) }, 0.1)
      t.fromTo(copyOf("me"), { y: 26, autoAlpha: 0 }, { y: 0, autoAlpha: 1, ...IN, stagger: 0.08 }, 0.45)
      t.from(tabs, { y: 60, duration: 0.8, ease: "back.out(1.5)", stagger: 0.06, clearProps: "transform" }, 0.7)
    }
    t.call(() => january.draw(), null, 1.2)
    noteIn(t, "me", 1.9)
  }

  /* ---------- 3D, after everything important has loaded ---------- */
  const load = async () => {
    try {
      const { heroObjects } = await import("./hero3d.js")
      await document.fonts?.load('800 100px "Bricolage Grotesque"').catch(() => {})
      const wait = introWait ? Math.max(0, 1420 + 350 - performance.now()) : 0
      await new Promise((r) => setTimeout(r, wait))
      object = heroObjects(hero, current)
    } catch (err) {
      console.warn("3D is off:", err)
      hero.classList.add("flat") // hides the notes that point at the objects
    }
  }
  const soon = () => ("requestIdleCallback" in window ? requestIdleCallback(load, { timeout: 1200 }) : setTimeout(load, 200))
  document.readyState === "complete" ? soon() : addEventListener("load", soon, { once: true })
}
