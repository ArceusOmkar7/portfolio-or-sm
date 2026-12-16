// Renders the site's images that are drawn from HTML, with local Chrome (real Bricolage Grotesque):
//   - public/icon-512.png, public/apple-touch-icon.png from public/logo.svg
//   - public/og/*.png, the 1200x630 link-preview cards, from content/og.json (written by build.mjs)
// Run `npm run build` first, then `node tools/render.mjs`, then `python tools/images.py` (favicon.ico).
// Set CHROME to override the browser path.
import { spawn } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const pub = join(root, "public")
const chromePath = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe"
const logo = readFileSync(join(pub, "logo.svg"), "utf8")
const meta = JSON.parse(readFileSync(join(root, "content", "og.json"), "utf8"))
const INK = "#17181e"
const FONT = `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&family=Outfit:wght@400..600&display=block">`
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])
const dataUri = (path) => `data:image/webp;base64,${readFileSync(path).toString("base64")}`

const base = `*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;overflow:hidden;background:#E7EAEE radial-gradient(#C2C7D0 1.6px,transparent 2px) 0 0/26px 26px;font-family:Outfit,sans-serif;color:${INK}}
h1{font-family:"Bricolage Grotesque",sans-serif;font-weight:800;letter-spacing:-.045em;line-height:.9}
.card{position:absolute;inset:34px 44px 46px 34px;border:5px solid ${INK};border-radius:38px;box-shadow:12px 12px 0 ${INK};overflow:hidden}
.tiles{display:flex;gap:12px}
.tiles span{display:grid;place-items:center;width:64px;height:78px;border:4px solid ${INK};border-radius:16px;box-shadow:5px 5px 0 ${INK};font:800 42px/1 "Bricolage Grotesque"}
.url{font:600 24px/1 Outfit;display:flex;align-items:center;gap:12px}
.url svg{width:44px;height:44px}`
const C = meta.colours
const tile = (l, c) => `<span style="background:${c}">${l}</span>`

// Home: everything that matters sits in the centre, so square crops (WhatsApp, Slack) keep it.
const homeHtml = `<style>${base}
.card{background:${C.yellow};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;text-align:center}
h1{font-size:118px}
.role{font:700 36px/1.2 "Bricolage Grotesque";letter-spacing:-.01em}
.url{position:absolute;bottom:26px;left:0;right:0;justify-content:center;font-size:22px}</style>
<div class="card">
  <div class="tiles">${tile("o", "#fff")}${tile("m", C.mint)}${tile("k", C.lilac)}${tile("a", C.salmon)}${tile("r", C.sky)}</div>
  <h1>Omkar<br>Mahindrakar</h1>
  <p class="role">ML / AI and backend engineer</p>
  <p class="url">omkarmahindrakar.tech</p>
</div>`

// Project: name and description on the project's colour, its first screenshot tilted on the right.
const projectHtml = (p) => {
  const img = p.image && join(pub, p.image.replace(/\.(png|jpe?g)$/i, "-800.webp").slice(1))
  const shot = img && existsSync(img)
  const long = p.name.length > 14
  return `<style>${base}
.card{background:${C[p.colour]};padding:54px 56px;display:flex;flex-direction:column;gap:22px}
.meta{display:flex;gap:12px;font:600 22px/1 Outfit}
.meta span{padding:8px 16px;border:3px solid ${INK};border-radius:999px;background:#fff}
.meta span+span{background:rgba(255,255,255,.45)}
h1{font-size:${long ? 78 : 104}px;max-width:${shot ? 600 : 1000}px}
.desc{font:400 27px/1.4 Outfit;max-width:${shot ? 560 : 900}px;color:#2b2d36}
.url{margin-top:auto}
.shot{position:absolute;left:690px;top:96px;width:620px;border:5px solid ${INK};border-radius:20px;box-shadow:10px 10px 0 ${INK};background:#fff;transform:rotate(-4deg);overflow:hidden}
.shot img{display:block;width:100%}</style>
<div class="card">
  <div class="meta"><span>${esc(p.type)}</span>${p.period ? `<span>${esc(p.period)}</span>` : ""}</div>
  <h1>${esc(p.name)}</h1>
  <p class="desc">${esc(p.description)}</p>
  <p class="url">${logo}omkarmahindrakar.tech/projects</p>
  ${shot ? `<div class="shot"><img src="${dataUri(img)}"></div>` : ""}
</div>`
}

const profile = mkdtempSync(join(tmpdir(), "render-"))
const port = 9334
const chrome = spawn(chromePath, ["--headless=new", "--disable-gpu", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "about:blank"])
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

try {
  let targets
  for (let i = 0; i < 40 && !targets; i++) {
    await sleep(250)
    try {
      targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json()
    } catch {}
  }
  const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl)
  await new Promise((r) => (ws.onopen = r))
  let id = 0
  const pending = new Map()
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data)
    if (d.id && pending.has(d.id)) pending.get(d.id)(d), pending.delete(d.id)
  }
  const send = (method, params = {}) => new Promise((r) => { const n = ++id; pending.set(n, r); ws.send(JSON.stringify({ id: n, method, params })) })

  async function shoot(body, width, height, out, transparent = false) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false })
    await send("Emulation.setDefaultBackgroundColorOverride", transparent ? { color: { r: 0, g: 0, b: 0, a: 0 } } : {})
    const html = `<!doctype html><html><head><meta charset="utf-8">${FONT}</head><body>${body}</body></html>`
    await send("Page.navigate", { url: "data:text/html;base64," + Buffer.from(html).toString("base64") })
    await sleep(400)
    await send("Runtime.evaluate", {
      expression: `document.fonts.ready.then(() => Promise.all(['800 20px "Bricolage Grotesque"', '400 20px Outfit', '600 20px Outfit'].map((f) => document.fonts.load(f)))).then(() => Promise.all([...document.images].map((i) => i.decode())))`,
      awaitPromise: true,
    })
    await sleep(200)
    const shot = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width, height, scale: 1 } })
    writeFileSync(out, Buffer.from(shot.result.data, "base64"))
    console.log("wrote", out.slice(root.length + 1))
  }

  // Icons. Apple touch icons get no transparency, so they sit on the site's background colour.
  for (const [file, size, bg] of [["icon-512.png", 512, null], ["apple-touch-icon.png", 180, "#E7EAEE"]]) {
    const pad = bg ? Math.round(size * 0.1) : 0
    await shoot(`<style>html,body{margin:0;background:${bg || "transparent"}}svg{display:block;width:${size - 2 * pad}px;height:${size - 2 * pad}px;margin:${pad}px}</style>${logo}`, size, size, join(pub, file), !bg)
  }

  // Link-preview cards.
  mkdirSync(join(pub, "og"), { recursive: true })
  await shoot(homeHtml, 1200, 630, join(pub, "og", "home.png"))
  for (const p of meta.projects) await shoot(projectHtml(p), 1200, 630, join(pub, "og", `${p.slug}.png`))
  ws.close()
} finally {
  chrome.kill()
  await sleep(300)
  rmSync(profile, { recursive: true, force: true })
}
