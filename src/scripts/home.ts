/**
 * Homepage scroll behaviour, ported from the DC build's logic class.
 *
 * The wiring order matters and is preserved exactly: GSAP's ticker drives
 * Lenis, and Lenis drives ScrollTrigger — one clock for the smooth scroll and
 * every scroll-linked pin/scrub. Unlike the DC version this needs no CDN
 * polling; the imports are real dependencies, so everything is ready up front.
 */
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { initCursorTheme } from "./cursor";
import { initTypewriter } from "./typewriter";

const DIM = "rgba(245,241,232,0.22)";

const prefersReduced = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/**
 * Word-by-word highlight of the Introduction statement.
 *
 * The words are rendered (and fully lit) in the HTML — this only takes over
 * their colour. Dimming happens here, on setup, so the statement is never
 * left unreadable when the scroll effects don't run at all.
 */
function makeStatement(root: HTMLElement) {
  const spans = [...root.querySelectorAll<HTMLElement>("[data-word]")];
  const litColour = (el: HTMLElement) => (el.hasAttribute("data-accent") ? "var(--accent, #2683C6)" : "#F5F1E8");
  for (const s of spans) s.style.color = DIM;

  let lit = -1;
  return (progress: number) => {
    const count = Math.round(Math.max(0, Math.min(1, progress)) * spans.length);
    if (count === lit) return;
    lit = count;
    spans.forEach((s, i) => {
      s.style.color = i < count ? litColour(s) : DIM;
    });
  };
}

/** IntersectionObserver entrance reveals for [data-reveal]. */
function initReveals() {
  const hiddenFor = (type: string, orig: string) => {
    if (type === "left") return (orig ? orig + " " : "") + "translateX(-70px)";
    if (type === "right") return (orig ? orig + " " : "") + "translateX(70px)";
    if (type === "pop") return (orig ? orig + " " : "") + "scale(0.5) translateY(24px)";
    return (orig ? orig + " " : "") + "translateY(70px)";
  };
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        const delay = parseInt(el.dataset.revealDelay || "0", 10);
        const origTransform = el.dataset.origTransform || "";
        const origTransition = el.dataset.origTransition || "";
        el.style.transition = `opacity 0.8s ease ${delay}ms, transform 0.8s cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms`;
        el.style.opacity = "1";
        el.style.transform = origTransform;
        setTimeout(() => {
          el.style.transition = origTransition;
        }, 900 + delay);
        io.unobserve(el);
      }
    },
    { threshold: 0.15 },
  );
  document.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => {
    el.dataset.origTransform = el.style.transform || "";
    el.dataset.origTransition = el.style.transition || "";
    el.style.transition = "none";
    el.style.opacity = "0";
    el.style.transform = hiddenFor(el.dataset.reveal || "up", el.style.transform || "");
    io.observe(el);
  });
}

