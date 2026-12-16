/**
 * "Fly into the window": the hand-off between the 3D homepage and a case study.
 *
 * Leaving: the project's screen grows from the middle of the view until it
 * fills it, over the night sky, then the case study loads.
 * Arriving: the case study's hero screen starts filling the view and settles
 * into its place on the page.
 *
 * A flag in sessionStorage tells the arriving page it was reached this way, so
 * a direct visit or a reload just shows the page. Motion off or "reduce motion"
 * skips both halves.
 */

const FLAG = "fl-dive";
const MOTION_KEY = "fl-motion";

export function motionAllowed(): boolean {
  try {
    const s = localStorage.getItem(MOTION_KEY);
    if (s === "off") return false;
    if (s === "on") return true;
  } catch {
    /* storage blocked */
  }
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Leave for `href`, flying into `img` on the way out. */
export function diveTo(href: string, img: string): void {
  if (!motionAllowed()) {
    location.href = href;
    return;
  }
  try {
    sessionStorage.setItem(FLAG, "1");
  } catch {
    /* storage blocked: the case study just shows without its arrival */
  }
  const veil = document.createElement("div");
  veil.setAttribute("aria-hidden", "true");
  veil.style.cssText =
    "position:fixed;inset:0;z-index:100;background:#0b1226;opacity:0;transition:opacity .45s ease;pointer-events:none;";
  const shot = document.createElement("img");
  shot.src = img;
  shot.alt = "";
  shot.style.cssText =
    "position:fixed;z-index:101;left:50%;top:50%;width:46vw;height:auto;transform:translate(-50%,-50%) scale(.7);opacity:0;" +
    "box-shadow:0 30px 80px rgba(0,0,0,.5);border-radius:6px;" +
    "transition:transform .62s cubic-bezier(.7,0,.3,1),opacity .25s ease;pointer-events:none;";
  document.body.append(veil, shot);
  // Fill the viewport: scale so the shot covers it.
  const cover = Math.max(innerWidth / (innerWidth * 0.46), innerHeight / (innerWidth * 0.46 * 0.62)) * 1.08;
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      veil.style.opacity = "1";
      shot.style.opacity = "1";
      shot.style.transform = `translate(-50%,-50%) scale(${cover.toFixed(3)})`;
    }),
  );
  setTimeout(() => (location.href = href), 640);
  // Coming back with the browser's back button restores this page from the
  // cache with the overlay still up; clear it.
  addEventListener(
    "pageshow",
    (e) => {
      if ((e as PageTransitionEvent).persisted) {
        veil.remove();
        shot.remove();
      }
    },
    { once: true },
  );
}

/** On a case study: was it reached by flying in? Clears the flag either way. */
export function arrivedByDive(): boolean {
  let flag = false;
  try {
    flag = sessionStorage.getItem(FLAG) === "1";
    sessionStorage.removeItem(FLAG);
  } catch {
    /* storage blocked */
  }
  return flag && motionAllowed();
}
