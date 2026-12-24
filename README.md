# omkarmahindrakar.tech

Personal portfolio. Plain HTML, CSS and JavaScript: no framework and nothing to install. The build needs only Node; GSAP and a cut-down Three.js are committed in `src/vendor/`. `tools/images.py` (Pillow) prepares images.

```sh
npm run build   # writes dist/
npm run dev     # builds, then previews at http://127.0.0.1:3124
```

| Path | What it is |
|------|------------|
| `content/projects.mjs` | All project content. Edit here, then rebuild. |
| `build.mjs` | Generates every page into `dist/`: home, projects list, one page per project, blog. |
| `scenes.mjs` | Markup of the home hero and the project page scenes. `src/scenes.css` styles them. |
| `src/styles.css`, `src/app.js`, `src/motion.js` | Styles, reveals, rolling numbers, pen marks, theme toggle, screenshot strip, lightbox, dialogs. `src/` is copied to `dist/assets/<hash of its content>/`, so a browser never mixes old and new files. |
| `src/hero.js`, `src/hero3d.js`, `src/objects.js`, `src/glove-model.js`, `src/three-kit.js` | The hero: four states, and the 3D objects that go with them. |
| `src/story.js` | Teamsheet scroll story: 7,980 dots, one per match. |
| `src/lab.js`, `src/stroke-model.js`, `src/data/` | Cadence replay: 39 recorded strokes and the classifier, running in the browser. |
| `src/tiles.js` | Microalgae tiling drawing. |
| `src/extras.js` | The cat and the table tennis ball. |
| `test/` | `npm test`: checks the browser classifier against Python. |
| `tools/vendor.mjs` | Rebuilds `src/vendor/`. |
| `tools/images.py` | WebP copies of screenshots, `content/image-sizes.json`, `favicon.ico`. |
| `tools/render.mjs` | Renders icons from `public/logo.svg` and the link-preview cards in `public/og/` with local Chrome. |
| `public/` | Images and favicon, copied as-is into `dist/`. |
| `vercel.json` | Vercel runs the build and serves `dist/` with clean URLs (`/projects/<slug>`). |

The stroke data comes from the Cadence recordings. Sets 2341-s4, s7, s12 and s16 were left out of training, and all 39 of their strokes are shown, in shuffled order. The model is Cadence's XGBoost setup (features from `ml/features_live.py`) with one seed, its trees written out as plain arrays. `npm test` compares it with the Python probabilities.

To add a project, put its screenshots in `public/images/projects/<slug>/`, add an entry to `content/projects.mjs`, run `npm run build`, then `python tools/images.py`, then build again.
