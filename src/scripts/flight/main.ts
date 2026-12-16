import * as THREE from "three";
import Lenis from "lenis";
import { Scene3D } from "./scene";
import { S } from "./path";
import type { WindowInfo } from "./windows";
import { clamp, smooth } from "./util";
import { diveTo } from "./dive";

/**
 * "Step inside": the page scrolls as normal HTML while the scroll position
 * flies a camera through one continuous 3D world behind it.
 *
 *   Outside: DJ as a dot portrait that reacts to you.
 *   Scroll:  you fly into the portrait, into his head.
 *   Inside:  what he does, then each project as a window you fly through.
 *   Out:     past a locked NDA window, the testimonials, and back outside to
 *            the portrait again, which is where the contact details are.
 *
 * All copy is real HTML. Motion off (OS setting, the toggle, or no WebGL)
 * drops the canvas and leaves a complete static page.
 */

const MOBILE_BELOW = 860;
const MOTION_KEY = "fl-motion";
const root = document.documentElement;

interface Anchor {
  key: number;
  start: number;
  end: number;
}

const GREETINGS = ["Hi, I'm DJ.", "Kumusta!", "Mabuhay!"];

function readMotionPref(): boolean {
  try {
    const s = localStorage.getItem(MOTION_KEY);
    if (s === "off") return false;
    if (s === "on") return true;
  } catch {
    /* storage blocked */
  }
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function saveMotionPref(on: boolean): void {
  try {
    localStorage.setItem(MOTION_KEY, on ? "on" : "off");
  } catch {
    /* not essential */
  }
}

function webglAvailable(): boolean {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}

/* ---------------------------------------------------------------------- */

export function initFlight(): void {
  const canvas = document.querySelector<HTMLCanvasElement>("[data-fl-canvas]");
  const dataEl = document.querySelector<HTMLScriptElement>("[data-fl-data]");
  if (!canvas || !dataEl) return;
  const data = JSON.parse(dataEl.textContent || "{}") as { windows: WindowInfo[]; portrait: string; portraitHead: string };

  const sections = [...document.querySelectorAll<HTMLElement>("[data-fl-key]")];
  const fades = [...document.querySelectorAll<HTMLElement>("[data-fl-fade]")];
  const words = [...document.querySelectorAll<HTMLElement>("[data-fl-word]")];
  const motionBtn = document.querySelector<HTMLButtonElement>("[data-fl-motion]");
  const bubble = document.querySelector<HTMLElement>("[data-fl-bubble]");
  const bubbleText = bubble?.querySelector<HTMLElement>("span");
  const dock = document.querySelector<HTMLElement>("[data-fl-dock]");
  const dockBtns = [...document.querySelectorAll<HTMLButtonElement>("[data-fl-go]")];
  const bar = document.querySelector<HTMLElement>("[data-fl-bar]");

  initCopyEmail();
  initMenu();
  initChat();
  const stickers = initStickers();

  const has3D = webglAvailable();
  let motion = has3D && readMotionPref();
  let world: Scene3D | null = null;
  let lenis: Lenis | null = null;
  let raf = 0;
  let anchors: Anchor[] = [];
  let uSmooth = 0;
  let last = performance.now();
  let time = 0;
  let mobile = window.innerWidth < MOBILE_BELOW;
  let burst = 0;
  let burstT = -1;
  let greet = 0;
  let wasOver = false;
  let hoveredHref: string | null = null;
  // Arrival: scattered dots gather into the portrait, then the hero copy
  // drops in from above. Plays once, only when the page opens at the top.
  let intro = -1; // seconds since it started, or -1 when not playing
  let introPlayed = false;
  let introCopy = 1; // 0..1, how far the hero copy has come in

  // ---- Pointer --------------------------------------------------------
  const ndc = new THREE.Vector2();
  let hasPointer = false;
  const local = new THREE.Vector3();
  window.addEventListener(
    "pointermove",
    (e) => {
      ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
      hasPointer = true;
    },
    { passive: true },
  );
  document.addEventListener("pointerleave", () => (hasPointer = false));

  // ---- Scroll -> section index -----------------------------------------
  function measure(): void {
    const vh = innerHeight;
    const max = Math.max(1, document.documentElement.scrollHeight - vh);
    anchors = sections
      .map((el) => {
        const key = Number(el.dataset.flKey);
        const top = el.getBoundingClientRect().top + scrollY;
        const h = el.offsetHeight;
        if (key === S.hello) return { key, start: 0, end: 0 };
        if (key === S.contact) return { key, start: max, end: max };
        if (el.dataset.flSticky !== undefined) {
          const hold = Math.max(0, h - vh);
          const mid = top + hold / 2;
          return { key, start: mid - hold * 0.18, end: mid + hold * 0.18 };
        }
        const mid = top + h / 2 - vh / 2;
        return { key, start: mid, end: mid };
      })
      .sort((a, b) => a.key - b.key);
  }

  function scrollToU(y: number): number {
    if (!anchors.length) return 0;
    for (let i = 0; i < anchors.length - 1; i++) {
      const a = anchors[i]!;
      const b = anchors[i + 1]!;
      if (y <= a.end) return a.key;
      if (y < b.start) {
        const f = (y - a.end) / Math.max(1, b.start - a.end);
        return a.key + f * f * (3 - 2 * f) * (b.key - a.key);
      }
    }
    return anchors[anchors.length - 1]!.key;
  }

  function anchorFor(key: number): number {
    const a = anchors.find((x) => x.key === key);
    return a ? (a.start + a.end) / 2 : 0;
  }

  function flyTo(key: number): void {
    const y = anchorFor(key);
    const dist = Math.abs(y - scrollY) / innerHeight;
    if (lenis) lenis.scrollTo(y, { duration: Math.min(4.5, 1.2 + dist * 0.16) });
    else scrollTo(0, y);
  }

  // ---- Page state from u ----------------------------------------------
  function copy(u: number, inside: number): void {
    for (const el of fades) {
      const k = Number(el.dataset.flFade);
      let vis = k === S.hello ? 1 - smooth(0.06, 0.32, u) : k === S.contact ? smooth(8.55, 8.95, u) : 1 - smooth(0.2, 0.46, Math.abs(u - k));
      el.style.opacity = String(vis);
      el.style.transform = `translateY(${(u < k ? 1 : -1) * (1 - vis) * 26}px)`;
      if (k === S.hello && introCopy < 1) {
        // Arrival: the copy comes down from the top, as when scrolling back up.
        vis *= introCopy;
        el.style.opacity = String(vis);
        el.style.transform = `translateY(${-(1 - introCopy) * 26}px)`;
      }
      // Faded-out copy stays in the page for keyboards and screen readers;
      // it only stops catching the mouse.
      el.style.pointerEvents = vis < 0.05 ? "none" : "";
    }
    // The statement lights word by word, paced by scroll: from midway through
    // the approach to halfway through the pause on "Hello, I'm DJ", so each
    // word gets room to land.
    const about = anchors.find((x) => x.key === S.about);
    const y0 = about ? about.start * 0.62 : 0;
    const y1 = about ? about.start + (about.end - about.start) * 0.65 : 1;
    const lit = Math.round(clamp((scrollY - y0) / Math.max(1, y1 - y0)) * words.length);
    words.forEach((w, i) => w.toggleAttribute("data-lit", i < lit));
    root.toggleAttribute("data-fl-inside", inside > 0.5);
    if (bar) bar.style.transform = `scaleX(${clamp(u / S.contact)})`;
    const showDock = u > S.work + 0.4 && u < S.nda - 0.4;
    dock?.toggleAttribute("data-show", showDock);
    // Off-screen dock buttons should not take keyboard focus.
    dock?.toggleAttribute("inert", !showDock);
    dockBtns.forEach((b) => b.toggleAttribute("data-active", Math.abs(u - Number(b.dataset.flGo)) < 0.5));
  }

  function speech(u: number): void {
    if (!bubble || !bubbleText || !world) return;
    const outsideStart = u < 0.12;
    const outsideEnd = u > 8.9;
    const show = (outsideStart && introCopy >= 1) || outsideEnd;
    bubble.toggleAttribute("data-show", show);
    bubble.toggleAttribute("data-left", world.portrait.headOnly);
    if (!show) return;
    const at = new THREE.Vector2();
    world.bubbleAnchor(at, innerWidth, innerHeight);
    // Keep the bubble on screen on narrow viewports.
    const bw = bubbleText.offsetWidth;
    const left = world.portrait.headOnly;
    const x = left ? Math.max(at.x, bw + 12) : Math.min(Math.max(at.x, 12 + bw * 0.1), innerWidth - bw * 0.9 - 12);
    bubble.style.transform = `translate(${x.toFixed(1)}px, ${Math.max(at.y, 70).toFixed(1)}px)`;
    if (burst > 0.05) bubbleText.textContent = "Whoa. Give me a second.";
    else if (outsideEnd) bubbleText.textContent = "Hi again. Let's talk?";
    else bubbleText.textContent = GREETINGS[greet % GREETINGS.length]!;
  }

  // ---- Loop -----------------------------------------------------------
  function tick(now: number): void {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    lenis?.raf(now);
    stickers?.step(dt);
    if (!world) return;

    const target = scrollToU(scrollY);
    uSmooth += (target - uSmooth) * Math.min(1, dt * 7);
    if (Math.abs(target - uSmooth) < 1e-4) uSmooth = target;
    const u = uSmooth;

    // Click burst: out fast, back slowly.
    if (burstT >= 0) {
      burstT += dt;
      burst = burstT < 0.18 ? burstT / 0.18 : Math.max(0, 1 - (burstT - 0.18) / 1.3);
      burst = burst * burst * (3 - 2 * burst);
      if (burstT > 1.5) burstT = -1;
    }

    const outside = u < 0.4 || u > 8.7;
    let over = false;
    if (hasPointer && outside) {
      const hit = world.pointerOnPortrait(ndc, local);
      if (hit) {
        over = world.portrait.contains(hit);
      }
    }
    if (over && !wasOver && u < 0.12) greet++;
    wasOver = over;

    let introExplode = 0;
    if (intro >= 0) {
      // Wait for the portrait artwork before starting the clock.
      if (world.portrait.ready) intro += dt;
      // Scrolling away cuts it short.
      if (scrollY > innerHeight * 0.3) intro = 99;
      const t = clamp(intro / 1.9);
      introExplode = (1 - t) ** 3;
      introCopy = smooth(1.35, 2.15, intro);
      if (intro > 2.2) {
        intro = -1;
        introCopy = 1;
        introExplode = 0;
      }
    }

    world.frame(dt, time, u, hasPointer ? ndc : null, hasPointer && outside ? local : null, burst, introExplode);

    let hovered: ReturnType<Scene3D["pick"]> = null;
    if (hasPointer && !mobile) hovered = world.pick(ndc, u);
    world.windows.forEach((w) => w.setHover(w === hovered));
    hoveredHref = hovered?.href ?? null;
    root.toggleAttribute("data-fl-hover", !!hovered || over);

    copy(u, world.inside);
    // The inline styles have taken over from the pre-paint hiding class.
    root.classList.remove("fl-intro");
    speech(u);
  }

  // Clicks: open a project window, or scatter the portrait.
  window.addEventListener("click", (e) => {
    if ((e.target as HTMLElement).closest("a, button, [data-fl-sticker]")) return;
    if (hoveredHref) {
      const w = data.windows.find((x) => x.href === hoveredHref);
      diveTo(hoveredHref, w?.src ?? "");
      return;
    }
    if (world && root.hasAttribute("data-fl-hover") && burstT < 0) burstT = 0;
  });

  // "Open case": fly into the project's screen on the way to its case study.
  document.addEventListener("click", (e) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>("a[data-fl-dive]");
    if (!a || !world || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    diveTo(a.href, a.dataset.flDive || "");
  });

  // In-page links and the dock fly to the exact stop.
  document.addEventListener("click", (e) => {
    const go = (e.target as HTMLElement).closest<HTMLElement>("[data-fl-go]");
    if (go) {
      e.preventDefault();
      if (world) flyTo(Number(go.dataset.flGo));
      else document.querySelector(`[data-fl-key="${go.dataset.flGo}"]`)?.scrollIntoView();
      return;
    }
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>("a[href^='#']");
    if (!a || !world) return;
    const el = document.getElementById(a.getAttribute("href")!.slice(1));
    const key = el?.dataset.flKey;
    if (key === undefined) return;
    e.preventDefault();
    flyTo(Number(key));
  });

  // Keyboard: when focus moves into a section that is off-screen (Tab from the
  // header to "Open case", the email, ...), take the journey to that stop.
  document.addEventListener("focusin", (e) => {
    if (!world) return;
    const sec = (e.target as HTMLElement).closest<HTMLElement>("[data-fl-key]");
    if (!sec) return;
    const key = Number(sec.dataset.flKey);
    if (Math.abs(scrollToU(scrollY) - key) < 0.25) return;
    requestAnimationFrame(() => {
      const y = anchorFor(key);
      if (lenis) lenis.scrollTo(y, { immediate: true });
      else scrollTo(0, y);
    });
  });

  // ---- Lifecycle ------------------------------------------------------
  function size(): void {
    if (!world) return;
    world.resize(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, mobile ? 1.5 : 1.75));
  }

  function start(): void {
    root.classList.remove("fl-static");
    root.classList.add("fl-3d");
    mobile = innerWidth < MOBILE_BELOW;
    world = new Scene3D(canvas!, data.windows, data.portrait, data.portraitHead, mobile);
    size();
    measure();
    uSmooth = scrollToU(scrollY);
    // Arriving at a section link (e.g. back from a case study to #work):
    // land exactly on that stop.
    const target = location.hash ? document.getElementById(location.hash.slice(1)) : null;
    if (target?.dataset.flKey !== undefined) {
      scrollTo(0, anchorFor(Number(target.dataset.flKey)));
      uSmooth = scrollToU(scrollY);
    }
    if (!introPlayed && scrollY < 20 && !location.hash) {
      intro = 0;
      introCopy = 0;
    }
    introPlayed = true;
    lenis ??= new Lenis({ lerp: 0.09, smoothWheel: true });
    last = performance.now();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
  }

  function stop(): void {
    world?.dispose();
    world = null;
    lenis?.destroy();
    lenis = null;
    root.classList.remove("fl-3d");
    root.classList.add("fl-static");
    root.removeAttribute("data-fl-hover");
    root.removeAttribute("data-fl-inside");
    root.classList.remove("fl-intro");
    intro = -1;
    introCopy = 1;
    for (const el of fades) {
      el.style.opacity = "";
      el.style.transform = "";
      el.style.pointerEvents = "";
    }
    words.forEach((w) => w.setAttribute("data-lit", ""));
    bubble?.removeAttribute("data-show");
    dock?.removeAttribute("data-show");
    dock?.setAttribute("inert", "");
    // Keep the loop alive for the stickers only.
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
  }

  function setMotion(on: boolean): void {
    motion = on && has3D;
    if (motionBtn) {
      motionBtn.setAttribute("aria-pressed", String(motion));
      motionBtn.textContent = motion ? "Motion on" : "Motion off";
    }
    if (motion) start();
    else stop();
  }

  motionBtn?.addEventListener("click", () => {
    saveMotionPref(!motion);
    setMotion(!motion);
  });
  if (!has3D && motionBtn) motionBtn.hidden = true;

  let rt = 0;
  addEventListener("resize", () => {
    clearTimeout(rt);
    rt = window.setTimeout(() => {
      stickers?.clamp();
      if (!world) return;
      if (innerWidth < MOBILE_BELOW !== mobile) {
        stop();
        start();
      } else {
        size();
        measure();
      }
    }, 120);
  });
  addEventListener("load", () => world && measure());
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) cancelAnimationFrame(raf);
    else {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  });

  setMotion(motion);
}

