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
import { initMenu } from "./menu";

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
  const approach = document.querySelector<HTMLElement>("[data-cs-approach]");
  const apFill = document.querySelector<HTMLElement>("[data-cs-ap-fill]");
  const apBtns = [...document.querySelectorAll<HTMLButtonElement>("[data-cs-go]")];
  // The approach is a stepper only where it has room and motion is on.
  const stepMode = () => !still && innerWidth >= 901 && innerHeight >= 600;
  const reveals = [...document.querySelectorAll<HTMLElement>("[data-cs-reveal]")];
  const motionBtn = document.querySelector<HTMLButtonElement>("[data-fl-motion]");
  const nights = [...document.querySelectorAll<HTMLElement>(".cs-night")];
  initMenu();
  initCopy();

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

    // Approach: stepper (one step at a time while the section holds), or the
    // route list.
    approach?.toggleAttribute("data-step", stepMode());
    if (approach?.hasAttribute("data-step")) {
      const r = approach.getBoundingClientRect();
      const n = stops.length;
      const p = clamp(-r.top / Math.max(1, r.height - vh));
      const idx = Math.min(n - 1, Math.floor(p * n));
      stops.forEach((s, i) => s.toggleAttribute("data-active", i === idx));
      apBtns.forEach((b, i) => {
        if (i === idx) b.setAttribute("aria-current", "step");
        else b.removeAttribute("aria-current");
        b.toggleAttribute("data-done", i < idx);
      });
      if (apFill) apFill.style.transform = `scaleY(${(n > 1 ? idx / (n - 1) : 1).toFixed(3)})`;
    } else if (route && routeFill) {
      const r = route.getBoundingClientRect();
      const at = vh * 0.62;
      const p = still ? 1 : clamp((at - r.top) / Math.max(1, r.height));
      routeFill.style.transform = `scaleY(${p.toFixed(4)})`;
      stops.forEach((s) => s.toggleAttribute("data-on", still || s.getBoundingClientRect().top < at));
    }

    // The shared header goes dark over the night sky, light over paper.
    const y = 36;
    root.toggleAttribute(
      "data-fl-inside",
      nights.some((n) => {
        const r = n.getBoundingClientRect();
        return r.top <= y && r.bottom > y;
      }),
    );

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

  // ---- Approach stepper: a step's button scrolls to that step ----
  apBtns.forEach((b, i) =>
    b.addEventListener("click", () => {
      if (!approach?.hasAttribute("data-step")) return;
      const top = approach.getBoundingClientRect().top + scrollY;
      const span = approach.offsetHeight - innerHeight;
      scrollTo({ top: top + ((i + 0.5) / apBtns.length) * span, behavior: "smooth" });
    }),
  );

  // ---- DJ's dot head (the insight, and the contact block) ----
  document.querySelectorAll<HTMLCanvasElement>("[data-cs-head]").forEach(drawHead);

  // ---- Night sky ----
  initSky(document.querySelector<HTMLCanvasElement>("[data-cs-sky]"), () => still);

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

/**
 * The homepage's halftone head, as flat dots.
 *
 * The dots are laid out on the canvas's real pixels at the size it is shown,
 * with a pitch of about 3 CSS px like the homepage, so no scaling happens
 * after drawing. (Drawing a fine grid and letting CSS shrink it is what made
 * a moiré of gaps across the face.) Redrawn when its size changes.
 */
