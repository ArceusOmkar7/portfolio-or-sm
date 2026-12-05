// Behaviour for the static site: theme toggle, page slide transitions, carousel + lightbox,
// open-source dialog and the breathing grain. Animation runs on GSAP (loaded before this file).
;(function () {
  const root = document.documentElement
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches

  /* ---------- Theme (same storage key and values as next-themes) ---------- */
  const systemDark = matchMedia("(prefers-color-scheme: dark)")
  const stored = () => localStorage.getItem("theme") || "system"
  const resolved = (t) => (t === "system" ? (systemDark.matches ? "dark" : "light") : t)

  function applyTheme(t) {
    root.classList.toggle("dark", resolved(t) === "dark")
    document.querySelectorAll(".theme-toggle button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === t)))
    breathe()
  }
  function setTheme(t) {
    localStorage.setItem("theme", t)
    applyTheme(t)
  }
  systemDark.addEventListener("change", () => stored() === "system" && applyTheme("system"))
  document.querySelectorAll(".theme-toggle button").forEach((b) => b.addEventListener("click", () => setTheme(b.dataset.mode)))
  addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.key.toLowerCase() !== "d") return
    const t = e.target
    if (t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return
    setTheme(resolved(stored()) === "dark" ? "light" : "dark")
  })

  /* ---------- Grain: slow opacity breathing, lighter in dark mode ---------- */
  let grainTween
  function breathe() {
    const grain = document.querySelector(".grain")
    if (!grain || !window.gsap) return
    grainTween?.kill()
    const dark = root.classList.contains("dark")
    const [lo, hi] = dark ? [0.03, 0.07] : [0.07, 0.12]
    gsap.set(grain, { opacity: lo })
    if (reduce()) return
    grainTween = gsap.to(grain, { opacity: hi, duration: 4, ease: "sine.inOut", repeat: -1, yoyo: true })
  }
  applyTheme(stored())

  /* ---------- Page transitions ----------
     Links with data-transition="forward|back" slide the page out, then the next page slides in
     from the opposite side (the Next.js site did this with view transitions). */
  const page = document.querySelector(".page")
  const dir = sessionStorage.getItem("pt")
  sessionStorage.removeItem("pt")
  if (page && dir && !reduce()) {
    gsap.fromTo(page, { xPercent: dir === "forward" ? 100 : -100 }, { xPercent: 0, duration: 0.3, ease: "power1.inOut", clearProps: "transform" })
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-transition]")
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const d = a.dataset.transition
    sessionStorage.setItem("pt", d)
    if (!page || reduce()) return
    e.preventDefault()
    let gone = false
    const go = () => {
      if (gone) return
      gone = true
      location.href = a.href
    }
    gsap.to(page, { xPercent: d === "forward" ? -100 : 100, duration: 0.3, ease: "power1.inOut", onComplete: go })
    setTimeout(go, 400) // never let a stalled animation (e.g. a throttled tab) block navigation
  })
  // Coming back through the browser cache: make sure the page isn't left off-screen.
  addEventListener("pageshow", (e) => e.persisted && page && gsap.set(page, { clearProps: "transform" }))

  /* ---------- Carousel + lightbox ---------- */
  document.querySelectorAll(".carousel").forEach((car) => {
    const track = car.querySelector(".track")
    const slides = [...car.querySelectorAll(".slide img")].map((img) => ({ src: img.src, alt: img.alt }))
    const dots = [...car.querySelectorAll(".dots button")]
    const box = car.parentElement.querySelector(".lightbox")
    const boxImg = box.querySelector("img")
    let idx = 0

    function go(n) {
      idx = (n + slides.length) % slides.length
      gsap.to(track, { xPercent: -100 * idx, duration: reduce() ? 0 : 0.5, ease: "power1.inOut" })
      dots.forEach((d, i) => d.setAttribute("aria-current", String(i === idx)))
      boxImg.src = slides[idx].src
      boxImg.alt = slides[idx].alt
    }
    car.querySelector(".prev")?.addEventListener("click", (e) => (e.stopPropagation(), go(idx - 1)))
    car.querySelector(".next")?.addEventListener("click", (e) => (e.stopPropagation(), go(idx + 1)))
    dots.forEach((d, i) => d.addEventListener("click", (e) => (e.stopPropagation(), go(i))))

    let opener
    function openBox() {
      opener = document.activeElement
      box.hidden = false
      document.body.style.overflow = "hidden"
      box.querySelector(".close").focus()
      if (!reduce()) gsap.fromTo(box, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 })
    }
    function closeBox() {
      const done = () => {
        box.hidden = true
        document.body.style.overflow = ""
        opener?.focus()
      }
      if (reduce()) done()
      else gsap.to(box, { autoAlpha: 0, duration: 0.15, onComplete: done })
    }
    car.querySelector(".open").addEventListener("click", openBox)
    box.addEventListener("click", (e) => e.target === box && closeBox())
    box.querySelector(".close").addEventListener("click", closeBox)
    box.querySelector(".prev")?.addEventListener("click", () => go(idx - 1))
    box.querySelector(".next")?.addEventListener("click", () => go(idx + 1))
    addEventListener("keydown", (e) => {
      if (box.hidden) return
      if (e.key === "Escape") closeBox()
      if (e.key === "ArrowLeft") go(idx - 1)
      if (e.key === "ArrowRight") go(idx + 1)
    })
    go(0)
  })

  /* ---------- Open-source dialog ---------- */
  const trigger = document.querySelector(".oss-trigger")
  const overlay = document.querySelector(".dialog-overlay")
  const dialog = document.querySelector(".dialog")
  if (trigger && dialog) {
    function open() {
      overlay.hidden = dialog.hidden = false
      document.body.style.overflow = "hidden"
      dialog.querySelector(".close").focus()
      if (reduce()) return
      gsap.fromTo(overlay, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1 })
      gsap.fromTo(dialog, { autoAlpha: 0, scale: 0.95 }, { autoAlpha: 1, scale: 1, duration: 0.1, ease: "power1.out" })
    }
    function close() {
      const done = () => {
        overlay.hidden = dialog.hidden = true
        document.body.style.overflow = ""
        trigger.focus()
      }
      if (reduce()) return done()
      gsap.to(overlay, { autoAlpha: 0, duration: 0.1 })
      gsap.to(dialog, { autoAlpha: 0, scale: 0.95, duration: 0.1, onComplete: done })
    }
    trigger.addEventListener("click", (e) => {
      if (e.target.closest("a")) return // the PR link opens GitHub, not the dialog
      open()
    })
    trigger.addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && !e.target.closest("a")) {
        e.preventDefault()
        open()
      }
    })
    overlay.addEventListener("click", close)
    dialog.querySelector(".close").addEventListener("click", close)
    addEventListener("keydown", (e) => e.key === "Escape" && !dialog.hidden && close())
    // Keep Tab inside the open dialog.
    dialog.addEventListener("keydown", (e) => {
      if (e.key !== "Tab") return
      const f = [...dialog.querySelectorAll("a[href], button")]
      const first = f[0], last = f[f.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    })
  }
})()
