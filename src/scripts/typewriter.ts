/**
 * A pill that trails the pointer over the work links and types out what the
 * project is: the title, then each of its tags, typing and deleting in turn.
 *
 * The point is that the tags are already on the page but easy to skim past —
 * typing them one at a time under the pointer makes a hiring manager read
 * them. Phrases come from the markup (data-type-phrases), so the copy stays
 * with the card data and this file never needs to know about any project.
 *
 * One pill is shared by every trigger. It is created on first hover, not on
 * load, and the follow loop only runs while it is visible.
 */

/** Milliseconds per character typed. */
const TYPE_MS = 58;
/** Milliseconds per character deleted — deleting reads faster than typing. */
const ERASE_MS = 26;
/** How long a completed phrase sits before it starts deleting. */
const HOLD_MS = 950;
/** Beat between one phrase clearing and the next starting. */
const GAP_MS = 220;
/** Follow easing per frame. 1 would pin it to the pointer; lower trails more. */
const EASE = 0.19;
/** Offset from the pointer, so the pill never sits under the cursor dot. */
const OFF_X = 22;
const OFF_Y = -16;

let pill: HTMLElement | null = null;
let textEl: HTMLElement | null = null;

let pointerX = 0;
let pointerY = 0;
let atX = 0;
let atY = 0;
let following = false;
let visible = false;

let timer: number | undefined;
let phrases: string[] = [];
let phraseIndex = 0;
let charCount = 0;
let deleting = false;

const reduced = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

function build(): void {
  pill = document.createElement("div");
  pill.setAttribute("data-typewriter", "");
  pill.setAttribute("aria-hidden", "true"); // decorative: the tags are in the DOM already
  pill.style.cssText = `position: fixed; top: 0; left: 0; z-index: 150; pointer-events: none;
    display: flex; align-items: center; gap: 1px; padding: 9px 17px; border-radius: 999px;
    background: #2683C6; color: #FFFFFF; font-family: 'Roboto Slab', serif; font-size: 15px;
    font-weight: 500; line-height: 1.2; white-space: nowrap; opacity: 0; transform-origin: 0 50%;
    transition: opacity 0.22s ease, scale 0.22s cubic-bezier(0.22, 1, 0.36, 1);
    scale: 0.8; box-shadow: 0 12px 28px rgba(25, 22, 19, 0.22);`;

  textEl = document.createElement("span");

  const caret = document.createElement("span");
  caret.textContent = "|";
  caret.style.cssText = "opacity: 0.9; animation: twBlink 1s steps(1, end) infinite;";

  pill.append(textEl, caret);
  document.body.appendChild(pill);

  // Keyframes live here rather than in a page stylesheet so the pill is
  // self-contained — it is injected by script, so its CSS should be too.
  const style = document.createElement("style");
  style.textContent = `@keyframes twBlink { 0%, 49% { opacity: 0.9 } 50%, 100% { opacity: 0 } }
    @media (prefers-reduced-motion: reduce) {
      [data-typewriter] span { animation: none !important }
      [data-typewriter] { transition: opacity 0.22s ease !important }
    }`;
  document.head.appendChild(style);
}

/** Ease the pill toward the pointer for as long as it is on screen. */
function follow(): void {
  if (!following) return;
  atX += (pointerX + OFF_X - atX) * EASE;
  atY += (pointerY + OFF_Y - atY) * EASE;
  if (pill) pill.style.transform = `translate3d(${atX.toFixed(1)}px, ${atY.toFixed(1)}px, 0)`;
  requestAnimationFrame(follow);
}

function render(): void {
  if (textEl) textEl.textContent = phrases[phraseIndex]?.slice(0, charCount) ?? "";
}

/** One step of the type / hold / delete cycle, rescheduling itself. */
function step(): void {
  const phrase = phrases[phraseIndex] ?? "";
  if (!deleting) {
    charCount++;
    render();
    if (charCount >= phrase.length) {
      deleting = true;
      timer = window.setTimeout(step, HOLD_MS);
      return;
    }
    timer = window.setTimeout(step, TYPE_MS);
    return;
  }
  charCount--;
  render();
  if (charCount <= 0) {
    deleting = false;
    // Wrap, so hovering long enough cycles back to the title.
    phraseIndex = (phraseIndex + 1) % phrases.length;
    timer = window.setTimeout(step, GAP_MS);
    return;
  }
  timer = window.setTimeout(step, ERASE_MS);
}

function start(list: string[], x: number, y: number): void {
  if (!pill) build();
  if (!pill) return;

  phrases = list;
  phraseIndex = 0;
  charCount = 0;
  deleting = false;
  pointerX = x;
  pointerY = y;
  // Appear where the pointer already is instead of sliding in from the last
  // link's position — otherwise moving between cards flies across the page.
  atX = x + OFF_X;
  atY = y + OFF_Y;
  pill.style.transform = `translate3d(${atX}px, ${atY}px, 0)`;

  visible = true;
  pill.style.opacity = "1";
  pill.style.scale = "1";

  if (!following) {
    following = true;
    requestAnimationFrame(follow);
  }

  window.clearTimeout(timer);
  if (reduced()) {
    // No typing under reduced motion: show the title and leave it there.
    charCount = phrases[0]?.length ?? 0;
    render();
    return;
  }
  render();
  step();
}

function stop(): void {
  if (!pill || !visible) return;
  visible = false;
  following = false;
  window.clearTimeout(timer);
  pill.style.opacity = "0";
  pill.style.scale = "0.8";
}

export function initTypewriter(): void {
  // Needs a pointer to follow.
  if (window.matchMedia?.("(pointer: coarse)").matches) return;

  const triggers = document.querySelectorAll<HTMLElement>("[data-type-phrases]");
  if (!triggers.length) return;

  for (const t of triggers) {
    let list: string[];
    try {
      list = JSON.parse(t.getAttribute("data-type-phrases") || "[]");
    } catch {
      continue;
    }
    if (!list.length) continue;

    t.addEventListener("pointerenter", (e) => start(list, e.clientX, e.clientY));
    t.addEventListener("pointerleave", stop);
    // Keyboard users get the link itself; the pill has no position to take.
    t.addEventListener("pointermove", (e) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
    });
  }

  // A link can be scrolled out from under a stationary pointer, or the tab
  // hidden mid-hover; either way the pill should not be left hanging.
  window.addEventListener("blur", stop);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });
}