const DOT_PITCH = 3.2;
function drawHead(canvas: HTMLCanvasElement | null): void {
  if (!canvas) return;
  const img = new Image();
  const paint = () => {
    const cssW = canvas.clientWidth;
    if (!cssW || !img.width) return;
    const cssH = (cssW * img.height) / img.width;
    const dpr = Math.min(devicePixelRatio || 1, 3);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    // Resample the artwork to one sample per dot.
    // Small heads get a slightly finer pitch so the face still reads.
    const pitch = Math.min(DOT_PITCH, Math.max(2.2, cssW / 75));
    const cols = Math.max(20, Math.round(cssW / pitch));
    const rows = Math.round((cols * img.height) / img.width);
    const src = document.createElement("canvas");
    src.width = cols;
    src.height = rows;
    const sctx = src.getContext("2d", { willReadFrequently: true });
    const ctx = canvas.getContext("2d");
    if (!sctx || !ctx) return;
    sctx.imageSmoothingQuality = "high";
    sctx.drawImage(img, 0, 0, cols, rows);
    const data = sctx.getImageData(0, 0, cols, rows).data;
    const cell = canvas.width / cols;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#192a51";
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = (y * cols + x) * 4;
        const a = data[i + 3]! / 255;
        if (a < 0.5) continue;
        const ink = data[i]! / 255;
        const rad = (0.16 + 0.84 * ink) * cell * 0.55;
        ctx.beginPath();
        ctx.arc((x + 0.5) * cell, (y + 0.5) * cell, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };
  img.onload = () => {
    canvas.style.aspectRatio = `${img.width} / ${img.height}`;
    paint();
    new ResizeObserver(paint).observe(canvas);
  };
  img.src = withBase("/assets/portrait-head.png");
}

/** Copy the email, and say so to screen readers. */
function initCopy(): void {
  const status = document.querySelector<HTMLElement>("[data-fl-status]");
  document.querySelectorAll<HTMLButtonElement>("[data-cs-copy]").forEach((btn) => {
    const label = btn.querySelector("span") ?? btn;
    const original = label.textContent;
    btn.addEventListener("click", async () => {
      const email = btn.dataset.csCopy!;
      try {
        await navigator.clipboard.writeText(email);
      } catch {
        location.href = `mailto:${email}`;
        return;
      }
      label.textContent = "Copied!";
      btn.setAttribute("data-copied", "");
      setTimeout(() => btn.removeAttribute("data-copied"), 1600);
      if (status) {
        status.textContent = "";
        setTimeout(() => (status.textContent = "Email address copied."), 50);
      }
      setTimeout(() => (label.textContent = original), 1600);
    });
  });
}

/**
 * Stars behind the dark sections: three depths that drift at different
 * speeds as you scroll, with a slow twinkle. 2D and small, so the case study
 * stays light; when still, it draws once per scroll and does not twinkle.
 */
function initSky(canvas: HTMLCanvasElement | null, isStill: () => boolean): void {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  let w = 0;
  let h = 0;
  let dpr = 1;
  type Star = { x: number; y: number; z: number; r: number; p: number; c: string };
  let stars: Star[] = [];
  let seed = 11;
  const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const size = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth;
    h = innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const n = Math.min(320, Math.round((w * h) / 7000));
    seed = 11;
    stars = Array.from({ length: n }, () => {
      const z = 0.25 + rand() * 0.75;
      const k = rand();
      return {
        x: rand(),
        y: rand(),
        z,
        r: 0.5 + z * 1.1,
        p: rand() * Math.PI * 2,
        c: k < 0.08 ? "95,178,240" : k < 0.12 ? "255,243,121" : "245,241,232",
      };
    });
  };
  const draw = (t: number) => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const still = isStill();
    for (const s of stars) {
      let y = (s.y * h - scrollY * s.z * 0.25) % h;
      if (y < 0) y += h;
      const tw = still ? 1 : 0.65 + 0.35 * Math.sin(t * 0.0012 * (0.6 + s.z) + s.p);
      ctx.fillStyle = `rgba(${s.c},${(0.18 + 0.55 * s.z) * tw})`;
      ctx.beginPath();
      ctx.arc(s.x * w, y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  size();
  addEventListener("resize", size);
  let last = 0;
  const loop = (t: number) => {
    requestAnimationFrame(loop);
    if (isStill() && t - last < 1000 / 20) return;
    if (t - last < 1000 / 40) return;
    last = t;
    draw(t);
  };
  requestAnimationFrame(loop);
}
