# omkarmahindrakar.tech

Personal portfolio. Plain HTML, CSS and JavaScript, animated with [GSAP](https://gsap.com/). No framework and no npm dependencies; the build needs only Node.

```sh
npm run build   # writes dist/
npm run dev     # builds, then previews at http://127.0.0.1:3124
```

| Path | What it is |
|------|------------|
| `content/projects.mjs` | All project content. Edit here, then rebuild. |
| `build.mjs` | Generates every page into `dist/`: home, projects list, one page per project, blog. |
| `src/styles.css`, `src/app.js` | Styles and behaviour (theme toggle, page slides, carousel, lightbox, dialog, grain). Copied to `dist/assets/`. |
| `public/` | Images and favicon, copied as-is into `dist/`. |
| `vercel.json` | Vercel runs the build and serves `dist/` with clean URLs (`/projects/<slug>`). |

To add a project, put its screenshots in `public/images/projects/<slug>/` and add an entry to `content/projects.mjs`.
