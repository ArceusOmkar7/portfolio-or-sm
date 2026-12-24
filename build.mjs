// Builds the static site into dist/ from content/projects.mjs, src/ and public/.
//   npm run build   (node build.mjs)
//   npm run dev     (node build.mjs --serve: build, then preview with clean URLs on :3124)
// Pages are written as projects/<slug>.html etc. and served without the extension
// (cleanUrls in vercel.json), so the URLs are /, /projects, /projects/<slug>, /blog.
// Images: run `python tools/images.py` after adding screenshots (WebP copies, sizes, social cards).
import { createHash } from "node:crypto"
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync, statSync, readdirSync } from "node:fs"
import { createServer } from "node:http"
import { dirname, extname, join } from "node:path"
import { fileURLToPath } from "node:url"
import projects from "./content/projects.mjs"
import makeScenes from "./scenes.mjs"

const root = dirname(fileURLToPath(import.meta.url))
const out = join(root, "dist")
// CSS and JS live in a folder named after their content. Browsers keep these files for hours, so with fixed names a returning
// visitor would get the new page with the old styles. A new name per change makes that impossible.
const srcFiles = readdirSync(join(root, "src"), { recursive: true }).map(String).filter((f) => statSync(join(root, "src", f)).isFile()).sort()
const ASSETS = `/assets/${srcFiles.reduce((h, f) => h.update(f).update(readFileSync(join(root, "src", f))), createHash("sha256")).digest("hex").slice(0, 10)}`
const SITE = "https://www.omkarmahindrakar.tech"
const NAME = "Omkar Mahindrakar"
const sizesFile = join(root, "content", "image-sizes.json")
// The logo (public/logo.svg) is inlined in the header so its tiles can animate on hover.
const LOGO = readFileSync(join(root, "public", "logo.svg"), "utf8")
  .trim()
  .replace(/ role="img" aria-label="om"/, ' aria-hidden="true" focusable="false"')
const sizes = existsSync(sizesFile) ? JSON.parse(readFileSync(sizesFile, "utf8")) : {}

const SOCIAL = {
  github: "https://github.com/ArceusOmkar7",
  linkedin: "https://www.linkedin.com/in/omkar-mahindrakar",
  x: "https://x.com/mightbeomkar",
}
// Where "contact me" goes. Set email (and a resume PDF path under public/, e.g. "/resume.pdf") to show them everywhere;
// while they are empty the contact buttons open LinkedIn and no resume button is drawn.
const CONTACT = { email: "omkarmahindrakar24@gmail.com", resume: "/omkar-mahindrakar-resume.pdf" }
// Card colours. Keep in step with the --c-* variables in src/styles.css (used for the social images).
const COLOURS = { yellow: "#FFD447", mint: "#8EE3C2", lilac: "#C5B8FF", salmon: "#FF9E8A", sky: "#8CCBFF" }

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c])

// ---------- Images ----------
// Pages use the WebP copies made by tools/images.py, with their real width/height (no layout shift).
const webp = (src, small) => src.replace(/\.(png|jpe?g|gif)$/i, small ? "-800.webp" : ".webp")
function img(src, alt, { sizesAttr = "100vw", eager = false, cls = "" } = {}) {
  const full = webp(src)
  const dim = sizes[full]
  const common = `alt="${esc(alt)}"${cls ? ` class="${cls}"` : ""} loading="${eager ? "eager" : "lazy"}" decoding="async"`
  if (!dim) return `<img src="${esc(src)}" ${common}>`
  const srcset = dim[0] > 800 && !/\.gif$/i.test(src) ? ` srcset="${webp(src, true)} 800w, ${full} ${dim[0]}w" sizes="${sizesAttr}"` : ""
  return `<img src="${full}"${srcset} width="${dim[0]}" height="${dim[1]}" ${common}>`
}