/** Scroll-position parallax for [data-parallax] elements. */
function initParallax() {
  const items = [...document.querySelectorAll<HTMLElement>("[data-parallax]")].map((el) => ({
    el,
    amp: parseFloat(el.dataset.parallax || "0"),
    sec: el.closest("section"),
    base: el.style.transform || "",
  }));
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const vh = window.innerHeight;
      for (const { el, amp, sec, base } of items) {
        if (!sec) continue;
        const r = sec.getBoundingClientRect();
        if (r.bottom < -150 || r.top > vh + 150) continue;
        const prog = ((r.top + r.height / 2 - vh / 2) / (vh + r.height)) * 2;
        el.style.transform = `translateY(${(prog * amp).toFixed(1)}px)` + (base ? " " + base : "");
      }
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

/** Progress bar + velocity-reactive marquee. */
function initScrollFlavor() {
  const progress = document.querySelector<HTMLElement>("[data-progress]");
  const marquee = document.querySelector<HTMLElement>("[data-marquee]");
  const reduce = prefersReduced();

  let last = window.scrollY;
  let vel = 0;
  const onScroll = () => {
    const y = window.scrollY;
    const vh = window.innerHeight;
    vel += y - last - vel * 0.4;
    last = y;
    if (progress) {
      const max = Math.max(1, document.documentElement.scrollHeight - vh);
      progress.style.transform = `scaleX(${Math.min(1, y / max).toFixed(4)})`;
    }
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  let x = 0;
  const tick = () => {
    if (marquee && !reduce) {
      const w = marquee.scrollWidth / 2;
      x -= 0.6 + vel * 0.35;
      if (w) {
        if (x <= -w) x += w;
        if (x > 0) x -= w;
      }
      marquee.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
      vel *= 0.9;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/** Per-letter proximity scale on the hero name. */
function initHeroProximity() {
  const hero = document.querySelector<HTMLElement>("[data-hero]");
  const letters = [...document.querySelectorAll<HTMLElement>("[data-hero-letter]")];
  if (!hero || !letters.length) return;
  const RADIUS = 190;
  const MAX_BOOST = 0.32;
  window.addEventListener(
    "mousemove",
    (e) => {
      const rect = hero.getBoundingClientRect();
      if (rect.bottom < 0) return;
      for (const el of letters) {
        const r = el.getBoundingClientRect();
        const dist = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
        const t = Math.max(0, 1 - dist / RADIUS);
        el.style.transform = `scale(${(1 + MAX_BOOST * t * t).toFixed(3)})`;
      }
    },
    { passive: true },
  );
}

/**
 * Hero grid highlight — cells of the paper grid light up under the cursor and
 * fade out behind it, leaving a trail.
 *
 * Snapped to the same 40px pitch the background gradient draws, so it reads as
 * the grid reacting rather than a glow following the mouse. Driven by pointer
 * maths rather than per-cell `:hover`: the hero content sits on top, so real
 * hover targets would go dead exactly where the giant name is.
 *
 * One canvas instead of ~800 divs — at 1440x900 that grid is 36 x 23 cells,
 * and a lit cell is just a timestamp whose age becomes alpha.
 */
function initHeroGrid(): (() => void) | undefined {
  // No pointer, no effect — don't allocate a canvas on touch devices.
  if (prefersReduced() || !window.matchMedia?.("(hover: hover)").matches) return undefined;

  const hero = document.querySelector<HTMLElement>("[data-hero]");
  const canvas = document.querySelector<HTMLCanvasElement>("[data-hero-canvas]");
  const ctx = canvas?.getContext("2d");
  if (!hero || !canvas || !ctx) return undefined;

  // These mirror the hero's background gradient exactly. Both axes are
  // top/left anchored (the horizontal rule uses 180deg, not 0deg, so its
  // position does not shift with the hero's height) — which is what lets a
  // box be drawn at a fixed offset from the origin on both axes.
  const CELL = 40; // grid pitch
  const LINE = 4; // rule thickness — fill the box, not the rule
  const HOLD = 100; // ms at full strength before fading
  const FADE = 700; // ms to fade out
  const PEAK = 0.09; // alpha of the cell directly under the cursor
  const NEIGHBOUR = 0; // neighbours light at this fraction of PEAK (0 = single cell)

  /** cell key -> when it was lit, and how strongly */
  const lit = new Map<string, { t: number; s: number }>();
  let w = 0;
  let h = 0;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = hero.getBoundingClientRect();
    w = r.width;
    h = r.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const onMove = (e: MouseEvent) => {
    const r = hero.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (x < 0 || y < 0 || x > r.width || y > r.height) return;

    const col = Math.floor(x / CELL);
    const row = Math.floor(y / CELL);
    const now = performance.now();
    for (let dc = -1; dc <= 1; dc++) {
      for (let dr = -1; dr <= 1; dr++) {
        const s = dc === 0 && dr === 0 ? 1 : NEIGHBOUR;
        if (s <= 0) continue; // NEIGHBOUR 0 — don't track invisible cells
        const key = col + dc + "," + (row + dr);
        const prev = lit.get(key);
        // A weaker touch must not restart a brighter cell's fade — otherwise
        // trailing neighbours would keep resetting the one just left behind.
        if (!prev || s >= prev.s) lit.set(key, { t: now, s });
      }
    }
  };

  const draw = () => {
    const r = hero.getBoundingClientRect();
    // The hero lifts away on scroll — stop drawing once it is off screen.
    if (r.bottom <= 0 || r.top >= window.innerHeight) {
      if (lit.size) {
        lit.clear();
        ctx.clearRect(0, 0, w, h);
      }
      return;
    }
    const now = performance.now();
    ctx.clearRect(0, 0, w, h);
    for (const [key, cell] of lit) {
      const age = now - cell.t;
      if (age > HOLD + FADE) {
        lit.delete(key);
        continue;
      }
      const k = age <= HOLD ? 1 : 1 - (age - HOLD) / FADE;
      const comma = key.indexOf(",");
      const col = +key.slice(0, comma);
      const row = +key.slice(comma + 1);
      ctx.fillStyle = `rgba(27,25,22,${(PEAK * cell.s * k).toFixed(4)})`;
      ctx.fillRect(col * CELL + LINE, row * CELL + LINE, CELL - LINE, CELL - LINE);
    }
  };

  resize();
  window.addEventListener("mousemove", onMove, { passive: true });
  window.addEventListener("resize", resize);
  gsap.ticker.add(draw);

  return () => {
    gsap.ticker.remove(draw);
    window.removeEventListener("mousemove", onMove);
    window.removeEventListener("resize", resize);
    lit.clear();
    ctx.clearRect(0, 0, w, h);
  };
}

/** Flashlight reveal of the Introduction dot grid. */
function initDotsFlashlight() {
  const dots = document.querySelector<HTMLElement>("[data-dots]");
  const sec = document.querySelector<HTMLElement>("[data-intro]");
  if (!dots || !sec) return;
  window.addEventListener(
    "mousemove",
    (e) => {
      const r = sec.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      dots.style.setProperty("--mx", (e.clientX - r.left).toFixed(1) + "px");
      dots.style.setProperty("--my", (e.clientY - r.top).toFixed(1) + "px");
    },
    { passive: true },
  );
}

/** Full-screen menu with the curved SVG swipe. */
function initMenu() {
  const btn = document.querySelector<HTMLButtonElement>("[data-menu-toggle]");
  const overlay = document.querySelector<HTMLElement>("[data-menu-overlay]");
  const path = document.querySelector<SVGPathElement>("[data-menu-path]");
  const links = document.querySelector<HTMLElement>("[data-menu-links]");
  const barTop = document.querySelector<SVGLineElement>("[data-bar-top]");
  const barBot = document.querySelector<SVGLineElement>("[data-bar-bot]");
  const nav = document.querySelector<HTMLElement>("[data-nav]");
  if (!btn || !overlay || !path || !links) return;

  let open = false;
  let active = false;
  let raf = 0;
  let linksTimer = 0;

  const pathFor = (phase: "open" | "close", p: number) => {
    const W = 100, H = 100, amp = 32;
    const bulge = amp * Math.sin(p * Math.PI);
    if (phase === "open") {
      const edge = W * (1 - p);
      return `M ${edge} 0 Q ${edge - bulge} ${H / 2} ${edge} ${H} L ${W} ${H} L ${W} 0 Z`;
    }
    const redge = W * (1 - p);
    return `M 0 0 L ${redge} 0 Q ${redge + bulge} ${H / 2} ${redge} ${H} L 0 ${H} Z`;
  };

  const tween = (phase: "open" | "close", cb?: () => void) => {
    cancelAnimationFrame(raf);
    const dur = 760;
    const t0 = performance.now();
    const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / dur);
      path.setAttribute("d", pathFor(phase, easeOut(t)));
      if (t < 1) raf = requestAnimationFrame(step);
      else cb?.();
    };
    raf = requestAnimationFrame(step);
  };

  const updateIcon = () => {
    let theme = "light";
    if (open || active) {
      theme = "dark";
    } else {
      const stack = document.elementsFromPoint(window.innerWidth - 58, 54) || [];
      for (const el of stack) {
        if (nav?.contains(el)) continue;
        const themed = (el as HTMLElement).closest?.("[data-nav-theme]");
        if (themed) {
          theme = themed.getAttribute("data-nav-theme") || "light";
          break;
        }
      }
    }
    const color = theme === "dark" ? "#FEFEF6" : "#192A51";
    barTop?.setAttribute("stroke", color);
    barBot?.setAttribute("stroke", color);
    // The toggle is fixed, so it floats over whatever section happens to be
    // behind it and sits outside all of them in the DOM. The cursor stylesheet
    // keys off this attribute to stay legible against what is actually there.
    btn?.setAttribute("data-cursor-theme", theme);
  };

  const setBars = () => {
    if (barTop) barTop.style.transform = open ? "translateY(4px) rotate(45deg)" : "translateY(0px) rotate(0deg)";
    if (barBot) barBot.style.transform = open ? "translateY(-4px) rotate(-45deg)" : "translateY(0px) rotate(0deg)";
  };

  const setOpen = (next: boolean) => {
    if (next === open) return;
    open = next;
    setBars();
    if (open) {
      active = true;
      overlay.style.pointerEvents = "auto";
      tween("open");
      clearTimeout(linksTimer);
      linksTimer = window.setTimeout(() => {
        links.style.visibility = "visible";
        links.style.opacity = "1";
        links.style.transform = "translateY(0)";
      }, 280);
      lenisRef?.stop();
    } else {
      clearTimeout(linksTimer);
      links.style.opacity = "0";
      links.style.transform = "translateY(22px)";
      tween("close", () => {
        overlay.style.pointerEvents = "none";
        links.style.visibility = "hidden";
        active = false;
        updateIcon();
      });
      lenisRef?.start();
    }
    updateIcon();
  };

  btn.addEventListener("click", () => setOpen(!open));
  links.querySelectorAll("a").forEach((a) => {
    a.addEventListener("click", () => setOpen(false));
    a.addEventListener("mouseenter", () => (a.style.color = "#2683C6"));
    a.addEventListener("mouseleave", () => (a.style.color = "#F5F1E8"));
  });
  // updateIcon hit-tests what is behind the fixed toggle, so it has to read
  // after ScrollTrigger has applied its pin transform — not before. The raw
  // scroll event fires first, so the read is deferred a frame.
  let queued = false;
  window.addEventListener(
    "scroll",
    () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        updateIcon();
      });
    },
    { passive: true },
  );
  // The frame defer alone is not enough. Settling inside the pinned curtain
  // takes more than one frame, and once scrolling stops no further scroll
  // event arrives to correct the stale read — measured as the toggle staying
  // in its light state with the dark Introduction already behind it. These
  // fire after the transforms land, including on the last one.
  ScrollTrigger.addEventListener("scrollEnd", updateIcon);
  ScrollTrigger.addEventListener("refresh", updateIcon);
  updateIcon();
}

