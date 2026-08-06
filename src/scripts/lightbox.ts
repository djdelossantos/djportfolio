/**
 * Click-to-zoom for the case-study screens.
 *
 * The screens on the page are cropped to a fixed aperture (see slotFrame), so
 * a hiring manager sees a composed thumbnail rather than the whole artefact.
 * This shows the source image uncropped and as large as the viewport allows —
 * the point being legibility, so there is no styling over the image itself.
 *
 * Triggers are real <button> elements in the markup, so this is keyboard
 * reachable without any extra wiring. Built on first open rather than on load:
 * most visitors never zoom, and an unopened dialog should cost nothing.
 */
import { refreshCursorTheme } from "./cursor";

interface Shot {
  src: string;
  caption: string;
  trigger: HTMLElement;
}

let overlay: HTMLElement | null = null;
let imgEl: HTMLImageElement | null = null;
let capEl: HTMLElement | null = null;
let counterEl: HTMLElement | null = null;
let prevBtn: HTMLButtonElement | null = null;
let nextBtn: HTMLButtonElement | null = null;
let shots: Shot[] = [];
let index = -1;
let lastFocus: HTMLElement | null = null;
let scrollLock = "";

const reduced = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

function button(label: string, glyph: string, extra: string): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.setAttribute("aria-label", label);
  b.textContent = glyph;
  b.style.cssText = `position: absolute; display: flex; align-items: center; justify-content: center;
    width: 46px; height: 46px; padding: 0; border: 1px solid rgba(245,241,232,0.28); border-radius: 50%;
    background: rgba(27,25,22,0.72); color: #F5F1E8; font: 20px/1 'Roboto Slab', serif;
    transition: border-color 0.25s ease, background 0.25s ease; ${extra}`;
  b.addEventListener("mouseenter", () => {
    b.style.borderColor = "#FFF379";
    b.style.background = "rgba(27,25,22,0.95)";
  });
  b.addEventListener("mouseleave", () => {
    b.style.borderColor = "rgba(245,241,232,0.28)";
    b.style.background = "rgba(27,25,22,0.72)";
  });
  return b;
}

function build(): void {
  overlay = document.createElement("div");
  overlay.setAttribute("data-lightbox", "");
  // The panel is near-black, so the cursor theme is declared rather than
  // inferred — it sits above the page and is not inside any section.
  overlay.setAttribute("data-cursor-theme", "dark");
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "Enlarged screen");
  overlay.style.cssText = `position: fixed; inset: 0; z-index: 200; display: none;
    flex-direction: column; align-items: center; justify-content: center; gap: 20px;
    padding: 56px 24px 24px; box-sizing: border-box; background: rgba(11,10,9,0.96);
    opacity: 0; transition: opacity 0.28s ease;`;

  const frame = document.createElement("div");
  frame.style.cssText = `position: relative; display: flex; align-items: center; justify-content: center;
    max-width: 100%; max-height: 100%;`;

  imgEl = document.createElement("img");
  imgEl.alt = "";
  // Height is the binding constraint on a laptop, so take everything the
  // chrome does not need rather than a round vh figure: 1500px wide covers the
  // largest asset (1919px) without upscaling past its natural resolution.
  imgEl.style.cssText = `display: block; max-width: min(1500px, 94vw);
    max-height: calc(100vh - 132px);
    width: auto; height: auto; object-fit: contain; border-radius: 6px;
    box-shadow: 0 30px 80px rgba(0,0,0,0.6);`;
  // Clicks on the image itself must not fall through to the backdrop.
  imgEl.addEventListener("click", (e) => e.stopPropagation());
  frame.appendChild(imgEl);

  capEl = document.createElement("p");
  capEl.style.cssText = `margin: 0; max-width: 70ch; text-align: center;
    font-family: 'Roboto Slab', serif; font-size: 14px; line-height: 1.55;
    color: rgba(245,241,232,0.72);`;

  counterEl = document.createElement("p");
  counterEl.style.cssText = `position: absolute; top: 26px; left: 28px; margin: 0;
    font-family: 'Roboto Slab', serif; font-size: 12px; letter-spacing: 0.14em;
    color: rgba(245,241,232,0.5);`;

  const closeBtn = button("Close", "✕", "top: 22px; right: 24px;");
  closeBtn.addEventListener("click", close);

  prevBtn = button("Previous screen", "‹", "left: 24px; top: 50%; transform: translateY(-50%);");
  nextBtn = button("Next screen", "›", "right: 24px; top: 50%; transform: translateY(-50%);");
  prevBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    show(index - 1);
  });
  nextBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    show(index + 1);
  });

  overlay.append(counterEl, frame, capEl, closeBtn, prevBtn, nextBtn);
  // Anywhere else closes.
  overlay.addEventListener("click", close);
  document.body.appendChild(overlay);
}

function show(next: number): void {
  if (!shots.length) return;
  // Wrap, so the arrows never dead-end.
  index = (next + shots.length) % shots.length;
  const shot = shots[index];
  if (imgEl) {
    imgEl.src = shot.src;
    imgEl.alt = shot.caption;
  }
  if (capEl) capEl.textContent = shot.caption;
  if (counterEl) counterEl.textContent = `${index + 1} / ${shots.length}`;
  const solo = shots.length < 2;
  if (prevBtn) prevBtn.style.display = solo ? "none" : "flex";
  if (nextBtn) nextBtn.style.display = solo ? "none" : "flex";
  if (counterEl) counterEl.style.display = solo ? "none" : "block";
}

function onKey(e: KeyboardEvent): void {
  if (e.key === "Escape") close();
  else if (e.key === "ArrowLeft") show(index - 1);
  else if (e.key === "ArrowRight") show(index + 1);
}

function open(at: number): void {
  if (!overlay) build();
  if (!overlay) return;
  lastFocus = document.activeElement as HTMLElement;
  show(at);
  overlay.style.display = "flex";
  // Hold the page still behind the dialog.
  scrollLock = document.body.style.overflow;
  document.body.style.overflow = "hidden";
  // Next frame, so the transition has a start value to animate from.
  requestAnimationFrame(() => {
    if (overlay) overlay.style.opacity = "1";
  });
  document.addEventListener("keydown", onKey);
  (overlay.querySelector("button") as HTMLButtonElement | null)?.focus();
  refreshCursorTheme();
}

function close(): void {
  if (!overlay) return;
  overlay.style.opacity = "0";
  document.removeEventListener("keydown", onKey);
  document.body.style.overflow = scrollLock;
  const hide = () => {
    if (overlay) overlay.style.display = "none";
    refreshCursorTheme();
  };
  if (reduced()) hide();
  else window.setTimeout(hide, 280);
  lastFocus?.focus();
}

export function initLightbox(): void {
  const triggers = [...document.querySelectorAll<HTMLElement>("[data-zoom]")];
  if (!triggers.length) return;

  shots = triggers.map((t) => ({
    src: t.getAttribute("data-zoom-src") || "",
    caption: t.getAttribute("data-zoom-caption") || "",
    trigger: t,
  }));

  triggers.forEach((t, i) => {
    t.addEventListener("click", (e) => {
      e.preventDefault();
      open(i);
    });
  });
}
