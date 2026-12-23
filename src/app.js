// Behaviour for every page: theme toggle, screenshot strip + lightbox, dialogs, scroll reveals, rolling digits, pen marks.
// Page transitions are native view transitions (styles.css + the head script). No libraries here; the home page's scenes
// use GSAP and Three.js (home.js).
import { calm, whenSeen, pen } from "./motion.js"
window.__up = true
;(function () {
  const root = document.documentElement

  /* ---------- Reveals: each [data-r] gets .in once; ones that show up together are staggered ---------- */
  let batch = []
  whenSeen(document.querySelectorAll("[data-r]"), (el) => {
    if (!batch.length) setTimeout(() => (batch = []), 60)
    el.style.setProperty("--i", batch.push(el) - 1)
    el.classList.add("in")
    setTimeout(() => el.classList.add("done"), 1300 + batch.length * 80)
  }, 0.12)

  /* ---------- Digits roll to their value ---------- */
  document.querySelectorAll("[data-roll]").forEach((el) => {
    const text = el.textContent
    if (calm || !/\d/.test(text)) return
    el.setAttribute("aria-label", text)
    el.setAttribute("role", "text")
    let d = 0
    el.innerHTML = [...text].map((c) => {
      if (!/\d/.test(c)) return `<span aria-hidden="true">${c === "<" ? "&lt;" : c}</span>`
      const reel = Array.from({ length: 11 }, (_, k) => (Number(c) + k) % 10)
      return `<span class="reel" aria-hidden="true" style="--d:${d++}"><u>${c}</u><i>${reel.map((n) => `<b>${n}</b>`).join("")}</i></span>`
    }).join("")
    // It starts and ends on the same digit, one full turn apart, so the number is never wrong while it waits.
    whenSeen([el], () => el.querySelectorAll(".reel > i").forEach((i) => (i.style.transform = `translateY(-10em)`)), 0.6)
  })

  /* ---------- Pen marks ---------- */
  document.querySelectorAll("[data-scribble]:not([data-scribble-late])").forEach((el) => {
    const mark = pen(el, el.dataset.scribble)
    whenSeen([el], () => mark.draw(), 0.9)
  })

  /* ---------- Theme ----------
     Nothing saved: follow the device, live. A click saves the choice in localStorage["theme"]. */
  const systemDark = matchMedia("(prefers-color-scheme: dark)")
  const saved = () => {
    try {
      const t = localStorage.getItem("theme")
      return t === "light" || t === "dark" ? t : null
    } catch {
      return null
    }
  }
  const buttons = document.querySelectorAll(".theme button")
  function apply(mode) {
    root.classList.toggle("dark", mode === "dark")
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === mode)))
  }
  function choose(mode) {
    try {
      localStorage.setItem("theme", mode)
    } catch {}
    if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      root.classList.add("theme-switch") // plain crossfade, not the page-change slide
      document.startViewTransition(() => apply(mode)).finished.finally(() => root.classList.remove("theme-switch"))
    } else apply(mode)
  }
  apply(saved() || (systemDark.matches ? "dark" : "light"))
  systemDark.addEventListener("change", (e) => saved() || apply(e.matches ? "dark" : "light"))
  buttons.forEach((b) => b.addEventListener("click", () => choose(b.dataset.mode)))
  addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.key.toLowerCase() !== "d") return
    const t = e.target
    if (t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return
    choose(root.classList.contains("dark") ? "light" : "dark")
  })

  /* ---------- Dialogs (native <dialog>: focus trap, Esc and the top layer come free) ---------- */
  document.querySelectorAll("[data-open]").forEach((btn) => {
    const dlg = document.getElementById(btn.dataset.open)
    btn.addEventListener("click", (e) => {
      e.preventDefault()
      dlg.showModal()
    })
  })
  document.querySelectorAll("dialog").forEach((dlg) => {
    dlg.querySelector("[data-close]")?.addEventListener("click", () => dlg.close())
    // A click on the backdrop (outside the content) closes it.
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg || e.target.tagName === "FIGURE") dlg.close()
    })
  })

  /* ---------- Screenshot strip + lightbox ---------- */
  document.querySelectorAll(".shots").forEach((strip) => {
    const track = strip.querySelector(".shots-track")
    const shots = [...track.querySelectorAll(".shot")]
    const count = strip.querySelector(".shots-count")
    const [prevBtn, nextBtn] = strip.querySelectorAll(".shots-nav .icon-btn")
    let current = 0

    // Which shot is "current": the one whose left edge is closest to the track's left edge.
    function update() {
      const left = track.getBoundingClientRect().left
      let best = 0
      let bestDist = Infinity
      shots.forEach((s, i) => {
        const d = Math.abs(s.getBoundingClientRect().left - left - 20)
        if (d < bestDist) (bestDist = d), (best = i)
      })
      const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4
      current = atEnd && track.scrollLeft > 0 ? shots.length - 1 : best
      if (count) count.textContent = `${current + 1} / ${shots.length}`
      if (prevBtn) prevBtn.disabled = track.scrollLeft <= 4
      if (nextBtn) nextBtn.disabled = atEnd
    }
    const scrollTo = (i) => {
      const s = shots[Math.max(0, Math.min(shots.length - 1, i))]
      track.scrollTo({ left: s.offsetLeft - track.offsetLeft - 20 })
    }
    let raf
    track.addEventListener("scroll", () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(update)
    })
    prevBtn?.addEventListener("click", () => scrollTo(current - 1))
    nextBtn?.addEventListener("click", () => scrollTo(current + 1))
    track.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") (e.preventDefault(), scrollTo(current + 1))
      if (e.key === "ArrowLeft") (e.preventDefault(), scrollTo(current - 1))
    })
    addEventListener("resize", update)
    update()

    const box = strip.nextElementSibling?.matches("dialog.lightbox") ? strip.nextElementSibling : null
    if (!box) return
    const boxImg = box.querySelector("img")
    const boxCap = box.querySelector("figcaption")
    let idx = 0
    function show(i) {
      idx = (i + shots.length) % shots.length
      const img = shots[idx].querySelector("img")
      boxImg.src = img.getAttribute("src") // full-size WebP, not the 800 px copy
      boxImg.alt = img.alt
      boxCap.textContent = `${shots[idx].querySelector("figcaption").textContent}  (${idx + 1} / ${shots.length})`
    }
    track.querySelectorAll(".shot-open").forEach((b) =>
      b.addEventListener("click", () => {
        show(Number(b.dataset.index))
        box.showModal()
      })
    )
    box.querySelector(".lb-prev")?.addEventListener("click", () => show(idx - 1))
    box.querySelector(".lb-next")?.addEventListener("click", () => show(idx + 1))
    box.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") show(idx - 1)
      if (e.key === "ArrowRight") show(idx + 1)
    })
    box.addEventListener("close", () => scrollTo(idx))
  })
})()
