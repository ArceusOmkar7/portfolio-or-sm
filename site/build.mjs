// Builds the static HTML site into site/dist from lib/projects.ts, site/src and public/.
// Run from the repo root:  node site/build.mjs
// URLs match the Next.js site (/, /projects, /projects/<slug>, /blog): pages are written as
// projects/<slug>.html etc. and served without the extension (cleanUrls in vercel.json).
// Preview locally with clean URLs:  node site/build.mjs --serve
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync, statSync } from "node:fs"
import { createServer } from "node:http"
import { extname } from "node:path"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const here = dirname(fileURLToPath(import.meta.url))
const repo = join(here, "..")
const out = join(here, "dist")
const GSAP = "https://cdn.jsdelivr.net/npm/gsap@3.15.1/dist/gsap.min.js"

// ---------- Data: the projects array from lib/projects.ts (plain object literal) ----------
const ts = readFileSync(join(repo, "lib/projects.ts"), "utf8")
const marker = "const projects: Project[] = "
const start = ts.indexOf(marker) + marker.length
const projects = new Function(`return ${ts.slice(start, ts.indexOf("\n]\n", start) + 2)}`)()

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c])

// ---------- Shared bits ----------
const icon = {
  github: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/></svg>`,
  linkedin: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>`,
  x: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>`,
  light: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`,
  dark: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>`,
  system: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>`,
  prev: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M15 19l-7-7 7-7"/></svg>`,
  next: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 5l7 7-7 7"/></svg>`,
  close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M6 18L18 6M6 6l12 12"/></svg>`,
  ext: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M7 7h10v10M17 7L7 17"/></svg>`,
}

