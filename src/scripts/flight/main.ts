import * as THREE from "three";
import Lenis from "lenis";
import { FlightScene } from "./scene";
import type { PointerSample } from "./tangle";
import type { StationInfo } from "./stations";
import { KF } from "./path";
import { clamp, smooth } from "./util";

/**
 * Flight Plan: the page scrolls as normal HTML, and the scroll position flies
 * a camera through one continuous 3D world behind it.
 *
 * Every section carries data-fl-key (its keyframe index). Sticky sections hold
 * the camera still for part of their height ("dwell"), then the camera flies
 * to the next stop while the next section scrolls in. All copy stays real,
 * selectable HTML; the canvas is decoration that never holds information.
 *
 * Motion off (reduced-motion preference, the toggle, or no WebGL) drops the
 * canvas entirely and the page reads as a plain, complete document.
 */

const MOBILE_BELOW = 860;
const MOTION_KEY = "fl-motion";

interface Anchor {
  key: number;
  start: number; // scroll y where the dwell starts
  end: number; // scroll y where the dwell ends
}

const root = document.documentElement;

function readMotionPref(): boolean {
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(MOTION_KEY);
  } catch {
    /* storage blocked: fall back to the OS preference */
  }
  if (stored === "off") return false;
  if (stored === "on") return true;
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
    const c = document.createElement("canvas");
    return !!c.getContext("webgl2");
  } catch {
    return false;
  }
}

