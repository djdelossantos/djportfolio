import { defineConfig } from 'astro/config';

// Static output — this is a content site, no server runtime needed.
// `site` matters for canonical URLs / sitemaps once the domain is decided.
export default defineConfig({
  // GitHub Pages serves a project repo from a sub-path, so every internal
  // link and asset has to carry it. Use withBase() from src/lib/paths.ts for
  // anything hand-written — Astro only rewrites the paths it generates.
  // If a custom domain is added later, drop `base` and clear it there too.
  site: 'https://djdelossantos.github.io',
  base: '/djportfolio',
  output: 'static',
  // Clean URLs: /work/hey-uli/ rather than /work/hey-uli.html
  build: { format: 'directory' },
  devToolbar: { enabled: false },
});