let lenisRef: Lenis | null = null;

export function initHome(): void {
  const accent = document.documentElement.dataset.accent || "#2683C6";
  document.documentElement.style.setProperty("--accent", accent);

  initHeroProximity();
  initHeroGrid();
  initDotsFlashlight();
  initMenu();
  initCursorTheme();
  initTypewriter();

  // Deferred so layout has settled before we measure anything.
  setTimeout(() => {
    initReveals();
    initParallax();
    initScrollFlavor();
    initSmoothScroll();
  }, 60);
}

function initSmoothScroll() {
  if (prefersReduced()) return;

  const lenis = new Lenis({
    duration: 1.4,
    easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    wheelMultiplier: 1,
    touchMultiplier: 1.6,
  });
  lenisRef = lenis;

  // One clock: GSAP ticker -> Lenis -> ScrollTrigger.
  gsap.registerPlugin(ScrollTrigger);
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  initScrollTriggers();
}

function initScrollTriggers() {
  const intro = document.querySelector<HTMLElement>("[data-intro]");
  const statementRoot = document.querySelector<HTMLElement>("[data-statement]");
  if (!intro || !statementRoot) return;
  const setLit = makeStatement(statementRoot);

  const mm = gsap.matchMedia();

  // Desktop / tablet: pin the Introduction and scrub the highlight across it.
  // Desktop: one pinned phase covering the curtain reveal and the statement.
  //
  // The hero is taken out of flow (CSS, gated on `data-curtain-ready`) so it
  // lies directly on top of the Introduction. Pinning their shared wrapper
  // holds both in the viewport while the hero is translated straight up — the
  // curtain rising off a stage that is already dressed. The Introduction is
  // not static behind it: its content starts low and dim and settles into
  // place over the same scrub. Once the curtain is clear, the remaining scroll
  // drives the word-by-word statement highlight.
  mm.add("(min-width: 861px)", () => {
    const wrap = document.querySelector<HTMLElement>("[data-curtain]");
    const hero = document.querySelector<HTMLElement>("[data-hero]");
    const introInner = document.querySelector<HTMLElement>("[data-intro-grid]");
    const dots = document.querySelector<HTMLElement>("[data-dots]");
    if (!wrap || !hero || !introInner) return;

    document.documentElement.setAttribute("data-curtain-ready", "");

    // Scroll budget in viewports: raise the curtain, then light the statement.
    //
    // The two phases overlap. Measured at 1440x804, the rising hero clears the
    // top of the statement at ~0.65 of the curtain, so the words can start
    // there instead of waiting for the curtain to finish — no reason to make a
    // reader scroll past a sentence that is already fully on screen. That plus
    // a shorter light phase takes the pin from 2.2 viewports down to 1.25.
    const CURTAIN = 1;
    const LIGHT_START = 0.65;
    const LIGHT = 0.6;
    const TOTAL = LIGHT_START + LIGHT;

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: wrap,
        start: "top top",
        end: () => "+=" + window.innerHeight * TOTAL,
        pin: true,
        pinSpacing: true,
        anticipatePin: 1,
        scrub: 0.6,
        invalidateOnRefresh: true,
        // Words hold at zero until the statement is uncovered, then run across
        // the remaining scroll. setLit clamps, so the lead-in is safe.
        onUpdate: (self) => setLit((self.progress * TOTAL - LIGHT_START) / LIGHT),
      },
    });

    tl.to(hero, { yPercent: -100, ease: "none", duration: CURTAIN }, 0).fromTo(
      introInner,
      { y: 96, opacity: 0.45 },
      { y: 0, opacity: 1, ease: "none", duration: CURTAIN },
      0,
    );
    // Dot grid drifts at its own rate so the background has depth behind the copy.
    if (dots) tl.fromTo(dots, { y: 40 }, { y: 0, ease: "none", duration: CURTAIN }, 0);
    // Hold the pin for whatever of the light phase outlasts the curtain, so the
    // timeline spans TOTAL and progress maps to the scroll budget above.
    tl.to({}, { duration: Math.max(0, TOTAL - CURTAIN) });

    const work = buildWorkList();
    return () => {
      document.documentElement.removeAttribute("data-curtain-ready");
      tl.scrollTrigger?.kill();
      tl.kill();
      gsap.set(dots ? [hero, introInner, dots] : [hero, introInner], { clearProps: "all" });
      work?.();
    };
  });

  // Mobile: stacked layout is taller than the viewport, so don't pin.
  mm.add("(max-width: 860px)", () => {
    const st = ScrollTrigger.create({
      trigger: intro,
      start: "top 75%",
      end: "bottom 55%",
      onUpdate: (self) => setLit(self.progress),
    });
    return () => st.kill();
  });

  ScrollTrigger.refresh();
  honourHash();
}