// ---------- Icons ----------
const icon = {
  github: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/></svg>`,
  linkedin: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>`,
  x: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>`,
  light: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`,
  dark: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>`,
  prev: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 19l-7-7 7-7"/></svg>`,
  next: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>`,
  close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 18L18 6M6 6l12 12"/></svg>`,
  arrow: `<svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`,
  ext: `<svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M8 7h9v9"/></svg>`,
}

const socials = (cls = "socials") => `<div class="${cls}">
  <a href="${SOCIAL.github}" target="_blank" rel="noopener me" aria-label="GitHub">${icon.github}</a>
  <a href="${SOCIAL.linkedin}" target="_blank" rel="noopener me" aria-label="LinkedIn">${icon.linkedin}</a>
  <a href="${SOCIAL.x}" target="_blank" rel="noopener me" aria-label="X (Twitter)">${icon.x}</a>
</div>`

// A label that rolls up and is replaced by its own copy on hover (CSS only; the copy is a pseudo-element).
const roll = (t) => `<span class="roll" data-t="${esc(t)}"><span>${esc(t)}</span></span>`
const chips = (tags) => `<ul class="chips">${tags.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`

const scene = makeScenes({ esc, img, icon, socials, chips, roll, projects, CONTACT, SOCIAL })

// ---------- Page shell ----------
// The inline script runs before first paint. It applies the saved theme (or the device's), and:
//   js        scroll reveals may hide things (removed again if app.js has not started within 4 s)
//   intro     first page of a browser session: plays the CSS loader
//   vt        this page was opened from a project card, which grows into the page header (see styles.css). `growing` only meanwhile.
const headScript = `(function(){var d=document.documentElement,t;try{t=localStorage.getItem("theme")}catch(e){}
if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
if(t==="dark")d.classList.add("dark");
var calm=matchMedia("(prefers-reduced-motion: reduce)").matches;
if(!calm&&"IntersectionObserver"in window){d.classList.add("js");setTimeout(function(){window.__up||d.classList.remove("js")},4000)}
try{if(!sessionStorage.getItem("seen")&&!calm){d.classList.add("intro");setTimeout(function(){d.classList.remove("intro")},3200)}sessionStorage.setItem("seen","1")}catch(e){}
var slug=function(u){return u&&(new URL(u,location.href).pathname.match(/^\\/projects\\/([^/]+)$/)||[])[1]},grow="";
addEventListener("click",function(e){var c=e.target.closest&&e.target.closest("[data-grow]");grow=c?c.getAttribute("data-grow"):""},true);
addEventListener("pageswap",function(e){var v=e.viewTransition,a=e.activation,c=grow&&!calm&&a&&a.navigationType==="push"&&slug(a.entry.url)===grow&&document.querySelector('a[data-grow="'+grow+'"]');grow="";if(!v)return;
if(!c){v.skipTransition();return}c.style.viewTransitionName="grow";var f=function(){c.style.viewTransitionName=""};v.finished.then(f,f)});
addEventListener("pagereveal",function(e){var v=e.viewTransition,h=document.querySelector(".p-head");if(!v)return;v.ready.catch(function(){});
if(!h){v.skipTransition();return}d.classList.add("vt","growing");d.style.setProperty("--grow",getComputedStyle(h).backgroundColor);h.style.viewTransitionName="grow";
var f=function(){h.style.viewTransitionName="";d.classList.remove("growing")};v.finished.then(f,f)});
})()`

const FONTS = "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&family=Outfit:wght@400..600&family=Gochi+Hand&display=swap"

