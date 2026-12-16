# omkarmahindrakar.tech

Personal portfolio. Plain HTML, CSS and JavaScript: no framework and no npm dependencies. The build needs only Node; `tools/images.py` (Pillow) prepares images.

```sh
npm run build   # writes dist/
npm run dev     # builds, then previews at http://127.0.0.1:3124
```

| Path | What it is |
|------|------------|
| `content/projects.mjs` | All project content. Edit here, then rebuild. |
| `build.mjs` | Generates every page into `dist/`: home, projects list, one page per project, blog. |
| `src/styles.css`, `src/app.js` | Styles, motion and behaviour (theme toggle, screenshot strip, lightbox, dialogs). Copied to `dist/assets/`. |
| `tools/images.py` | WebP copies of screenshots, `content/image-sizes.json`, `favicon.ico`. |
| `tools/render.mjs` | Renders icons from `public/logo.svg` and the link-preview cards in `public/og/` with local Chrome. |
| `public/` | Images and favicon, copied as-is into `dist/`. |
| `vercel.json` | Vercel runs the build and serves `dist/` with clean URLs (`/projects/<slug>`). |

To add a project, put its screenshots in `public/images/projects/<slug>/`, add an entry to `content/projects.mjs`, run `npm run build`, then `python tools/images.py`, then build again.
