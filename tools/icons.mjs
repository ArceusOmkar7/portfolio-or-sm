// Renders public/logo.svg to the PNG icons with local Chrome (so the Bricolage Grotesque letters are
// real, not a fallback font). Run after changing the logo, then `python tools/images.py` for favicon.ico.
//   node tools/icons.mjs
// Writes public/icon-512.png and public/apple-touch-icon.png. Set CHROME to override the browser path.
import { spawn } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const chromePath = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe"
const svg = readFileSync(join(root, "public", "logo.svg"), "utf8")
const profile = mkdtempSync(join(tmpdir(), "icons-"))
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

  // Apple touch icons get no transparency, so they sit on the site's background colour.
  for (const [file, size, bg] of [["icon-512.png", 512, "transparent"], ["apple-touch-icon.png", 180, "#E7EAEE"]]) {
    const pad = bg === "transparent" ? 0 : Math.round(size * 0.1)
    const html = `<!doctype html><html><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,800&display=block">
      <style>html,body{margin:0;background:${bg}}svg{display:block;width:${size - 2 * pad}px;height:${size - 2 * pad}px;margin:${pad}px}</style></head><body>${svg}</body></html>`
    await send("Emulation.setDeviceMetricsOverride", { width: size, height: size, deviceScaleFactor: 1, mobile: false })
    await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } })
    await send("Page.navigate", { url: "data:text/html;base64," + Buffer.from(html).toString("base64") })
    await sleep(500)
    await send("Runtime.evaluate", { expression: "document.fonts.ready.then(() => document.fonts.load('800 20px \"Bricolage Grotesque\"'))", awaitPromise: true })
    await sleep(300)
    const shot = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: size, height: size, scale: 1 } })
    writeFileSync(join(root, "public", file), Buffer.from(shot.result.data, "base64"))
    console.log("wrote public/" + file)
  }
  ws.close()
} finally {
  chrome.kill()
  await sleep(300)
  rmSync(profile, { recursive: true, force: true })
}