function layout({ title, description, path, body, og = "/og/home.png", jsonld = [], scripts = [], contact = true, type = "website", robots = "index, follow, max-image-preview:large" }) {
  const url = SITE + path
  return `<!doctype html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<meta name="author" content="${NAME}">
<meta name="robots" content="${robots}">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="${NAME}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}${og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="en_IN">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:creator" content="@mightbeomkar">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${SITE}${og}">
<meta name="theme-color" content="#E7EAEE" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#15161B" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/icon-512.png" type="image/png" sizes="512x512">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<script>${headScript}</script>
<script src="${ASSETS}/app.js" type="module"></script>
${scripts.map((f) => `<script src="${ASSETS}/${f}" type="module"></script>`).join("\n")}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${FONTS}" media="print" onload="this.media='all'">
<noscript><link rel="stylesheet" href="${FONTS}"></noscript>
<link rel="stylesheet" href="${ASSETS}/styles.css">
<link rel="stylesheet" href="${ASSETS}/scenes.css">
${jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join("\n")}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-head">
  <a class="mark" href="/" aria-label="${NAME}, home">${LOGO}</a>
  <nav aria-label="Main">
    <a href="/projects"${path.startsWith("/projects") ? ' aria-current="page"' : ""}>${roll("Projects")}</a>
    <a href="/blog"${path === "/blog" ? ' aria-current="page"' : ""}>${roll("Blog")}</a>
  </nav>
  <div class="theme" role="group" aria-label="Colour theme">
    <button type="button" data-mode="light" aria-label="Light theme" aria-pressed="false">${icon.light}</button>
    <button type="button" data-mode="dark" aria-label="Dark theme" aria-pressed="false">${icon.dark}</button>
  </div>
</header>
${body}
<footer class="site-foot">
  <p>© ${new Date().getFullYear()} ${NAME}, Vadodara, India</p>
  ${!contact ? "" : `<p class="foot-hi">Looking for an ML or backend intern from January 2027? ${scene.contactBtn()}${scene.resumeBtn}</p>`}
  ${socials()}
</footer>
<div class="intro-screen" aria-hidden="true"><div class="intro-tiles">${["o", "m", "k", "a", "r"].map((l, i) => `<span style="--i:${i}">${l}</span>`).join("")}</div></div>
</body>
</html>
`
}

const person = {
  "@type": "Person",
  "@id": `${SITE}/#person`,
  name: NAME,
  url: SITE + "/",
  jobTitle: "ML / AI and backend engineer",
  description: "Final-year B.Tech CSE student building machine learning and backend projects.",
  address: { "@type": "PostalAddress", addressLocality: "Vadodara", addressRegion: "Gujarat", addressCountry: "IN" },
  affiliation: { "@type": "CollegeOrUniversity", name: "Navrachana University", address: "Vadodara, Gujarat, India" },
  knowsAbout: ["Machine learning", "Deep learning", "Computer vision", "Backend engineering", "MLOps", "FastAPI", "PyTorch", "Python"],
  sameAs: Object.values(SOCIAL),
}
const crumbs = (items) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE + path })),
})

