// Behaviour for the static site: theme toggle, screenshot strip + lightbox, dialogs.
// Animation is CSS (styles.css); page transitions are native view transitions. No libraries.
;(function () {
  const root = document.documentElement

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