/**
 * Re-resolve a URL hash after the pins exist.
 *
 * The browser jumps to `#work` while the page is still unpinned, then
 * ScrollTrigger inserts the curtain's pin spacing above it and the target
 * slides out from under the viewport. Measured at 1440x900: the browser lands
 * at 804 while the section ends up at 1809, so the visitor arrives a full
 * screen short, inside the Introduction, and nothing corrects it.
 *
 * Called once after ScrollTrigger.refresh(), when the layout is final. Not
 * needed on the reduced-motion path, where no pin is created at all.
 */
function honourHash(): void {
  const hash = window.location.hash;
  if (hash.length < 2) return;
  let target: Element | null = null;
  try {
    target = document.querySelector(hash);
  } catch {
    return; // not a usable selector
  }
  if (!target) return;
  const y = target.getBoundingClientRect().top + window.scrollY;
  // Jump rather than glide: this is an arrival, not a navigation the visitor
  // watched happen, and a long scroll from the top would be disorienting.
  if (lenisRef) lenisRef.scrollTo(y, { immediate: true });
  else window.scrollTo(0, y);
}

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);

/**
 * Curated Work list — each row is an aperture that opens as it scrolls.
 *
 * Two independent motions, both driven by the row's distance from the top of
 * the viewport:
 *
 *  - **Height opens and latches.** A row grows from the resting strip to full
 *    height as it rises, reaching full size just before its top hits the top
 *    of the viewport, and stays open afterwards. Rows never re-collapse.
 *  - **Width swells and settles.** The panel widens to a peak as it crosses
 *    the focus line, then eases back to its base width — so the project
 *    currently in focus reads wider than its neighbours.
 *
 * The mockup inside is a fixed size throughout, so the panel behaves as a
 * mask: it crops the shot when closed and reveals backdrop around it when
 * open. Info text is a class toggle with a CSS transition rather than a
 * scrub, so it fades rather than tracking the scroll frame-by-frame.
 */
