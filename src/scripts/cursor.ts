/**
 * Cursor colour, tracked to whatever is behind the pointer.
 *
 * The colour itself is CSS — see BaseLayout — but which colour applies cannot
 * be left to inheritance alone. A browser only re-evaluates the cursor when the
 * pointer moves or when the computed style of the element under it changes. It
 * does not re-hit-test because the page scrolled, so with section-scoped rules
 * the dot keeps its old colour until the mouse is jiggled: scroll from the
 * cream hero into the dark Introduction without moving, and the blue dot sits
 * there on near-black until you twitch.
 *
 * So the theme is resolved here and written to a single attribute on <html>.
 * That changes the computed cursor of the element under the pointer, which is
 * a style change, which does force the repaint. Sections stay the source of
 * truth — this only reads them.
 *
 * Without JavaScript the page still gets its page-level colour from
 * data-page-theme, which the layout sets at build time.
 */
/** Perceived brightness (ITU-R BT.601); below this reads as a dark surface. */
const DARK_BELOW = 128;

/**
 * Theme of whatever is painted under the pointer.
 *
 * Walks up from the topmost element and takes the first answer it finds:
 * an explicit data-cursor-theme wins (the fixed menu toggle sets its own,
 * since it floats over sections it is not inside), otherwise the first
 * ancestor with a real background colour decides by luminance.
 *
 * Reading the background rather than a section marker is what makes this
 * correct inside a section: the testimonials block is light but holds navy
 * cards, and a marker on the section would put a blue dot on navy.
 */
function themeOf(el: Element | null, fallback: string): string {
  let node: Element | null = el;
  while (node && node !== document.documentElement) {
    const explicit = node.getAttribute("data-cursor-theme");
    if (explicit) return explicit;
    const bg = getComputedStyle(node).backgroundColor;
    const parts = bg.match(/[\d.]+/g);
    // Skip fully transparent layers — they are not what the eye sees.
    if (parts && parts.length >= 3 && (parts.length < 4 || Number(parts[3]) > 0.5)) {
      const lum = (Number(parts[0]) * 299 + Number(parts[1]) * 587 + Number(parts[2]) * 114) / 1000;
      return lum < DARK_BELOW ? "dark" : "light";
    }
    node = node.parentElement;
  }
  return fallback;
}

/**
 * Re-resolve the theme without waiting for pointer or scroll.
 *
 * Needed when something appears over the page under a stationary pointer — the
 * lightbox opening or closing changes what is behind the cursor with no input
 * event to notice it, which is the same blind spot scrolling has.
 */
let resolve: (() => void) | null = null;
export function refreshCursorTheme(): void {
  resolve?.();
}

export function initCursorTheme(): void {
  // Touch has no cursor to colour, and no pointer position to read.
  if (window.matchMedia?.("(pointer: coarse)").matches) return;

  const root = document.documentElement;
  const fallback = root.getAttribute("data-page-theme") || "light";
  let x = -1;
  let y = -1;
  let queued = false;

  const update = () => {
    // Before the pointer has ever moved there is nothing to sample, and the
    // build-time page theme is already correct.
    if (x < 0) return;
    const theme = themeOf(document.elementFromPoint(x, y), fallback);
    if (root.getAttribute("data-cursor-now") !== theme) {
      root.setAttribute("data-cursor-now", theme);
    }
  };

  /**
   * Keep sampling for a beat after the last scroll event.
   *
   * A single deferred read is not enough. The curtain runs on a scrubbed
   * ScrollTrigger, so the hero keeps sliding for the scrub's duration after
   * scrolling has stopped and no further scroll event is coming — reading once
   * lands mid-slide and leaves a blue dot on the dark Introduction. Measured
   * as an intermittent failure exactly at that boundary. A frame loop that
   * outlives the scrub catches the final position instead.
   */
  const SETTLE_MS = 1000;
  let until = 0;

  const schedule = () => {
    until = performance.now() + SETTLE_MS;
    if (queued) return;
    queued = true;
    const tick = () => {
      update();
      if (performance.now() < until) {
        requestAnimationFrame(tick);
      } else {
        queued = false;
      }
    };
    requestAnimationFrame(tick);
  };

  resolve = update;

  window.addEventListener(
    "pointermove",
    (e) => {
      x = e.clientX;
      y = e.clientY;
      update();
    },
    { passive: true },
  );
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule, { passive: true });
}
