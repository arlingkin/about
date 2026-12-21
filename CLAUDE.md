# about (arlingkin site)
- Plain HTML/CSS/JS, no framework. Deploys from `main`.
- Build: `node scripts/build.mjs` regenerates `id/` pages and shared blocks; `--check` runs in CI. Never hand-edit `id/`.
- Strings: `assets/js/i18n/*.js` (en + id); page modules listed in `data/i18n.json`.
- CSP (vercel.json): no new inline scripts; put JS in `assets/js/`.
- Home CTA: `assets/css/cta.css`, `assets/js/cta.js` (hand-off targets `#home-projects-card`).
- Editing an i18n module: bump its `?v=` in the page. Home CTA Indonesian is prerendered into `id/index.html` by build.mjs.