function buildWorkList(): (() => void) | undefined {
  const rows = [...document.querySelectorAll<HTMLElement>("[data-work-row]")];
  if (!rows.length) return undefined;

  // Take over the layout. Until this flag is set the CSS keeps every row
  // open and labelled, so reduced-motion and no-JavaScript visitors still see
  // each project's title, outcome and button.
  document.documentElement.setAttribute("data-work-ready", "");

  const panels = rows.map((r) => r.querySelector<HTMLElement>("[data-work-panel]"));
  const infos = rows.map((r) => r.querySelector<HTMLElement>("[data-work-info]"));

  const update = () => {
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    const restH = vh * 0.28;
    const openH = vh * 0.72;
    const baseW = vw * 0.48;
    const peakW = vw * 0.6;
    const focus = vh * 0.22; // where the swell peaks
    const swellSpan = vh * 0.97;

    // Read every position first — writing heights reflows the rows below, so
    // measuring up front keeps this to one layout pass per frame.
    const tops = rows.map((r) => r.getBoundingClientRect().top);

    for (let i = 0; i < rows.length; i++) {
      const top = tops[i]!;
      const open = clamp01((vh - top) / (vh * 0.9));
      const swell = clamp01(1 - Math.abs(top - focus) / swellSpan);

      const h = restH + (openH - restH) * open;
      const w = baseW + (peakW - baseW) * swell;

      rows[i]!.style.height = h.toFixed(1) + "px";
      const panel = panels[i];
      if (panel) {
        panel.style.height = h.toFixed(1) + "px";
        panel.style.width = w.toFixed(1) + "px";
      }
      infos[i]?.classList.toggle("is-visible", open > 0.35);
    }
  };

  // Runs on the shared GSAP ticker so it stays on the same clock as Lenis.
  gsap.ticker.add(update);
  window.addEventListener("resize", update);
  update();

  return () => {
    gsap.ticker.remove(update);
    document.documentElement.removeAttribute("data-work-ready");
    window.removeEventListener("resize", update);
    for (let i = 0; i < rows.length; i++) {
      rows[i]!.style.removeProperty("height");
      panels[i]?.style.removeProperty("height");
      panels[i]?.style.removeProperty("width");
      infos[i]?.classList.remove("is-visible");
    }
  };
}
