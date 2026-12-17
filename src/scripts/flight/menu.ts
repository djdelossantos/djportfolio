/**
 * Header behaviour shared by the homepage and the case studies: the phone
 * Menu, and the floating back-to-top button.
 */
export function initMenu(): void {
  initToTop();
  const btn = document.querySelector<HTMLButtonElement>("[data-fl-menu]");
  const top = document.querySelector<HTMLElement>(".fl-top");
  const nav = document.getElementById("fl-nav");
  if (!btn || !top || !nav) return;
  const set = (open: boolean, refocus = false) => {
    top.toggleAttribute("data-open", open);
    btn.setAttribute("aria-expanded", String(open));
    btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    // Full screen on phones: hold the page still behind it.
    document.documentElement.style.overflow = open ? "hidden" : "";
    if (open) nav.querySelector<HTMLElement>("a")?.focus();
    else if (refocus) btn.focus();
  };
  btn.addEventListener("click", () => set(!top.hasAttribute("data-open")));
  nav.addEventListener("click", (e) => {
    if ((e.target as HTMLElement).closest("a")) set(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && top.hasAttribute("data-open")) set(false, true);
  });
  document.addEventListener("pointerdown", (e) => {
    if (top.hasAttribute("data-open") && !top.contains(e.target as Node)) set(false);
  });
}

/** Back to top: shows a screen down; on a case study it scrolls smoothly. */
function initToTop(): void {
  const btn = document.querySelector<HTMLAnchorElement>("[data-fl-totop]");
  if (!btn) return;
  let queued = false;
  const update = () => {
    queued = false;
    btn.toggleAttribute("data-show", scrollY > innerHeight * 0.9);
  };
  addEventListener(
    "scroll",
    () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true },
  );
  update();
  btn.addEventListener("click", (e) => {
    // On the 3D homepage the page script flies back to the start instead.
    if (document.documentElement.classList.contains("fl-3d")) return;
    e.preventDefault();
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("cs-still");
    scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
    document.querySelector<HTMLElement>(".fl-mark")?.focus({ preventScroll: true });
  });
}
