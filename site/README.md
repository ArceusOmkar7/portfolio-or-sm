# Static HTML site

Plain HTML/CSS/JS port of the Next.js portfolio, same look, animated with GSAP.

```sh
node site/build.mjs           # writes site/dist
node site/build.mjs --serve   # build, then preview at http://127.0.0.1:3124 with clean URLs
```

- `build.mjs` generates every page into `dist/` as `index.html`, `projects.html`, `projects/<slug>.html` and `blog.html`.
  Vercel serves them without the extension (`cleanUrls` in `/vercel.json`), so the URLs match the Next site:
  `/`, `/projects`, `/projects/<slug>`, `/blog`.
- Project content comes from `lib/projects.ts`; images from `public/images`. Edit those, then rebuild.
- `src/styles.css` and `src/app.js` are copied to `dist/assets/`. GSAP 3.15.1 loads from jsDelivr.
- Vercel runs `node site/build.mjs` and serves `site/dist` (see `/vercel.json`). `dist/` is not committed.

Not ported: the unlinked `/blog/hello-world` MDX post.
