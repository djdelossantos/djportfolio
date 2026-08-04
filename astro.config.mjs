import { defineConfig } from 'astro/config';

// Static output — this is a content site, no server runtime needed.
// `site` matters for canonical URLs / sitemaps once the domain is decided.
export default defineConfig({
  output: 'static',
  // Clean URLs: /work/hey-uli/ rather than /work/hey-uli.html
  build: { format: 'directory' },
  devToolbar: { enabled: false },
});
