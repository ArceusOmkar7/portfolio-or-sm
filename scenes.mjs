// Markup for the site's big scenes: the project-switching hero, the Teamsheet scroll story, the Cadence glove replay,
// the microalgae tiles and the receipt footer. Everything here must read properly without JavaScript;
// src/hero.js, story.js, lab.js, tiles.js and extras.js only add motion on top.

export default function scenes({ esc, img, icon, socials, chips, roll, projects, CONTACT, SOCIAL }) {
  const by = Object.fromEntries(projects.map((p) => [p.slug, p]))
  const team = by.teamsheet, cad = by.cadence, algae = by["microalgae-segmentation"]
  const [, ensemble, model, market] = team.figures[0].rows.map((r) => r[1])
  const [guess] = team.figures[0].rows[0].slice(1)

  const contactHref = CONTACT.email ? `mailto:${CONTACT.email}` : SOCIAL.linkedin
  const contactAttrs = CONTACT.email ? "" : ' target="_blank" rel="noopener"'
  const contactBtn = (label = CONTACT.email ? "Email me" : "Message me") => `<a class="btn primary" href="${contactHref}"${contactAttrs}>${roll(label)} ${icon.ext}</a>`
  const resumeBtn = CONTACT.resume ? `<a class="btn" href="${CONTACT.resume}" target="_blank" rel="noopener">${roll("Resume")} ${icon.ext}</a>` : ""

  /* ---------- Hero ---------- */
  const line = (words) => words.map((w) => `<span class="ln">${esc(w)}</span>`).join(" ")
  const states = [
    {
      key: "me", tab: "Me", colour: "yellow", href: "/", note: "psst, drag these",
      top: `<p class="hello">Hi, I'm</p><h1 class="mega name">${line(["Omkar", "Mahindrakar"])}</h1>`,
      copy: `<p class="role">I build ML models and the backends that serve them.</p>
        <p class="sub">Final-year CSE at Navrachana University, Vadodara. Looking for a 6-month internship from <span data-scribble="underline" data-scribble-late>January 2027</span>.</p>
        <div class="hero-links">${contactBtn()}${resumeBtn}${socials("socials big")}</div>`,
    },
    {
      key: "teamsheet", tab: "Teamsheet", colour: team.colour, href: "/projects/teamsheet", note: "it's live, go try it",
      top: `<p class="hello">Teamsheet</p><h2 class="mega">${line(["Predict", "Kickoff"])}</h2>`,
      copy: `<p class="role">${esc(team.description)}</p>
        <div class="hero-links"><a class="btn primary" href="/projects/teamsheet">${roll("Case study")} ${icon.arrow}</a><a class="btn" href="${esc(team.url)}" target="_blank" rel="noopener">${roll("Open the app")} ${icon.ext}</a></div>`,
    },
    {
      key: "cadence", tab: "Cadence", colour: cad.colour, href: "/projects/cadence", note: "I wrote its software",
      top: `<p class="hello">Cadence</p><h2 class="mega">${line(["Read", "Swings"])}</h2>`,
      copy: `<p class="role">A sensor glove for table tennis. It names the stroke you just played, live in the browser.</p>
        <div class="hero-links"><a class="btn primary" href="/projects/cadence">${roll("Case study")} ${icon.arrow}</a><a class="btn" href="#swings">${roll("Play a real stroke")}</a></div>`,
    },
    {
      key: "algae", tab: "Microalgae", colour: algae.colour, href: "/projects/microalgae-segmentation", note: "up to 3,500 in one photo",
      top: `<p class="hello">Microalgae research</p><h2 class="mega">${line(["Count", "Cells"])}</h2>`,
      copy: `<p class="role">Finding and counting cells in dense <i>Chlorella</i> microscope images, with a team of six.</p>
        <div class="hero-links"><a class="btn primary" href="/projects/microalgae-segmentation">${roll("The research")} ${icon.arrow}</a></div>`,
    },
  ]
  const hero = `<section class="hero" data-hero aria-label="Introduction">
    <div class="hero-bg c-yellow" aria-hidden="true"></div>
    <div class="hero-stage" aria-hidden="true"></div>
    <div class="hero-panels">
      ${states.map((s, i) => `<div class="hero-panel${i ? "" : " on"}" id="hero-${s.key}" data-key="${s.key}" data-colour="${s.colour}"${i ? " hidden" : ""}>
        <div class="hero-head">${s.top}</div>
        <div class="hero-copy">${s.copy}</div>
        <p class="hand hero-note" aria-hidden="true">${esc(s.note)}</p>
      </div>`).join("\n      ")}
    </div>
    <div class="hero-spot" aria-hidden="true"></div>
    <nav class="hero-tabs" aria-label="Me and three projects">
      ${states.map((s, i) => `<a class="hero-tab c-${s.colour}" href="${s.href}" id="tab-${s.key}" data-key="${s.key}"${i ? "" : ' aria-current="true"'}><i></i><span>${s.tab}</span></a>`).join("\n      ")}
    </nav>
  </section>`

  /* ---------- Teamsheet scroll story ---------- */
  const X = (v) => (((v - 1) / 0.1) * 100).toFixed(2)
  const rows = [
    ["Guessing (equal odds)", guess],
    ["My earlier ML ensemble", ensemble],
    ["Teamsheet", model, true],
    ["Bookmaker odds", market],
  ]
  const story = `<section class="story" data-story aria-labelledby="story-title">
    <div class="story-pin">
      <div class="story-card c-mint"><div class="story-in">
        <div class="story-text">
          <p class="kicker"><span class="live"><i></i>Live</span> <a href="/projects/teamsheet" id="story-title">Teamsheet</a></p>
          <div class="story-steps">
            <div class="story-step on"><h2>7,980 matches.</h2><p>One dot each. 21 Premier League seasons of results and odds, from 2005/06 to 2025/26.</p></div>
            <div class="story-step"><h2>Judged on 380.</h2><p>Every match of 2025/26, forecast using only what was known before kick-off. I ran it afterwards, so call it a retrospective check.</p></div>
            <div class="story-step"><h2>Nearly the bookie.</h2><p>Log loss went from ${ensemble} to <b>${model}</b>. Bookmaker odds sit at ${market}, still slightly ahead, so I claim no edge.</p>
              <p class="story-links"><a class="btn primary" href="/projects/teamsheet">${roll("Case study")} ${icon.arrow}</a><a class="btn" href="${esc(team.url)}" target="_blank" rel="noopener">${roll("Open the app")} ${icon.ext}</a></p></div>
          </div>
        </div>
        <figure class="story-plot">
          <canvas aria-hidden="true"></canvas>
          <div class="dotplot">
            <ol>${rows.map(([l, v, hi]) => `<li${hi ? ' class="hi"' : ""} style="--x:${X(v)}%"><i></i><span class="tag${v > 1.05 ? " left" : ""}"><b>${v}</b> ${esc(l)}</span></li>`).join("")}</ol>
            <div class="dotplot-axis" aria-hidden="true">${[1, 1.02, 1.04, 1.06, 1.08, 1.1].map((t) => `<span style="--x:${X(t)}%">${t.toFixed(2)}</span>`).join("")}</div>
            <figcaption>Win/draw/loss log loss on the same 380 matches. Further left is better. Zoomed in: the axis starts at 1.00, not zero.</figcaption>
          </div>
        </figure>
      </div></div>
    </div>
  </section>`

  /* ---------- Cadence: play back a real stroke ---------- */
  const NAMES = [["forehand_drive", "Forehand"], ["backhand_drive", "Backhand"], ["smash", "Smash"], ["push", "Push"]]
  const lab = (onPage) => `<section class="card c-salmon lab" id="swings" data-lab aria-labelledby="lab-title">
    <div class="lab-text">
      <p class="kicker">${onPage ? "Try it" : `<a href="/projects/cadence">Cadence</a>`}</p>
      <h2 id="lab-title">Play back a real stroke.</h2>
      <p>These 39 strokes were recorded with the glove. The model running on this page was trained without them. Pick a square and see if it gets the stroke right.</p>
      <div class="lab-picks" hidden>
        ${NAMES.map(([k, n]) => `<div class="lab-row" data-label="${k}"><span>${n}</span><div class="lab-cells"></div></div>`).join("")}
        <p class="lab-score" aria-live="polite"></p>
      </div>
      <noscript><p>This demo needs JavaScript. The <a href="/projects/cadence">project page</a> has the results.</p></noscript>
    </div>
    <div class="lab-view">
      <div class="lab-stage" aria-hidden="true"></div>
      <div class="lab-verdict" role="status"></div>
      <button type="button" class="lab-speed" hidden>Slow motion</button>
      <canvas class="lab-trace" aria-hidden="true"></canvas>
      <ol class="lab-bars" aria-hidden="true">${[...NAMES, ["none", "No stroke"]].map(([k, n]) => `<li data-k="${k}"><span>${n}</span><i><b></b></i><em></em></li>`).join("")}</ol>
      <p class="fine">The glove's tilt and turn come from its sensors. Where the arm sits in space is animated, since the glove doesn't measure that. All strokes are from one player.</p>
    </div>
  </section>`

  /* ---------- Microalgae: tile the image ---------- */
  const tiles = (onPage) => `<section class="card c-sky tiles" data-tiles aria-labelledby="tiles-title">
    <div class="tiles-text">
      <p class="kicker">${onPage ? "The idea" : `<a href="/projects/microalgae-segmentation">Microalgae research</a>`}</p>
      <h2 id="tiles-title">Too many cells? Cut the picture up.</h2>
      <p>One microscope image can hold about 3,500 <i>Chlorella</i> cells. Splitting it into tiles before looking for cells took our score from 0.591 to 0.944.</p>
      <dl class="tiles-nums">
        <div><dt>mask mAP@50</dt><dd data-from="0.591" data-to="0.944">0.944</dd></div>
        <div><dt>cells drawn here</dt><dd data-count="3500">3,500</dd></div>
      </dl>
      <button type="button" class="btn tiles-btn" hidden>${roll("Put it back together")}</button>
    </div>
    <figure><canvas width="800" height="800" role="img" aria-label="Illustration: a round microscope view packed with green cells, cut into sixteen tiles"></canvas>
      <figcaption>A drawing, not one of our images. The research isn't published yet.</figcaption></figure>
  </section>`

  /* ---------- Receipt ---------- */
  // Real Code 39 bars, so a scanner app reads "HIRE OMKAR".
  const C39 = Object.fromEntries("H wnnnnwwnn,I nnwnnwwnn,R wnnnnnwwn,E wnnnwwnnn,O wnnnwnnwn,M wnwnnnnwn,K wnnnnnnww,A wnnnnwnnw,_ nwwnnnwnn,* nwnnwnwnn".split(",").map((e) => [e[0] === "_" ? " " : e[0], e.slice(2)]))
  const code39 = (text) => {
    let x = 0, bars = ""
    for (const ch of `*${text}*`) {
      ;[...C39[ch]].forEach((w, i) => { const wd = w === "w" ? 3 : 1; if (i % 2 === 0) bars += `<rect x="${x}" width="${wd}" height="40"/>`; x += wd })
      x += 1
    }
    return `<svg class="barcode" viewBox="0 0 ${x - 1} 40" preserveAspectRatio="none" aria-hidden="true" shape-rendering="crispEdges">${bars}</svg>`
  }
  const receipt = `<section class="receipt-wrap" aria-labelledby="receipt-title">
    <div class="receipt-slot" aria-hidden="true"></div>
    <div class="receipt" data-receipt>
      <h2 id="receipt-title">Omkar Mahindrakar</h2>
      <p>Vadodara, India</p>
      <dl>
        <div><dt>1 x Merged CKAN pull request</dt><dd>1</dd></div>
        <div><dt>3 x University table tennis gold</dt><dd>3</dd></div>
        <div><dt>${projects.length} x Projects</dt><dd>${projects.length}</dd></div>
        <div><dt>Premier League matches</dt><dd>7,980</dd></div>
        <div><dt>Sleep</dt><dd>0.00</dd></div>
        <div class="total"><dt>Total due</dt><dd>1 internship</dd></div>
      </dl>
      <p>6 months, from January 2027</p>
      <div class="receipt-links">${contactBtn(CONTACT.email ? "Email me" : "Message me on LinkedIn")}${resumeBtn}</div>
      ${code39("HIRE OMKAR")}
      <p class="fine">Thank you, please come again</p>
    </div>
  </section>`

  return { hero, story, lab, tiles, receipt, contactBtn, resumeBtn }
}