// ---------- Home ----------
const showcase = projects[0]
const research = projects.find((p) => p.type === "Research")
const others = projects.filter((p) => p !== showcase)
const home = layout({
  title: `${NAME} | ML / AI and backend engineer`,
  description:
    "Omkar Mahindrakar, final-year CSE student in Vadodara building ML/AI and backend systems. Projects, research and open source. Open to Jan 2027 internships.",
  path: "/",
  jsonld: [
    { "@context": "https://schema.org", "@type": "ProfilePage", url: SITE + "/", mainEntity: person },
    { "@context": "https://schema.org", "@type": "WebSite", url: SITE + "/", name: NAME, author: { "@id": `${SITE}/#person` } },
  ],
  scripts: ["home.js"],
  contact: false, // the hero has the button
  body: `<main id="main" class="home wrap">
  <div class="bento">
    ${scene.hero}

    <div class="card kitty" data-r>
      ${img("/images/kitty.gif", "Jiji, the black cat from Kiki's Delivery Service, dozing on a shop counter, then sitting up to look around", { eager: true })}
    </div>

    <section class="card c-lilac about" data-r>
      <h2>About</h2>
      <p class="big">I like ML and deep learning, and I like shipping things people can actually open. While the models train, I watch anime.</p>
      <p>Off the keyboard: three-time university <button type="button" class="ball-btn" data-ball>table tennis</button> gold medalist.</p>
      <span class="age" title="Age">20</span>
    </section>

    <a class="card c-${showcase.colour} showcase" href="/projects/${showcase.slug}" data-grow="${showcase.slug}" data-r>
      <div class="showcase-text">
        <p class="kicker">Featured project${showcase.url ? ` <span class="live"><i></i>Live</span>` : ""}</p>
        <h2>${esc(showcase.name)}</h2>
        <p>${esc(showcase.description)}</p>
        ${chips(showcase.tags.slice(0, 5))}
        ${
          showcase.stats
            ? `<dl class="mini-stats">${showcase.stats
                .slice(0, 3)
                .map(([v, l]) => `<div><dt>${esc(l)}</dt><dd data-roll>${esc(v)}</dd></div>`)
                .join("")}</dl>`
            : ""
        }
        <span class="cta">${roll("Read the case study")} ${icon.arrow}</span>
      </div>
      <div class="showcase-shots" aria-hidden="true">
        ${img(showcase.images[1].src, "", { sizesAttr: "320px" })}
        ${img(showcase.images[0].src, "", { sizesAttr: "320px" })}
      </div>
    </a>

    ${
      research
        ? `<a class="card c-${research.colour} research" href="/projects/${research.slug}" data-grow="${research.slug}" data-r>
      <h2>Research</h2>
      <p class="what">${esc(research.role)}, ${esc(research.period)}</p>
      <p>Segmenting and counting cells in dense <i>Chlorella</i> microscope images with YOLOv11-seg. Tiling took mask mAP@50 from 0.591 to 0.944.</p>
      <span class="cta">${roll("More")} ${icon.arrow}</span>
    </a>`
        : ""
    }

    <section class="card c-salmon oss" data-r>
      <h2>Open source</h2>
      <p class="what">CKAN <span class="merged" data-scribble="circle">Merged</span></p>
      <p>Fixed stale search results in the open data platform behind data.gov and data.gov.uk.</p>
      <button type="button" class="cta" data-open="oss-dialog" aria-haspopup="dialog">${roll("What I changed")} ${icon.arrow}</button>
    </section>

    <section class="card c-paper all" data-r>
      <h2><a href="/projects">All projects <span class="count">${projects.length}</span></a></h2>
      <ul class="names">
        ${others.map((p) => `<li><a href="/projects/${p.slug}" class="dot-${p.colour}">${esc(p.name)}</a></li>`).join("\n        ")}
      </ul>
    </section>

    <a class="card c-paper blog-card" href="/blog" data-r>
      <h2>Blog</h2>
      <p>First posts are being written.</p>
      <div class="scrawl" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <span class="cta">${roll("Peek")} ${icon.arrow}</span>
    </a>
  </div>
</main>

<dialog class="modal" id="oss-dialog" aria-labelledby="oss-title">
  <button type="button" class="icon-btn close" data-close aria-label="Close">${icon.close}</button>
  <div class="modal-body">
    <div class="modal-head">
      <h2 id="oss-title">CKAN</h2>
      <span class="merged">Merged</span>
    </div>
    <p class="pr-line"><a href="https://github.com/ckan/ckan/pull/9010" target="_blank" rel="noopener">Pull request #9010 on GitHub ${icon.ext}</a></p>
    <section>
      <h3>The problem</h3>
      <p>CKAN has two maintenance commands, <code>db clean</code> and <code>search-index rebuild</code>. After running either, the search index could drift out of sync with the database and keep showing datasets that no longer existed.</p>
    </section>
    <section>
      <h3>What I did</h3>
      <ul>
        <li>Made <code>db clean</code> clear the search index after cleaning the database.</li>
        <li>Made <code>search-index rebuild</code> remove orphaned entries by default.</li>
        <li>Added a <code>--keep-orphans</code> flag for the cases where keeping them is intended.</li>
        <li>Removed the deprecated <code>-c/--clear</code> flag.</li>
        <li>Wrote tests and updated the docs.</li>
      </ul>
    </section>
    <section>
      <h3>Review</h3>
      <p>The maintainer <a href="https://github.com/wardi" target="_blank" rel="noopener">@wardi</a> pushed back on where changelog entries go and on doc changes that weren't needed. Fair feedback. I iterated, pushed the fixes, and it got merged.</p>
    </section>
    <section>
      <h3>Why it matters</h3>
      <p>CKAN powers data.gov, data.gov.uk and many other government open data portals. A small fix, in a real codebase.</p>
    </section>
  </div>
</dialog>`,
})

