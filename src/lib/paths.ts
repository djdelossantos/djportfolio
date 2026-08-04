/**
 * Prefixes a site-root path with the configured base.
 *
 * Astro rewrites the URLs it generates itself (bundled CSS/JS), but not paths
 * written by hand in markup or stored in data files. On GitHub Pages the site
 * lives under /djportfolio/, so `/assets/x.png` would resolve to the domain
 * root and 404. Everything hand-written goes through here.
 */
const BASE = import.meta.env.BASE_URL;

export function withBase(path: string): string {
  if (/^(https?:|mailto:|tel:|#|data:)/.test(path)) return path; // external / in-page
  return BASE.replace(/\/$/, "") + "/" + path.replace(/^\//, "");
}
