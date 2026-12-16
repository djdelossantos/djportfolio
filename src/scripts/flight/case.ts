/**
 * Case-study page (Flight Plan design): small, purposeful motion only.
 *
 * - progress bar and an "on this page" index that marks where you are
 * - sections rise in as they arrive
 * - the approach is a route: its line draws and each stop lights as you pass
 * - the hero screen tips back as you scroll past it, like the homepage windows
 * - DJ's dot head (2D, drawn once) says the key insight
 * - arriving from the homepage, the hero screen lands from full screen;
 *   leaving through "next stop", you fly into the next project's screen
 * The Motion chip (shared with the homepage) or "reduce motion" keeps it still.
 */
import { arrivedByDive, diveTo, motionAllowed } from "./dive";
import { withBase } from "../../lib/paths";

const MOTION_KEY = "fl-motion";
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function initCase(): void {
  const root = document.documentElement;
  const bar = document.querySelector<HTMLElement>("[data-cs-bar]");
  const toc = document.querySelector<HTMLElement>("[data-cs-toc]");
  const tocLinks = [...document.querySelectorAll<HTMLAnchorElement>("[data-cs-toc-link]")];
  const tocTargets = tocLinks.map((a) => document.getElementById(a.dataset.csTocLink!)).filter(Boolean) as HTMLElement[];
  const hero = document.querySelector<HTMLElement>(".cs-hero");
  const heroShot = document.querySelector<HTMLElement>("[data-cs-hero-shot]");
  const route = document.querySelector<HTMLElement>("[data-cs-route]");
  const routeFill = document.querySelector<HTMLElement>("[data-cs-route-fill]");
  const stops = [...document.querySelectorAll<HTMLElement>("[data-cs-stop]")];
  const reveals = [...document.querySelectorAll<HTMLElement>("[data-cs-reveal]")];
  const motionBtn = document.querySelector<HTMLButtonElement>("[data-cs-motion]");

  let still = !motionAllowed();

  // ---- Reveal ----
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.setAttribute("data-cs-in", "");
        io.unobserve(e.target);
      }
    },
    { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
  );
  reveals.forEach((el) => io.observe(el));

  // ---- Scroll-linked bits ----
  let queued = false;
  function frame(): void {
    queued = false;
    const vh = innerHeight;
    const max = Math.max(1, root.scrollHeight - vh);
    if (bar) bar.style.transform = `scaleX(${clamp(scrollY / max).toFixed(4)})`;

    // Hero screen tips back as it leaves.
    if (hero && heroShot) {
      const p = still ? 0 : clamp(scrollY / Math.max(1, hero.offsetHeight * 0.9));
      heroShot.style.transform = p ? `perspective(1400px) rotateX(${(p * 14).toFixed(2)}deg) translateY(${(-p * 36).toFixed(1)}px) scale(${(1 - p * 0.06).toFixed(3)})` : "";
      heroShot.style.opacity = p ? String(1 - p * 0.45) : "";
    }

    // Approach route.
    if (route && routeFill) {
      const r = route.getBoundingClientRect();
      const at = vh * 0.62;
      const p = still ? 1 : clamp((at - r.top) / Math.max(1, r.height));
      routeFill.style.transform = `scaleY(${p.toFixed(4)})`;
      stops.forEach((s) => s.toggleAttribute("data-on", still || s.getBoundingClientRect().top < at));
    }

    // "On this page": shown once past the hero; marks the current section.
    if (toc) {
      toc.toggleAttribute("data-show", !!hero && scrollY > hero.offsetHeight * 0.6);
      let current = -1;
      tocTargets.forEach((t, i) => {
        if (t.getBoundingClientRect().top < vh * 0.4) current = i;
      });
      tocLinks.forEach((a, i) => (i === current ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
    }
  }
  const onScroll = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(frame);
    }
  };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  frame();

  // ---- Motion chip ----
  function setStill(on: boolean): void {
    still = on;
    root.classList.toggle("cs-still", on);
    if (motionBtn) {
      motionBtn.setAttribute("aria-pressed", String(!on));
      motionBtn.textContent = on ? "Motion off" : "Motion on";
    }
    if (on) reveals.forEach((el) => el.setAttribute("data-cs-in", ""));
    frame();
  }
  motionBtn?.addEventListener("click", () => {
    try {
      localStorage.setItem(MOTION_KEY, still ? "on" : "off");
    } catch {
      /* storage blocked */
    }
    setStill(!still);
  });
  setStill(still);

  // ---- DJ's dot head ----
  drawHead(document.querySelector<HTMLCanvasElement>("[data-cs-head]"));

  // ---- Arrival: the hero screen lands from full screen ----
  if (arrivedByDive()) land(heroShot, document.querySelector<HTMLElement>("[data-cs-hero-copy]"));

  // ---- Next stop: fly into the next project's screen ----
  document.querySelectorAll<HTMLAnchorElement>("[data-cs-next]").forEach((a) =>
    a.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      diveTo(a.href, a.dataset.img || "");
    }),
  );
}

/** FLIP the hero screen from covering the viewport into its place. */
function land(shot: HTMLElement | null, copy: HTMLElement | null): void {
  const frameEl = shot?.querySelector<HTMLElement>(".cs-frame");
  if (!frameEl) return;
  const r = frameEl.getBoundingClientRect();
  const s = Math.max(innerWidth / r.width, innerHeight / r.height) * 1.04;
  const dx = innerWidth / 2 - (r.left + r.width / 2);
  const dy = innerHeight / 2 - (r.top + r.height / 2);
  frameEl.style.transition = "none";
  frameEl.style.transform = `translate(${dx}px, ${dy}px) scale(${s}) perspective(1400px) rotateY(-8deg)`;
  frameEl.style.zIndex = "50";
  if (copy) {
    copy.style.opacity = "0";
    copy.style.transform = "translateY(-20px)";
  }
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      frameEl.style.transition = "transform 0.95s cubic-bezier(0.16, 1, 0.3, 1)";
      frameEl.style.transform = "";
      if (copy) {
        copy.style.transition = "opacity 0.6s ease 0.55s, transform 0.6s cubic-bezier(0.22, 1, 0.36, 1) 0.55s";
        copy.style.opacity = "";
        copy.style.transform = "";
      }
      setTimeout(() => {
        frameEl.style.transition = "";
        frameEl.style.zIndex = "";
      }, 1000);
    }),
  );
}

/** The homepage's halftone head, drawn once as flat dots. */
function drawHead(canvas: HTMLCanvasElement | null): void {
  if (!canvas) return;
  const img = new Image();
  img.onload = () => {
    const src = document.createElement("canvas");
    src.width = img.width;
    src.height = img.height;
    const sctx = src.getContext("2d", { willReadFrequently: true });
    if (!sctx) return;
    sctx.drawImage(img, 0, 0);
    const data = sctx.getImageData(0, 0, img.width, img.height).data;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const cell = Math.min(canvas.width / img.width, canvas.height / img.height);
    const ox = (canvas.width - img.width * cell) / 2;
    const oy = canvas.height - img.height * cell;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#192a51";
    for (let y = 0; y < img.height; y++) {
      for (let x = 0; x < img.width; x++) {
        const i = (y * img.width + x) * 4;
        if (data[i + 3]! < 128) continue;
        const ink = data[i]! / 255;
        const rad = (0.16 + 0.84 * ink) * cell * 0.56;
        ctx.beginPath();
        ctx.arc(ox + (x + 0.5) * cell, oy + (y + 0.5) * cell, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };
  img.src = withBase("/assets/portrait-head.png");
}