/* ---------------------------------------------------------------------- */

/** Copy-the-email button, with a mailto fallback when the clipboard is blocked. */
function initCopyEmail(): void {
  document.querySelectorAll<HTMLButtonElement>("[data-fl-copy]").forEach((btn) => {
    const label = btn.querySelector("span") ?? btn;
    const original = label.textContent;
    btn.addEventListener("click", async () => {
      const email = btn.dataset.flCopy!;
      try {
        await navigator.clipboard.writeText(email);
        label.textContent = "Copied!";
        announce("Email address copied.");
      } catch {
        location.href = `mailto:${email}`;
        return;
      }
      setTimeout(() => (label.textContent = original), 1600);
    });
  });
}

/** Say something to screen readers through the page's polite live region. */
function announce(text: string): void {
  const status = document.querySelector<HTMLElement>("[data-fl-status]");
  if (!status) return;
  status.textContent = "";
  setTimeout(() => (status.textContent = text), 50);
}

/** Phones: the section links open from a Menu chip in the header. */
function initMenu(): void {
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

/** Testimonials arrive like messages: a typing indicator, then the quote. */
function initChat(): void {
  const msgs = [...document.querySelectorAll<HTMLElement>("[data-fl-msg]")];
  if (!msgs.length || !("IntersectionObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  msgs.forEach((m) => m.setAttribute("data-wait", ""));
  const io = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      msgs.forEach((m, i) => {
        setTimeout(() => m.setAttribute("data-typing", ""), i * 1500);
        setTimeout(() => {
          m.removeAttribute("data-typing");
          m.removeAttribute("data-wait");
        }, i * 1500 + 1000);
      });
    },
    { threshold: 0.35 },
  );
  io.observe(msgs[0]!.parentElement!);
}

/**
 * The tool icons in "what I do" are stickers: drag them, throw them, they
 * fly anywhere in the section, bounce off its edges (and the header) and knock
 * into each other. Each one is a disc of equal
 * mass; the one being dragged acts like a hand (it pushes, nothing pushes it).
 */
function initStickers(): { step(dt: number): void; clamp(): void } | null {
  const box = document.querySelector<HTMLElement>("[data-fl-stickers]");
  if (!box) return null;
  const els = [...box.querySelectorAll<HTMLElement>("[data-fl-sticker]")];
  const st = els.map((el) => ({
    el,
    fx: Number(el.dataset.x) || 0,
    fy: Number(el.dataset.y) || 0,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    r: Number(el.dataset.r) || 0,
    vr: 0,
    drag: false,
    lx: 0,
    ly: 0,
    lt: 0,
  }));
  const RESTITUTION = 0.82; // how bouncy a sticker-on-sticker hit is
  const HIT = 0.72; // contact distance as a share of the icon box (the artwork has padding and rounded corners)
  // The whole section is the playground. Positions stay relative to the
  // stickers' starting box, so the walls are the section's edges measured
  // from that box.
  const arena = box.closest<HTMLElement>(".fl-stick") ?? box;
  const header = document.querySelector<HTMLElement>(".fl-top");
  const bounds = () => {
    const b = box.getBoundingClientRect();
    const a = arena.getBoundingClientRect();
    const top = Math.max(a.top, header ? header.getBoundingClientRect().bottom : a.top);
    return { x0: a.left - b.left, x1: a.right - b.left, y0: top - b.top, y1: a.bottom - b.top, w: b.width, h: b.height };
  };
  // "Throw me" rides on the Illustrator sticker until any sticker is picked up.
  const tip = box.querySelector<HTMLElement>("[data-fl-tip]");
  const tipOn = els.find((el) => el.getAttribute("alt") === "Illustrator") ?? els[0];
  // It waits until the visitor has been on the section for a while.
  const TIP_DELAY = 1;
  const fadeEl = box.closest<HTMLElement>("[data-fl-fade]");
  let tipSeen = 0;
  const place = (s: (typeof st)[number]) => {
    s.el.style.transform = `translate(${s.x}px, ${s.y}px) rotate(${s.r}deg)`;
    if (tip && s.el === tipOn) {
      const w = s.el.offsetWidth;
      tip.style.transform = `translate(${s.x + w * 0.72}px, ${s.y + w * 0.06}px)`;
    }
  };
  const clampAll = () => {
    const b = bounds();
    st.forEach((s) => {
      const w = s.el.offsetWidth;
      s.x = Math.min(Math.max(b.x0, s.x), b.x1 - w);
      s.y = Math.min(Math.max(b.y0, s.y), b.y1 - w);
      place(s);
    });
  };
  // Start spread around the section, as fractions of its size. Until someone
  // touches a sticker, re-place them whenever the layout changes (the page may
  // still be settling when this runs).
  let touched = false;
  const layoutStart = () => {
    const b = bounds();
    st.forEach((s) => {
      s.x = s.fx * b.w;
      s.y = s.fy * b.h;
      place(s);
    });
  };
  layoutStart();
  new ResizeObserver(() => !touched && layoutStart()).observe(box);
  st.forEach((s) => {
    s.el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      touched = true;
      tip?.setAttribute("data-gone", "");
      s.el.setPointerCapture(e.pointerId);
      s.drag = true;
      s.vx = s.vy = 0;
      s.lx = e.clientX;
      s.ly = e.clientY;
      s.lt = performance.now();
      s.el.setAttribute("data-held", "");
    });
    s.el.addEventListener("pointermove", (e) => {
      if (!s.drag) return;
      const now = performance.now();
      const dt = Math.max(1, now - s.lt) / 1000;
      const dx = e.clientX - s.lx;
      const dy = e.clientY - s.ly;
      s.x += dx;
      s.y += dy;
      s.vx = dx / dt;
      s.vy = dy / dt;
      s.vr = dx * 0.6;
      s.lx = e.clientX;
      s.ly = e.clientY;
      s.lt = now;
      place(s);
    });
    const release = () => {
      s.drag = false;
      s.el.removeAttribute("data-held");
    };
    s.el.addEventListener("pointerup", release);
    s.el.addEventListener("pointercancel", release);
  });
  // Sticker-on-sticker collisions: push apart, then trade momentum along the
  // line between their centres.
  const collide = () => {
    let hit = false;
    for (let i = 0; i < st.length; i++) {
      for (let j = i + 1; j < st.length; j++) {
        const a = st[i]!;
        const c = st[j]!;
        if (a.drag && c.drag) continue;
        const wa = a.el.offsetWidth;
        const wc = c.el.offsetWidth;
        const dx = c.x + wc / 2 - (a.x + wa / 2);
        const dy = c.y + wc / 2 - (a.y + wa / 2);
        const d = Math.hypot(dx, dy) || 0.01;
        const min = ((wa + wc) / 2) * HIT;
        if (d >= min) continue;
        hit = true;
        const nx = dx / d;
        const ny = dy / d;
        const ia = a.drag ? 0 : 1;
        const ic = c.drag ? 0 : 1;
        const overlap = min - d;
        a.x -= nx * overlap * (ia / (ia + ic));
        a.y -= ny * overlap * (ia / (ia + ic));
        c.x += nx * overlap * (ic / (ia + ic));
        c.y += ny * overlap * (ic / (ia + ic));
        const rel = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny;
        if (rel < 0) {
          const jImp = (-(1 + RESTITUTION) * rel) / (ia + ic);
          a.vx -= jImp * ia * nx;
          a.vy -= jImp * ia * ny;
          c.vx += jImp * ic * nx;
          c.vy += jImp * ic * ny;
          // A glancing blow sets them spinning.
          const tang = (c.vx - a.vx) * -ny + (c.vy - a.vy) * nx;
          a.vr -= tang * 0.25 * ia;
          c.vr += tang * 0.25 * ic;
        }
      }
    }
    return hit;
  };

  return {
    clamp: () => (touched ? clampAll() : layoutStart()),
    step(dt) {
      const b = bounds();
      if (tip && !touched && !tip.hasAttribute("data-show")) {
        // On the section: its middle is on screen and its copy has faded in.
        const r = box.getBoundingClientRect();
        const op = fadeEl && fadeEl.style.opacity !== "" ? Number(fadeEl.style.opacity) : 1;
        const here = r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.5 && op > 0.9;
        tipSeen = here ? tipSeen + dt : 0;
        if (tipSeen >= TIP_DELAY) tip.setAttribute("data-show", "");
      }
      const now = performance.now();
      for (const s of st) {
        if (s.drag) {
          // A held sticker that has stopped moving has no velocity to pass on.
          if (now - s.lt > 80) s.vx = s.vy = 0;
          continue;
        }
        if (Math.abs(s.vx) + Math.abs(s.vy) + Math.abs(s.vr) < 2) {
          s.vx = s.vy = s.vr = 0;
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.r += s.vr * dt;
        const f = Math.exp(-2.2 * dt);
        s.vx *= f;
        s.vy *= f;
        s.vr *= Math.exp(-3 * dt);
      }
      // Two passes settle stacked contacts without visible overlap.
      const hit = collide();
      if (hit) collide();
      for (const s of st) {
        if (s.drag) continue;
        const w = s.el.offsetWidth;
        if (s.x < b.x0 || s.x > b.x1 - w) {
          s.vx *= -0.7;
          s.x = Math.min(Math.max(b.x0, s.x), b.x1 - w);
        }
        if (s.y < b.y0 || s.y > b.y1 - w) {
          s.vy *= -0.7;
          s.y = Math.min(Math.max(b.y0, s.y), b.y1 - w);
        }
        place(s);
      }
    },
  };
}
