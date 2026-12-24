// Small helpers shared by every script. No dependencies.
export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches

/** Calls fn(el) once for each element, the first time `amount` of it is on screen. */
export function whenSeen(els, fn, amount = 0.2) {
  if (!("IntersectionObserver" in window)) return els.forEach(fn)
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      // Something taller than the screen can never show `amount` of itself.
      const want = Math.min(amount, (innerHeight * 0.5) / e.boundingClientRect.height)
      if (!e.isIntersecting || e.intersectionRatio < want - 0.01) continue
      io.unobserve(e.target)
      fn(e.target)
    }
  }, { threshold: [0, 0.05, 0.12, 0.2, 0.3, 0.4, 0.5, 0.6, 0.75, 0.9] })
  els.forEach((el) => io.observe(el))
}

const wob = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5)
const NS = "http://www.w3.org/2000/svg"
/** A hand-drawn mark sized to the element: "underline", "circle" or "arrow" (aim: returns { from, to }, two points in px from the corner of the element). */
export function pen(el, kind, { aim, width = 3.2, seed = 7 } = {}) {
  const svg = document.createElementNS(NS, "svg")
  svg.setAttribute("class", "pen")
  svg.setAttribute("aria-hidden", "true")
  const add = (d, w) => {
    const p = document.createElementNS(NS, "path")
    p.setAttribute("d", d)
    p.setAttribute("pathLength", "1")
    p.setAttribute("stroke-width", w)
    svg.append(p)
  }
  function shape() {
    const w = el.offsetWidth, h = el.offsetHeight, r = wob(seed), f = (v) => v.toFixed(1)
    svg.replaceChildren()
    svg.setAttribute("width", w)
    svg.setAttribute("height", h)
    svg.style.cssText = "left:0;top:0"
    if (kind === "underline") {
      const y = h + 5 // clear of the comma and the y
      add(`M${f(-w * 0.02)} ${f(y + 2)} C${f(w * 0.3)} ${f(y - 5 + r() * 3)} ${f(w * 0.7)} ${f(y - 3 + r() * 3)} ${f(w * 1.03)} ${f(y - 1)} C${f(w * 0.75)} ${f(y + 3)} ${f(w * 0.45)} ${f(y + 4)} ${f(w * 0.24)} ${f(y + 8)}`, width)
    } else if (kind === "circle") {
      const X = w * 0.13 + 6, Y = h * 0.3 + 5
      add(`M${f(w * 0.3)} ${f(-Y * 0.75)} C${f(-X * 1.5)} ${f(-Y * 0.6)} ${f(-X * 1.3)} ${f(h + Y * 0.8)} ${f(w * 0.45)} ${f(h + Y)} C${f(w + X * 1.6)} ${f(h + Y * 1.1)} ${f(w + X * 1.5)} ${f(-Y)} ${f(w * 0.55)} ${f(-Y)} C${f(w * 0.3)} ${f(-Y * 1.1)} ${f(w * 0.05)} ${f(-Y * 0.6)} ${f(-X * 0.4)} ${f(h * 0.2)}`, width)
    } else {
      const { from: [x0, y0], to: [x1, y1] } = aim(), dx = x1 - x0, dy = y1 - y0
      // From the end of a line it leaves sideways and bends down; from under the text it drops with a slight bow.
      const side = Math.abs(dx) > Math.abs(dy) * 0.5, cx = side ? x0 + dx * 0.75 : x0 + dx * 0.1 - 9, cy = side ? y0 - Math.abs(dx) * 0.12 : y0 + dy * 0.6
      const a = Math.atan2(y1 - cy, x1 - cx), L = Math.min(13, Math.hypot(dx, dy) * 0.45)
      add(`M${f(x0)} ${f(y0)} Q${f(cx)} ${f(cy)} ${f(x1)} ${f(y1)}`, width)
      add(`M${f(x1 - L * Math.cos(a - 0.6))} ${f(y1 - L * Math.sin(a - 0.6))} L${f(x1)} ${f(y1)} L${f(x1 - L * Math.cos(a + 0.5))} ${f(y1 - L * Math.sin(a + 0.5))}`, width)
    }
  }
  el.append(svg)
  return {
    draw() { shape(); svg.getBoundingClientRect(); svg.classList.add("on") },
    /** After a resize, or when the web font arrives. */
    refit() { if (el.offsetWidth && svg.classList.contains("on")) shape() },
    erase() { svg.classList.remove("on") },
  }
}