// ---------- Projects list ----------
const projectCard = (p, i, wide) => `<a href="/projects/${p.slug}" class="card c-${p.colour} pcard${wide ? " wide" : ""}" data-r data-grow="${p.slug}">
        <div class="pcard-text">
          <p class="meta"><span class="type">${esc(p.type)}</span>${p.period ? `<span>${esc(p.period)}</span>` : ""}</p>
          <h2>${esc(p.name)}</h2>
          <p class="desc">${esc(p.description)}</p>
          ${chips(p.tags.slice(0, wide ? 8 : 4))}
        </div>
        ${wide && p.images[0] ? `<div class="pcard-shot" aria-hidden="true">${img(p.images[0].src, "", { sizesAttr: "(min-width: 900px) 420px, 90vw", eager: true })}</div>` : ""}
      </a>`

const projectsPage = layout({
  title: `Projects | ${NAME}`,
  description: `ML, research, backend and AIoT projects by ${NAME}: ${projects
    .slice(0, 5)
    .map((p) => p.name)
    .join(", ")} and more.`,
  path: "/projects",
  jsonld: [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `Projects by ${NAME}`,
      url: SITE + "/projects",
      author: { "@id": `${SITE}/#person` },
      mainEntity: {
        "@type": "ItemList",
        itemListElement: projects.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE}/projects/${p.slug}`, name: p.name })),
      },
    },
    crumbs([["Home", "/"], ["Projects", "/projects"]]),
  ],
  body: `<main id="main" class="wrap list">
    <div class="page-head">
      <h1>Projects</h1>
      <p>Things I've built, from forecasting football to counting algae cells. Some ship, some never will.</p>
    </div>
    <div class="pgrid">
      ${projects.map((p, i) => projectCard(p, i, i === 0)).join("\n      ")}
    </div>
</main>`,
})

// ---------- Project detail ----------
function gallery(p) {
  if (!p.images.length) return ""
  const many = p.images.length > 1
  return `<section class="shots${p.phone ? " phone" : ""}" aria-label="Screenshots">
      <div class="shots-track" tabindex="0" aria-label="Screenshots, scroll sideways">
        ${p.images
          .map(
            (im, i) => `<figure class="shot">
          <button type="button" class="shot-open" data-index="${i}" aria-label="View full size: ${esc(im.caption)}">${img(im.src, im.caption, {
              sizesAttr: p.phone ? "260px" : "(min-width: 900px) 900px, 90vw",
              eager: i === 0,
            })}</button>
          <figcaption>${esc(im.caption)}</figcaption>
        </figure>`
          )
          .join("\n        ")}
      </div>
      ${
        many
          ? `<div class="shots-nav">
        <button type="button" class="icon-btn" data-dir="-1" aria-label="Previous screenshot">${icon.prev}</button>
        <span class="shots-count" aria-live="polite">1 / ${p.images.length}</span>
        <button type="button" class="icon-btn" data-dir="1" aria-label="Next screenshot">${icon.next}</button>
      </div>`
          : ""
      }
    </section>
    <dialog class="lightbox" aria-label="${esc(p.name)} screenshots">
      <figure>
        <img alt="">
        <figcaption></figcaption>
      </figure>
      <button type="button" class="icon-btn close" data-close aria-label="Close">${icon.close}</button>
      ${
        many
          ? `<button type="button" class="icon-btn lb-prev" aria-label="Previous screenshot">${icon.prev}</button>
      <button type="button" class="icon-btn lb-next" aria-label="Next screenshot">${icon.next}</button>`
          : ""
      }
    </dialog>`
}

// Charts and tables drawn in HTML from the numbers in content/projects.mjs (crisp, themeable, readable
// by search engines and screen readers) instead of screenshots of plots.
function figure(f) {
  const head = `<figcaption><strong>${esc(f.title)}</strong>${f.note ? `<span>${esc(f.note)}</span>` : ""}</figcaption>`
  // Values too close together for bars from zero: a dot on a zoomed axis, which must say that it is zoomed.
  if (f.kind === "dots") {
    const [lo, hi] = f.axis
    const x = (v) => `--x:${(((v - lo) / (hi - lo)) * 100).toFixed(2)}%`
    const ticks = Array.from({ length: 6 }, (_, i) => lo + ((hi - lo) * i) / 5)
    return `<figure class="fig dotplot still">${head}
        <ol>${f.rows.map(([label, v, on]) => `<li${on ? ' class="hi"' : ""} style="${x(v)}"><i></i><span class="tag${(v - lo) / (hi - lo) > 0.5 ? " left" : ""}"><b>${v}</b> ${esc(label)}</span></li>`).join("")}</ol>
        <div class="dotplot-axis" aria-hidden="true">${ticks.map((t) => `<span style="${x(t)}">${t.toFixed(2)}</span>`).join("")}</div>
      </figure>`
  }
  if (f.kind === "bars") {
    const max = Math.max(...f.rows.map((r) => r[1]))
    return `<figure class="fig bars" data-r="draw">${head}
        <table><tbody>${f.rows
          .map(
            ([label, v, hi]) =>
              `<tr${hi ? ' class="hi"' : ""}><th scope="row">${esc(label)}</th><td><span class="bar" style="--w:${((v / max) * 100).toFixed(1)}%"></span><span class="val">${v}</span></td></tr>`
          )
          .join("")}</tbody></table>
      </figure>`
  }
  if (f.kind === "table") {
    return `<figure class="fig">${head}
        <div class="table-scroll"><table class="data"><thead><tr>${f.head.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead>
        <tbody>${f.rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`)).join("")}</tr>`).join("")}</tbody></table></div>
      </figure>`
  }
  if (f.kind === "matrix") {
    return `<figure class="fig">${head}
        <div class="table-scroll"><table class="matrix" data-r="draw"><thead><tr><th scope="col"><span>true ↓ / predicted →</span></th>${f.labels
          .map((l) => `<th scope="col">${esc(l)}</th>`)
          .join("")}</tr></thead>
        <tbody>${f.rows
          .map((r, i) => {
            const total = r.reduce((a, b) => a + b, 0)
            return `<tr><th scope="row">${esc(f.labels[i])}</th>${r
              .map((c, j) => {
                const share = total ? c / total : 0
                const cls = [i === j && "diag", share >= 0.35 && "strong"].filter(Boolean).join(" ")
                return `<td${cls ? ` class="${cls}"` : ""} style="--a:${share.toFixed(2)}"><b>${c}</b><small>${Math.round(share * 100)}%</small></td>`
              })
              .join("")}</tr>`
          })
          .join("")}</tbody></table></div>
      </figure>`
  }
  if (f.kind === "flow") {
    const steps = f.steps.map(
      (step, i) =>
        `<li class="flow-step">${step.map((b) => `<span class="flow-box">${esc(b)}</span>`).join("")}${
          f.side && i === f.steps.length - 2 ? `<span class="flow-box side">${esc(f.side)}</span>` : ""
        }</li>`
    )
    return `<figure class="fig">${head}<ol class="flow">${steps.join("")}</ol></figure>`
  }
  return ""
}

const SECTIONS = [
  ["problem", "The problem"],
  ["what", "What I built"],
  ["techDecisions", "Decisions and trade-offs"],
  ["results", "Results"],
]

function projectPage(p, i) {
  const prev = projects[(i - 1 + projects.length) % projects.length]
  const next = projects[(i + 1) % projects.length]
  const links = [
    p.url && { label: "Open live site", href: p.url, primary: true },
    p.github && { label: "Code on GitHub", href: p.github },
    ...(p.links || []),
  ].filter(Boolean)
  const facts = [p.role && ["Role", p.role], p.team && ["Team", p.team], p.period && ["When", p.period], ["Type", p.type]].filter(Boolean)
  return layout({
    title: `${p.name}: ${p.type === "Research" ? "research" : "project"} by ${NAME}`,
    description: p.description,
    path: `/projects/${p.slug}`,
    scripts: p.demo ? ["demo.js"] : [],
    og: `/og/${p.slug}.png`,
    type: "article",
    jsonld: [
      {
        "@context": "https://schema.org",
        "@type": p.github ? "SoftwareSourceCode" : "CreativeWork",
        name: p.name,
        description: p.description,
        url: `${SITE}/projects/${p.slug}`,
        author: { "@type": "Person", "@id": `${SITE}/#person`, name: NAME, url: SITE + "/" },
        keywords: p.tags.join(", "),
        image: `${SITE}/og/${p.slug}.png`,
        ...(p.github ? { codeRepository: p.github } : {}),
        ...(p.url ? { sameAs: p.url } : {}),
      },
      crumbs([["Home", "/"], ["Projects", "/projects"], [p.name, `/projects/${p.slug}`]]),
    ],
    body: `<main id="main" class="wrap detail">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/projects">${icon.prev}Projects</a></nav>
  <article>
    <header class="card c-${p.colour} p-head">
      <h1>${esc(p.name)}</h1>
      <p class="p-desc">${esc(p.description)}</p>
      <dl class="facts">
        ${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("\n        ")}
      </dl>
      ${
        links.length
          ? `<div class="p-links">${links
              .map((l) => `<a class="btn${l.primary ? " primary" : ""}" href="${esc(l.href)}" target="_blank" rel="noopener">${roll(l.label)} ${icon.ext}</a>`)
              .join("")}</div>`
          : ""
      }
    </header>

    ${
      p.stats?.length
        ? `<dl class="stats">
      ${p.stats.map(([v, l]) => `<div class="card c-paper" data-r><dt>${esc(l)}</dt><dd data-roll>${esc(v)}</dd></div>`).join("\n      ")}
    </dl>`
        : ""
    }

    ${gallery(p)}
    ${p.demo ? `<div class="p-demo p-${p.demo}">${scene[p.demo]}</div>` : ""}

    <div class="card c-paper p-body">
      ${SECTIONS.filter(([k]) => p[k])
        .map(([k, h]) => `<section><h2>${h}</h2><div><p>${esc(p[k])}</p></div></section>`)
        .join("\n      ")}
      ${p.figures?.length ? `<section><h2>${p.figures.every((f) => f.kind === "flow") ? "How it works" : "In numbers"}</h2><div class="figs">${p.figures.filter((f) => !f.inStory).map(figure).join("\n")}</div></section>` : ""}
      <section><h2>Built with</h2><div>${chips(p.tags)}</div></section>
    </div>
  </article>

  <nav class="pager" aria-label="More projects">
    <a class="card c-paper" href="/projects/${prev.slug}"><span>Previous</span><strong>${esc(prev.name)}</strong></a>
    <a class="card c-paper next" href="/projects/${next.slug}"><span>Next</span><strong>${esc(next.name)}</strong></a>
  </nav>
</main>`,
  })
}

