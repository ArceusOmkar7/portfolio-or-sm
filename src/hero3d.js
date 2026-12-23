// The hero's object: swapped with a throw and a spin, draggable with inertia, leaning towards the cursor, hopping when tapped.
import { gsap } from "./vendor/gsap.js"
import { Stage } from "./three-kit.js"
import { letterTiles, football, glove, cells } from "./objects.js"
import { calm } from "./motion.js"

const MAKE = { me: letterTiles, teamsheet: football, cadence: glove, algae: cells }

export function heroObjects(hero, first) {
  const host = hero.querySelector(".hero-stage"), spot = hero.querySelector(".hero-spot")
  const made = {}
  const get = (k) => {
    if (made[k]) return made[k]
    const o = MAKE[k]()
    // outer: placed on the spot; pivot: what drag, lean and float move; the swap animates `pose`.
    const pose = { y: 0, x: 0, s: 1, spin: 0 }
    stage.scene.add(o.root)
    return (made[k] = { ...o, pose, visible: false })
  }
  let shown = first, tl = null
  const turn = { x: 0, y: 0, vx: 0, vy: 0 }, lean = { x: 0, y: 0, tx: 0, ty: 0 }, hop = { y: 0, s: 1 }
  let held = false
  const place = { x: 0, y: 0, s: 1 }

  const stage = new Stage(host, {
    fov: 24, z: 11,
    onFrame(dt, t) {
      // Inertia, then a slow pull back to the front.
      if (!held) {
        turn.x += turn.vx * dt; turn.y += turn.vy * dt
        const drag = Math.exp(-dt * 2.6)
        turn.vx *= drag; turn.vy *= drag
        const back = 1 - Math.exp(-dt * (Math.hypot(turn.vx, turn.vy) < 1.2 ? 1.6 : 0))
        turn.x -= turn.x * back
        turn.y -= (turn.y - Math.round(turn.y / 6.28319) * 6.28319) * back
      }
      const k = 1 - Math.exp(-dt * 5)
      lean.x += (lean.tx - lean.x) * k; lean.y += (lean.ty - lean.y) * k
      // Four slow waves that never line up, so the float has no visible loop.
      const fy = 0.055 * Math.sin(t * 1.05) + 0.03 * Math.sin(t * 0.63 + 1), fx = 0.03 * Math.sin(t * 0.47 + 2), fr = 0.035 * Math.sin(t * 0.71)
      for (const key in made) {
        const o = made[key]
        o.root.visible = o.visible
        if (!o.visible) continue
        const p = o.pose, s = place.s * p.s
        o.tick(dt, t)
        o.root.position.set(place.x + (p.x + fx) * place.s, place.y + (p.y + fy + hop.y) * place.s, 0)
        o.root.rotation.set(turn.x + lean.x, turn.y + lean.y + p.spin, fr + p.x * 0.25)
        o.root.scale.set(s / Math.sqrt(hop.s), s * hop.s, s / Math.sqrt(hop.s))
      }
    },
  })
  stage.onResize = () => {
    const a = host.getBoundingClientRect(), b = spot.getBoundingClientRect(), u = stage.unit
    place.x = (b.left + b.width / 2 - a.left - a.width / 2) * u
    place.y = -(b.top + b.height / 2 - a.top - a.height / 2) * u
    place.s = (Math.min(b.width, b.height * 1.05) * u) / 2.75
  }
  stage.resize()

  const DROP = 4.4 // off the bottom of the card, in object heights
  const arrive = (t, key, at) => {
    const o = get(key)
    t.set(o, { visible: true }, at)
    if (o.enter) { t.set(o.pose, { x: 0, y: 0, s: 1, spin: 0 }, at); o.enter(t, at) }
    else {
      t.fromTo(o.pose, { y: -DROP, x: 0, s: 0.8 }, { y: 0, x: 0, s: 1, duration: 1.5, ease: "expo.out" }, at)
      t.fromTo(o.pose, { spin: -Math.PI * 3.2 }, { spin: 0, duration: 1.95, ease: "expo.out" }, at)
    }
  }
  const only = (key) => { for (const k in made) made[k].visible = k === key }

  get(first).visible = true
  if (calm) { stage.frozen = true; stage.draw(); host.classList.add("ready") }
  else {
    get(first).visible = false
    tl = gsap.timeline({ onComplete: () => (tl = null) })
    arrive(tl, first, 0)
    host.classList.add("ready")
    // Build the others while nothing is happening, so the first switch does not stutter.
    setTimeout(() => Object.keys(MAKE).forEach((k, i) => setTimeout(() => { get(k); stage.renderer.compile(stage.scene, stage.camera) }, i * 250)), 2200)
  }

  /* ---------- Drag, tap, lean ---------- */
  if (!calm) {
    spot.classList.add("grab")
    let px = 0, py = 0, pt = 0, moved = 0
    spot.addEventListener("pointerdown", (e) => { held = true; moved = 0; px = e.clientX; py = e.clientY; pt = e.timeStamp; turn.vx = turn.vy = 0; spot.setPointerCapture(e.pointerId) })
    spot.addEventListener("pointermove", (e) => {
      if (!held) return
      const dx = e.clientX - px, dy = e.clientY - py, dt = Math.max(8, e.timeStamp - pt) / 1000
      moved += Math.abs(dx) + Math.abs(dy)
      turn.y += dx * 0.011; turn.x += dy * 0.008
      turn.vy = Math.max(-16, Math.min(16, (dx * 0.011) / dt)); turn.vx = Math.max(-9, Math.min(9, (dy * 0.008) / dt))
      px = e.clientX; py = e.clientY; pt = e.timeStamp
    })
    const drop = (e) => {
      if (!held) return
      held = false
      if (e.timeStamp - pt > 90) turn.vx = turn.vy = 0 // it was held still, not thrown
      if (moved < 6 && e.type === "pointerup") {
        gsap.timeline({ overwrite: true })
          .to(hop, { s: 0.82, duration: 0.09, ease: "power2.out" })
          .to(hop, { s: 1.1, y: 0.62, duration: 0.3, ease: "power2.out" })
          .to(hop, { y: 0, s: 1, duration: 0.34, ease: "power2.in" })
          .to(hop, { s: 0.88, duration: 0.07 })
          .to(hop, { s: 1, duration: 0.5, ease: "elastic.out(1.2, 0.45)" })
        turn.vy += 5
      }
    }
    spot.addEventListener("pointerup", drop)
    spot.addEventListener("pointercancel", drop)
    hero.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return
      const b = spot.getBoundingClientRect()
      lean.ty = Math.max(-1, Math.min(1, (e.clientX - b.left - b.width / 2) / b.width)) * 0.32
      lean.tx = Math.max(-1, Math.min(1, (e.clientY - b.top - b.height / 2) / b.height)) * 0.22
    })
    hero.addEventListener("pointerleave", () => (lean.tx = lean.ty = 0))
  }

  return {
    show(key) { get(key); only(key); shown = key; stage.draw() },
    hurry(x) { tl?.timeScale(x) },
    swap(key) {
      const old = made[shown]
      shown = key
      tl?.progress(1)
      tl = gsap.timeline({ onComplete() { tl = null; only(key); Object.assign(old.pose, { x: 0, y: 0, s: 1, spin: 0 }) } })
      // The old one is thrown up and away; the new one comes up from below, still spinning as it settles.
      tl.to(old.pose, { y: DROP * 0.95, x: 0.7, spin: Math.PI * 1.2, duration: 0.95, ease: "power3.in" }, 0)
      tl.set(old, { visible: false }, 0.95)
      arrive(tl, key, 0.5)
    },
  }
}
