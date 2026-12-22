# about (arlingkin site)
- Plain HTML/CSS/JS, no framework. Deploys from `main`.
- Build: `node scripts/build.mjs` regenerates `id/` pages and shared blocks; `--check` runs in CI. Never hand-edit `id/`.
- Strings: `assets/js/i18n/*.js` (en + id); page modules listed in `data/i18n.json`.
- CSP (vercel.json): no new inline scripts; put JS in `assets/js/`.
- Animated gradients use `--spectrum` (style.css); `spectrum-flow` needs `background-size: 300%` to loop without a jump.
- Home CTA: `assets/css/cta.css`, `assets/js/cta.js` (hand-off targets `#home-projects-card`).
- build.mjs adds `?v=<hash>` to i18n scripts (rerun it after editing a module) and prerenders home CTA Indonesian into `id/index.html`.
- Home section 02 cards: all styles in one block in `assets/css/interactive.css`; keep them see-through and move them with `translate`/`scale` (`.reveal` owns `transform`).