function layout({ title, description, body }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="icon" href="/favicon.ico">
<script>
  // Set the theme before first paint (same "theme" key next-themes used).
  (function () {
    var t = localStorage.getItem("theme") || "system"
    var dark = t === "dark" || (t === "system" && matchMedia("(prefers-color-scheme: dark)").matches)
    if (dark) document.documentElement.classList.add("dark")
  })()
</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400..700&family=Outfit:wght@400..700&family=Space+Grotesk:wght@400..700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/styles.css">
</head>
<body>
<div class="theme-toggle" role="group" aria-label="Colour theme">
  <button type="button" data-mode="light" aria-label="light" aria-pressed="false">${icon.light}</button><button type="button" data-mode="dark" aria-label="dark" aria-pressed="false">${icon.dark}</button><button type="button" data-mode="system" aria-label="system" aria-pressed="false">${icon.system}</button>
</div>
<div class="page">
${body}
</div>
<div class="grain" aria-hidden="true"></div>
<script src="${GSAP}"></script>
<script src="/assets/app.js"></script>
</body>
</html>
`
}

const chips = (tags, cls = "") => `<div class="chips">${tags.map((t) => `<span class="chip ${cls}">${esc(t)}</span>`).join("")}</div>`

// ---------- Home ----------
const featured = projects.find((p) => p.slug === "gniem")
const home = layout({
  title: "Omkar Mahindrakar",
  description: "Omkar Mahindrakar: student at Navrachana University building ML and backend projects.",
  body: `<main class="home">
  <div class="home-shell">
    <div class="bento">
      <div class="card interactive me">
        <div class="me-top">
          <h1>Omkar Mahindrakar</h1>
          <span class="age">20 M</span>
        </div>
        <p class="loc">Vadodara, Gujarat</p>
        <div class="socials">
          <a href="https://github.com/ArceusOmkar7" target="_blank" rel="noopener noreferrer" aria-label="GitHub">${icon.github}</a>
          <a href="https://linkedin.com/in/omkar-mahindrakar" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">${icon.linkedin}</a>
          <a href="https://x.com/mightbeomkar" target="_blank" rel="noopener noreferrer" aria-label="X">${icon.x}</a>
        </div>
      </div>

      <div class="card interactive accent kitty">
        <img src="/images/kitty.gif" alt="Kitty">
      </div>

      <div class="card interactive about">
        <h2>About</h2>
        <p>Student at Navrachana University, loves exploring ML/DL stuff. While the models are training I watch anime.</p>
      </div>

      <div class="card interactive featured">
        <div>
          <a href="/projects/${featured.slug}" data-transition="forward" class="group">
            <h3>${esc(featured.name)}</h3>
            <p>All scattered events at one place, near real-time and with AI insights.</p>
            ${chips(["Python", "DuckDB", "BigQuery", "Fast API", "Big Data"])}
          </a>
        </div>
        <a href="/projects" data-transition="forward" class="small-link">View all projects <span class="arr">→</span></a>
      </div>

      <div class="card interactive oss">
        <div class="oss-trigger" role="button" tabindex="0" aria-haspopup="dialog">
          <h3>Open Source</h3>
          <p class="proj">CKAN</p>
          <p class="blurb">Contributed to CKAN - the open data platform powering data.gov, data.gov.uk, and 100+ government portals worldwide.</p>
          <p class="pr">CKAN · <a href="https://github.com/ckan/ckan/pull/9010" target="_blank" rel="noopener noreferrer">PR #9010</a> · Merged ${icon.ext}</p>
        </div>
      </div>

      <div class="card interactive blog-card">
        <a href="/blog" data-transition="forward" class="title">Blog</a>
        <div class="soon"><p>smth cooking...</p></div>
        <a href="/blog" data-transition="forward" class="small-link">View all <span class="arr">→</span></a>
      </div>
    </div>
  </div>
</main>

<div class="dialog-overlay" hidden></div>
<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="oss-title" hidden>
  <button type="button" class="close" aria-label="Close">${icon.close}</button>
  <div class="dialog-body">
    <div class="dialog-head">
      <span class="name" id="oss-title">CKAN</span>
      <span class="merged">Merged</span>
    </div>
    <p class="pr-line"><a href="https://github.com/ckan/ckan/pull/9010" target="_blank" rel="noopener noreferrer">PR #9010 ${icon.ext}</a></p>
    <hr>
    <div class="dialog-sections">
      <section>
        <h4>The Problem</h4>
        <p>CKAN has two maintenance commands, <code>db clean</code> and <code>search-index rebuild</code>. The issue was that after running either of these, the search index could get out of sync with the database, leaving behind orphaned entries, datasets that no longer existed in the DB but were still showing up in search.</p>
      </section>
      <section>
        <h4>What I did</h4>
        <ul>
          <li>Made <code>db clean</code> automatically clear the search index after cleaning the database</li>
          <li>Added orphan removal as default behavior in <code>search-index rebuild</code></li>
          <li>Added a <code>--keep-orphans</code> flag for edge cases where preserving orphans was intentional</li>
          <li>Removed a deprecated <code>-c/--clear</code> flag that was just dead weight</li>
          <li>Wrote tests and updated the docs</li>
        </ul>
      </section>
      <section>
        <h4>The Review Process</h4>
        <p>The maintainer <a href="https://github.com/wardi" target="_blank" rel="noopener noreferrer">@wardi</a> pushed back on a few things, where changelog entries go, doc changes that weren't needed, etc. Fair feedback. Iterated, pushed the fixes, got it merged.</p>
      </section>
      <section>
        <h4>Impact</h4>
        <p>CKAN powers data.gov, data.gov.uk, and 100+ government open data portals worldwide. Small fix, real codebase.</p>
      </section>
    </div>
  </div>
</div>`,
})

// ---------- Projects list ----------
const projectsPage = layout({
  title: "Projects · Omkar Mahindrakar",
  description: "Projects by Omkar Mahindrakar.",
  body: `<main class="inner">
  <div class="inner-wrap">
    <a href="/" data-transition="back" class="back"><span class="arr">←</span> Home</a>
    <h1 class="page-title">Projects</h1>
    <p class="page-sub">Things I've built — some ship, some never will.</p>
    <div class="project-grid">
${projects
  .map(
    (p) => `      <a href="/projects/${p.slug}" data-transition="forward" class="project-card">
        <div>
          <div class="head"><h2>${esc(p.name)}</h2><span class="type-pill type-${p.type.toLowerCase().replace(/ /g, "-")}">${esc(p.type)}</span></div>
          <p class="desc">${esc(p.description)}</p>
        </div>
        <div class="foot">
          ${chips(p.tags)}
          <span class="view">View project <span class="arr">→</span></span>
        </div>
      </a>`
  )
  .join("\n")}
    </div>
  </div>
</main>`,
})

// ---------- Project detail ----------
function carousel(p) {
  if (!p.images.length) return ""
  const many = p.images.length > 1
  const alt = (i) => `${esc(p.name)} screenshot ${i + 1}`
  return `<div class="carousel-wrap">
      <div class="carousel">
        <button type="button" class="open" aria-label="Open screenshots full screen">
          <div class="track">
            ${p.images.map((src, i) => `<div class="slide"><img src="${esc(src)}" alt="${alt(i)}" ${i ? 'loading="lazy"' : ""}></div>`).join("\n            ")}
          </div>
        </button>
        ${
          many
            ? `<button type="button" class="round-btn prev" aria-label="Previous image">${icon.prev}</button>
        <button type="button" class="round-btn next" aria-label="Next image">${icon.next}</button>
        <div class="dots">${p.images.map((_, i) => `<button type="button" aria-label="Go to image ${i + 1}" aria-current="${i === 0}"></button>`).join("")}</div>`
            : ""
        }
      </div>
      <div class="lightbox" role="dialog" aria-modal="true" aria-label="${esc(p.name)} screenshots" hidden>
        <div class="frame">
          <img src="${esc(p.images[0])}" alt="${alt(0)}">
          ${
            many
              ? `<button type="button" class="round-btn prev" aria-label="Previous image">${icon.prev}</button>
          <button type="button" class="round-btn next" aria-label="Next image">${icon.next}</button>`
              : ""
          }
          <button type="button" class="close" aria-label="Close">${icon.close}</button>
        </div>
      </div>
    </div>`
}

const section = (title, text) => `<section class="pd-section"><h2>${title}</h2><p>${esc(text)}</p></section>`

const projectPage = (p) =>
  layout({
    title: `${p.name} · Omkar Mahindrakar`,
    description: p.description,
    body: `<main class="inner">
  <article class="inner-wrap">
    <a href="/projects" data-transition="back" class="back"><span class="arr">←</span> Projects</a>
    <header class="pd-header">
      <div class="pd-titlebar">
        <h1>${esc(p.name)}</h1>
        <div class="pd-links">
          ${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">Live ↗</a>` : ""}
          ${p.github ? `<a href="${esc(p.github)}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>` : ""}
        </div>
      </div>
      <p class="pd-desc">${esc(p.description)}</p>
      ${carousel(p)}
      ${chips(p.tags, "lg")}
    </header>
    <hr class="rule">
    ${section("The Problem / Motivation", p.problem)}
    ${section("What I Built", p.what)}
    ${section("Tech Decisions (Why X over Y)", p.techDecisions)}
    ${section("Results / Numbers", p.results)}
  </article>
</main>`,
  })

// ---------- Blog ----------
const blogPage = layout({
  title: "Blog · Omkar Mahindrakar",
  description: "Thoughts, notes, and things I've learned.",
  body: `<main class="inner">
  <div class="inner-wrap">
    <a href="/" data-transition="back" class="back"><span class="arr">←</span> Home</a>
    <h1 class="page-title">Blog</h1>
    <p class="page-sub">Thoughts, notes, and things I've learned.</p>
    <div class="soon-box">
      <p class="big">Coming soon</p>
      <p class="small">Writing in progress. Stay tuned.</p>
      <img src="/images/chopper.gif" alt="Chopper" width="200" height="200">
    </div>
  </div>
</main>`,
})

// ---------- Write ----------
rmSync(out, { recursive: true, force: true })
const write = (rel, html) => {
  const file = join(out, rel)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, html)
}
write("index.html", home)
write("projects.html", projectsPage)
for (const p of projects) write(`projects/${p.slug}.html`, projectPage(p))
write("blog.html", blogPage)
cpSync(join(here, "src"), join(out, "assets"), { recursive: true })
cpSync(join(repo, "public/images"), join(out, "images"), { recursive: true })
cpSync(join(repo, "app/favicon.ico"), join(out, "favicon.ico"))
console.log(`Built ${3 + projects.length} pages into site/dist`)

// ---------- Optional local preview that mimics Vercel's cleanUrls ----------
if (process.argv.includes("--serve")) {
  const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".jpg": "image/jpeg", ".gif": "image/gif", ".ico": "image/x-icon" }
  createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, "http://x").pathname)
    const candidates = [join(out, path), join(out, `${path}.html`), join(out, path, "index.html")]
    const file = candidates.find((f) => f.startsWith(out) && existsSync(f) && statSync(f).isFile())
    if (!file) return res.writeHead(404).end("Not found")
    res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream" })
    res.end(readFileSync(file))
  }).listen(3124, "127.0.0.1", () => console.log("Preview: http://127.0.0.1:3124"))
}