export function initFlight(): void {
  const canvas = document.querySelector<HTMLCanvasElement>("[data-fl-canvas]");
  const dataEl = document.querySelector<HTMLScriptElement>("[data-fl-stations]");
  if (!canvas || !dataEl) return;
  const infos = JSON.parse(dataEl.textContent || "[]") as StationInfo[];

  const sections = [...document.querySelectorAll<HTMLElement>("[data-fl-key]")];
  const fades = [...document.querySelectorAll<HTMLElement>("[data-fl-fade]")];
  const ways = [...document.querySelectorAll<HTMLAnchorElement>("[data-fl-way]")];
  const readout = document.querySelector<HTMLElement>("[data-fl-readout]");
  const bar = document.querySelector<HTMLElement>("[data-fl-bar]");
  const meter = document.querySelector<HTMLElement>("[data-fl-meter]");
  const hint = document.querySelector<HTMLElement>("[data-fl-hint]");
  const praise = document.querySelector<HTMLElement>("[data-fl-praise]");
  const words = [...document.querySelectorAll<HTMLElement>("[data-fl-word]")];
  const motionBtn = document.querySelector<HTMLButtonElement>("[data-fl-motion]");
  const labels: Record<number, string> = {};
  sections.forEach((s) => (labels[Number(s.dataset.flKey)] = s.dataset.flLabel || ""));

  const has3D = webglAvailable();
  let motion = has3D && readMotionPref();

  let world: FlightScene | null = null;
  let lenis: Lenis | null = null;
  let raf = 0;
  let anchors: Anchor[] = [];
  let maxScroll = 1;
  let uSmooth = 0;
  let last = performance.now();
  let time = 0;
  let mobile = window.innerWidth < MOBILE_BELOW;
  let praised = false;

  // ---- Pointer ----------------------------------------------------------
  const ndc = new THREE.Vector2();
  let hasPointer = false;
  let lastMove = 0;
  const pointer: PointerSample = { world: new THREE.Vector3(), vel: new THREE.Vector2(), moving: false };
  const prevWorld = new THREE.Vector3();
  let prevValid = false;

  window.addEventListener(
    "pointermove",
    (e) => {
      ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
      hasPointer = true;
      lastMove = performance.now();
    },
    { passive: true },
  );
  document.addEventListener("pointerleave", () => (hasPointer = false));

  // ---- Scroll geometry ----------------------------------------------------
  function measure(): void {
    const vh = window.innerHeight;
    maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
    anchors = sections.map((el) => {
      const key = Number(el.dataset.flKey);
      const top = el.getBoundingClientRect().top + window.scrollY;
      const h = el.offsetHeight;
      if (key === KF.hero) return { key, start: 0, end: 0 };
      if (key === KF.contact) return { key, start: maxScroll, end: maxScroll };
      if (el.dataset.flSticky !== undefined) {
        // Sticky: camera holds while the middle 36% of the hold scrolls by.
        const hold = Math.max(0, h - vh);
        const mid = top + hold / 2;
        return { key, start: mid - hold * 0.18, end: mid + hold * 0.18 };
      }
      const mid = top + h / 2 - vh / 2;
      return { key, start: mid, end: mid };
    });
    anchors.sort((a, b) => a.key - b.key);
  }

  /** Scroll y -> fractional keyframe index, easing in and out of each stop. */
  function scrollToU(y: number): number {
    if (!anchors.length) return 0;
    if (y <= anchors[0]!.end) return anchors[0]!.key;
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

  // ---- HUD + copy ---------------------------------------------------------
  function hud(u: number): void {
    const near = Math.round(u);
    if (readout) {
      const label = labels[near] ?? "";
      readout.textContent = `WP ${String(near).padStart(2, "0")} · ${label.toUpperCase()}`;
    }
    if (bar) bar.style.transform = `scaleX(${clamp(u / KF.contact)})`;
    // Out of the way of the footer at the end.
    if (readout?.parentElement) readout.parentElement.style.opacity = String(1 - smooth(8.4, 8.9, u));
    ways.forEach((w) => {
      const k = Number(w.dataset.flWay);
      w.toggleAttribute("data-active", Math.abs(u - k) < 0.5);
    });
  }

  function copy(u: number): void {
    // Sticky copy fades in as the camera arrives and out as it leaves.
    for (const el of fades) {
      const k = Number(el.dataset.flFade);
      const d = Math.abs(u - k);
      const vis = k === KF.hero ? 1 - smooth(0.12, 0.42, u) : 1 - smooth(0.2, 0.46, d);
      el.style.opacity = String(vis);
      el.style.transform = `translateY(${(u < k ? 1 : -1) * (1 - vis) * 28}px)`;
      el.style.visibility = vis < 0.01 ? "hidden" : "visible";
    }
    // Statement lights up word by word as the tangle resolves.
    const lit = Math.round(smooth(0.35, 1.0, u) * words.length);
    words.forEach((w, i) => w.toggleAttribute("data-lit", i < lit));
    if (hint) hint.style.opacity = String(1 - smooth(0.05, 0.3, u));
  }

  // ---- Loop ---------------------------------------------------------------
  function tick(now: number): void {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    lenis?.raf(now);
    if (!world) return;

    const target = scrollToU(window.scrollY);
    uSmooth += (target - uSmooth) * Math.min(1, dt * 7);
    if (Math.abs(target - uSmooth) < 1e-4) uSmooth = target;
    const u = uSmooth;

    // Pointer on the tangle plane, and its velocity.
    let sample: PointerSample | null = null;
    if (hasPointer && u < 0.5) {
      const hit = world.pointerToPlane(ndc, pointer.world);
      if (hit) {
        if (prevValid && dt > 0) {
          pointer.vel.x += ((pointer.world.x - prevWorld.x) / dt - pointer.vel.x) * 0.5;
          pointer.vel.y += ((pointer.world.y - prevWorld.y) / dt - pointer.vel.y) * 0.5;
        }
        prevWorld.copy(pointer.world);
        prevValid = true;
        pointer.moving = now - lastMove < 90;
        sample = pointer;
      }
    } else {
      prevValid = false;
    }

    world.frame(dt, time, u, sample, hasPointer ? ndc : null);

    // Hover on case panels.
    let hovered: ReturnType<FlightScene["pick"]> = null;
    if (hasPointer && !mobile) hovered = world.pick(ndc, u);
    world.stations.forEach((s) => s.setHover(s === hovered));
    root.toggleAttribute("data-fl-hover", !!hovered);
    hoveredHref = hovered?.href ?? null;

    // Untangle meter.
    if (meter && u < 0.5) {
      const pct = Math.round(world.tangle.untangled() * 100);
      meter.textContent = `${pct}%`;
      if (pct >= 55 && !praised && praise) {
        praised = true;
        praise.hidden = false;
      }
    }

    hud(u);
    copy(u);
  }
  let hoveredHref: string | null = null;

  window.addEventListener("click", (e) => {
    if (!hoveredHref) return;
    const t = e.target as HTMLElement;
    if (t.closest("a, button")) return;
    window.location.href = hoveredHref;
  });

  // ---- Lifecycle ----------------------------------------------------------
  function size(): void {
    if (!world) return;
    const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 1.75);
    world.resize(window.innerWidth, window.innerHeight, dpr);
  }

  function start(): void {
    root.classList.remove("fl-static");
    root.classList.add("fl-3d");
    mobile = window.innerWidth < MOBILE_BELOW;
    world = new FlightScene(canvas!, infos, mobile);
    size();
    measure();
    uSmooth = scrollToU(window.scrollY);
    if (!lenis) {
      lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    }
    last = performance.now();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
  }

  function stop(): void {
    cancelAnimationFrame(raf);
    world?.dispose();
    world = null;
    lenis?.destroy();
    lenis = null;
    root.classList.remove("fl-3d");
    root.classList.add("fl-static");
    root.removeAttribute("data-fl-hover");
    for (const el of fades) {
      el.style.opacity = "";
      el.style.transform = "";
      el.style.visibility = "";
    }
    words.forEach((w) => w.setAttribute("data-lit", ""));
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
    const next = !motion;
    saveMotionPref(next);
    setMotion(next);
  });
  if (!has3D && motionBtn) motionBtn.hidden = true;

  // Waypoint links fly to the exact stop rather than the section's top edge.
  document.addEventListener("click", (e) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>("a[href^='#']");
    if (!a || !world) return;
    const id = a.getAttribute("href")!.slice(1);
    const el = document.getElementById(id);
    const key = el?.dataset.flKey;
    if (key === undefined) return;
    e.preventDefault();
    const y = anchorFor(Number(key));
    const dist = Math.abs(y - window.scrollY) / window.innerHeight;
    lenis?.scrollTo(y, { duration: Math.min(4, 1.2 + dist * 0.18) });
    history.replaceState(null, "", `#${id}`);
  });

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (!world) return;
      const nowMobile = window.innerWidth < MOBILE_BELOW;
      if (nowMobile !== mobile) {
        stop();
        start();
      } else {
        size();
        measure();
      }
    }, 120);
  });
  window.addEventListener("load", () => world && measure());

  document.addEventListener("visibilitychange", () => {
    if (!world) return;
    if (document.hidden) cancelAnimationFrame(raf);
    else {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  });

  setMotion(motion);
}
