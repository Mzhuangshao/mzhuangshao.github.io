# M_zhuangshao Personal Homepage & Portfolio (`mzhuangshao.github.io`)

Zero-build static personal homepage & portfolio built with modern HTML/CSS/ESM JavaScript, ready to deploy directly to GitHub Pages (`Mzhuangshao/mzhuangshao.github.io`).

## Local Preview

```powershell
node serve.mjs
```

Then open `http://127.0.0.1:4173/`.

## Structure

- `index.html` — Semantic page shell, FOUC-free theme meta, native `<dialog>` and `[popover]`
- `styles/main.css` — Layered modern CSS (`@layer`, `light-dark()`, `container` queries, Scroll-Driven Animations, View Transitions, `@starting-style`)
- `scripts/data.js` — Editable bilingual (ZH/EN) profile, projects, tech stack, MC chronicle, and friend links
- `scripts/app.js` — Theme override sync, live clock, Modrinth/GitHub stat hydration, View Transitions filter, modal inspector, and fallbacks
- `assets/` — Local avatar, character render, and project icons