// ---------- Blog ----------
const blogPage = layout({
  title: `Blog | ${NAME}`,
  description: "Notes on ML, backend engineering and things I've learned building projects. First posts coming soon.",
  path: "/blog",
  jsonld: [crumbs([["Home", "/"], ["Blog", "/blog"]])],
  body: `<main id="main" class="wrap list">
    <div class="page-head">
      <h1>Blog</h1>
      <p>Notes on ML, backend work and things I've learned the hard way.</p>
    </div>
    <div class="card c-lilac soon">
      ${img("/images/chopper.gif", "Chopper from One Piece, waiting", { cls: "soon-img" })}
      <div>
        <h2>The first posts are being written.</h2>
        <p>Meanwhile, the <a href="/projects">project pages</a> have the long versions.</p>
      </div>
    </div>
</main>`,
})

const notFound = layout({
  title: `Page not found | ${NAME}`,
  description: "This page doesn't exist.",
  path: "/404",
  robots: "noindex",
  body: `<main id="main" class="wrap list">
    <div class="card c-salmon soon">
      <div>
        <h1>That page doesn't exist.</h1>
        <p>It may have moved. Try the <a href="/">home page</a> or the <a href="/projects">projects</a>.</p>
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
projects.forEach((p, i) => write(`projects/${p.slug}.html`, projectPage(p, i)))
write("blog.html", blogPage)
write("404.html", notFound)

const today = new Date().toISOString().slice(0, 10)
const urls = ["/", "/projects", ...projects.map((p) => `/projects/${p.slug}`), "/blog"]
write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod></url>`).join("\n")}
</urlset>
`
)
write("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`)
write(
  "site.webmanifest",
  JSON.stringify({
    name: NAME,
    short_name: "Omkar",
    icons: [{ src: "/icon-512.png", sizes: "512x512", type: "image/png" }],
    theme_color: "#FFD447",
    background_color: "#E7EAEE",
    display: "browser",
  })
)
// Metadata for tools/render.mjs, which renders the social preview images.
writeFileSync(
  join(root, "content", "og.json"),
  JSON.stringify(
    {
      colours: COLOURS,
      tagline: "Final-year CSE student in Vadodara building ML models and the backends that serve them.",
      projects: projects.map((p) => ({ slug: p.slug, name: p.name, description: p.description, colour: p.colour, type: p.type, period: p.period, image: p.images[0]?.src })),
    },
    null,
    1
  )
)
cpSync(join(root, "src"), join(out, ASSETS), { recursive: true })
// Ship the WebP copies, not the original screenshots (social cards and icons stay PNG).
cpSync(join(root, "public"), out, { recursive: true, filter: (f) => !/\.(png|jpe?g|gif)$/i.test(f) || /[\\/](og[\\/]|icon-512|apple-touch)/.test(f) })
console.log(`Built ${4 + projects.length} pages into dist/`)

// ---------- Optional local preview that mimics Vercel's cleanUrls ----------
if (process.argv.includes("--serve")) {
  const types = {
    ".html": "text/html",
    ".css": "text/css",
    ".js": "text/javascript",
    ".png": "image/png",
    ".webp": "image/webp",
    ".ico": "image/x-icon",
    ".json": "application/json",
    ".bin": "application/octet-stream",
    ".xml": "application/xml",
    ".txt": "text/plain",
    ".webmanifest": "application/manifest+json",
  }
  createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, "http://x").pathname)
    const candidates = [join(out, path), join(out, `${path}.html`), join(out, path, "index.html")]
    const file = candidates.find((f) => f.startsWith(out) && existsSync(f) && statSync(f).isFile())
    if (!file) return res.writeHead(404, { "content-type": "text/html" }).end(readFileSync(join(out, "404.html")))
    res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream" })
    res.end(readFileSync(file))
  }).listen(3124, "127.0.0.1", () => console.log("Preview: http://127.0.0.1:3124"))
}
