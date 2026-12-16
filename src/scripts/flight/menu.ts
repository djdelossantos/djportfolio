/** Phones: the section links open from a Menu chip in the header. */
export function initMenu(): void {
  const btn = document.querySelector<HTMLButtonElement>("[data-fl-menu]");
  const top = document.querySelector<HTMLElement>(".fl-top");
  const nav = document.getElementById("fl-nav");
  if (!btn || !top || !nav) return;
  const set = (open: boolean, refocus = false) => {
    top.toggleAttribute("data-open", open);
    btn.setAttribute("aria-expanded", String(open));
    btn.textContent = open ? "Close" : "Menu";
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
