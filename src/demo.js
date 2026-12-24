// The scenes on the project pages. Loaded a screen before they come into view.
const near = (sel, start) => {
  const el = document.querySelector(sel)
  if (!el) return
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return
    io.disconnect()
    start(el).catch((err) => console.warn(`${sel} did not start:`, err)) // the static version stays
  }, { rootMargin: "900px 0px" })
  io.observe(el)
}
near("[data-lab]", async (el) => (await import("./lab.js")).startLab(el))
near("[data-tiles]", async (el) => (await import("./tiles.js")).startTiles(el))

// The story changes the height of the page, so it starts at once.
const story = document.querySelector("[data-story]")
if (story) import("./story.js").then((m) => m.startStory(story)).catch((err) => console.warn("story did not start:", err))
