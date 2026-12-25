// The page: turns scroll and pointer into a walk along the wall, and keeps the copy painted on it.
import { createEngine } from "./gl.js";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, main = $("#main"), readers = $("#readers"), track = $(".track"), canvas = $("#gl"), Q = new URLSearchParams(location.search);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const SMALL = matchMedia("(max-width:860px),(max-aspect-ratio:21/20),(max-height:560px)"), BAYW = 12, HALF = 5.75, PART = 2.6, GREET = ["Hi, I'm DJ.", "Kumusta!", "Mabuhay!"], TITLE = document.title;
const LAYERS = { "hey-uli": 1, invoisure: 2, capchainx: 3, "free-musictribe": 4 }, HERO = { 1: "hey-uli-landing", 2: "invoisure-g1", 3: "capchainx-g1", 4: "freemt-g1" };
// wall colour per room, and whether it is a dark room
const ROOMS = [["#f5f1e9"], ["#f5f1e9"], ["#f3f0ea"], ["#eedfd8"], ["#d8e5ea"], ["#1f3158", 1], ["#e3cbb6"], ["#17213d", 1], ["#eeebe3"], ["#f5f1e9"]];
// a case study's hall: the wall colour of the title room, the hall itself and the room where the insight is said (1 = dark)
const HALLS = { "hey-uli": [["#e9b8aa"], ["#eedfd8"], ["#5d2c2b", 1]], invoisure: [["#a9cbdb"], ["#d8e5ea"], ["#17405a", 1]], capchainx: [["#16264a", 1], ["#1f3158", 1], ["#dfe6f2"]], "free-musictribe": [["#e2b18a"], ["#eedfd1"], ["#4a2a1c", 1]] };
const HB = 10, HN = 14, HX = 180, SAY = 9, tone = (slug, h) => HALLS[slug][h === 0 ? 0 : h === SAY ? 2 : 1], hallHold = .12, hallGo = .3;
// how long each room holds you, in screen heights (phones pause longer on the quotes)
const HOLD = [.35, 1.35, .45, .55, .55, .55, .55, .5, .8, .3], HOLDS = [.25, 1, .35, .4, .4, .4, .4, .4, 1.7, .25]; let GO = 1;
const pref = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const bays = $$(".bay").map((el) => ({ el, in: $(".in", el), h: $(".h2", el), k: +el.dataset.k })), words = $$(".w"), bubble = $(".bubble"), bubbleText = $("span", bubble), rail = $$(".rail a");

let E = null, running = false, phone = SMALL.matches, vh = innerHeight, vw = innerWidth, marks = [], u = 0, cover = 1, last = 0, clock = 0;
let reading = null, want = null, seq = null, zoomK = 0, doorK = 1, walk = false, stops = [], stations = [], still_ = false, greet = 0, over = false, hot = 0, dark = null;
const ptr = { x: 0, y: 0, on: false, ui: false };

function measure() {
  vw = document.documentElement.clientWidth; phone = SMALL.matches; vh = (phone && canvas.clientHeight) || innerHeight; GO = phone ? .75 : 1; let y = 0; marks = (phone ? HOLDS : HOLD).map((h, k) => { const hold = h * vh, m = { a: y, b: y + hold }; y = m.b + GO * vh; return m; });
  still_ = root.classList.contains("still"); walk = !still_ && vw >= 1080 && vh >= 600 && vw / vh >= 1.22;
  stops = Array.from({ length: HN }, (_, k) => ({ a: k * (hallHold + hallGo) * vh, b: (k * (hallHold + hallGo) + hallHold) * vh }));
  root.classList.toggle("walk", !!reading && walk); root.classList.toggle("page", !!reading && !walk); $$(".case .row").forEach((r) => (phone ? r.setAttribute("tabindex", "0") : r.removeAttribute("tabindex"))); track.hidden = !!reading && !walk;
  track.style.height = still_ ? "0" : (reading ? stops[HN - 1].b : marks[9].b) + vh + "px"; if (E && phone && !still_) frames();
}
// Small screens: find the space each room's copy leaves free, and stand the camera so that room's object fits it exactly.
const OBJ = [[2.55, 3.35, 2.32, 2.18], 0, [2.53, 3.47, 2.84, 2.12], ...[1, -1, 1, -1].map((s) => [2.2 * s, 3.35, 3.2, 2.07]), [2.5, 2.68, 1.3, 2.72], [0, 2.92, 1.86, 2.62], [2.55, 3.35, 2.32, 2.18]], TAN = .2493, probe = document.createElement("i"); probe.style.cssText = "position:fixed;top:0;visibility:hidden;height:100svh"; document.body.append(probe);
let F = [];
function frames() {
  const H = canvas.clientHeight, S = Math.min(H, probe.offsetHeight || H), side = vw / S > 1.15;
  F = bays.map((b, k) => {
    const o = OBJ[k]; let x = 0, ppu = Math.min(vw / 6.4, H / (2 * TAN * 11)), sy = 0;
    if (o) {
      const c = $(k === 8 ? ".h2" : ".copy", b.el), pad = k > 2 && k < 7 ? 14 : 8; let L = pad, R = vw - pad, T = 62, B = c.offsetTop - (k === 2 ? 34 : 14);
      if (k === 8) { T = c.offsetTop + c.offsetHeight + 6; B = S - 44; } else if (side) { if (k === 4 || k === 6) { L = 20; R = c.offsetLeft - 14; } else { L = c.offsetLeft + c.offsetWidth + 14; R = vw - 20; } T = k === 7 ? 16 : 54; B = S - (k === 2 ? 46 : k === 7 ? 12 : 26); }
      ppu = k === 8 && side ? vw / 4.4 : Math.min((R - L) / (2 * o[2]), Math.max(110, B - T) / (2 * o[3]), H / (2 * TAN * 8)); if (side && k !== 8) ppu = Math.max(ppu, vw / 12.4); const Y = k === 8 && side ? (T + B) / 2 + .05 * ppu : (T + B) / 2;
      x = o[0] - ((L + R) / 2 - vw / 2) / ppu; const m = Math.max(0, 5.85 - vw / 2 / ppu); if (k !== 8) x = clamp(x, -m, m); sy = (H / 2 - Y - (o[1] - 3.25) * ppu) / (H / 2);
    }
    E.x.frame(k, x, H / (2 * TAN * ppu), sy); b.in.style.setProperty("--ppu", ppu.toFixed(2) + "px"); b.in.style.setProperty("--dx", (-x * ppu).toFixed(1) + "px"); b.in.style.setProperty("--sy", (sy * H / 2).toFixed(1) + "px"); return { x, ppu };
  });
}
function scrollToU(y) { for (let k = 0; k < 10; k++) { const m = marks[k]; if (y <= m.b) return k && y < m.a ? k - 1 + ease(0, 1, (y - marks[k - 1].b) / (GO * vh)) : k; } return 9; }
const stopAt = (y) => { for (let k = 0; k < HN; k++) { const m = stops[k]; if (y <= m.b) return k && y < m.a ? k - 1 + ease(0, 1, (y - stops[k - 1].b) / (hallGo * vh)) : k; } return HN - 1; }, stopY = (k) => (k === HN - 1 ? stops[k].b : (stops[k].a + stops[k].b) / 2);
const hold = (k) => clamp((scrollY - marks[k].a) / Math.max(1, marks[k].b - marks[k].a));
const restY = (k) => marks[k].a + (marks[k].b - marks[k].a) * (k === 1 ? .8 : k === 8 && phone ? 0 : .5);

// ---- picture quality follows the machine -----------------------------------------------
const TIERS = [{ s: 2, rf: 1, ms: 4 }, { s: 1.5, rf: 1, ms: 4 }, { s: 1.25, rf: 0, ms: 4 }, { s: 1, rf: 0, ms: 2 }, { s: 1, rf: 0, ms: 0 }, { s: .75, rf: 0, ms: 0 }]; // effects go first; sharpness goes last, and only on very slow machines
let tier = Q.has("q") ? clamp(+Q.get("q"), 0, 5) : Math.min(5, Math.max(0, +(pref.get("fl-tier3") ?? 0))), slow = 0, warm = 0;
function size() {
  if (!E) return; const T = TIERS[tier], w = canvas.clientWidth, h = canvas.clientHeight; let s = T.s < 1 ? T.s : Math.min(devicePixelRatio || 1, T.s); s = Math.min(s, Math.sqrt(5e6 / (w * h)));
  canvas.width = Math.round(w * s); canvas.height = Math.round(h * s); E.x.resize(canvas.width, canvas.height, w, h, phone ? 1 : 0, T.ms, phone ? 0 : T.rf); warm = slow = 0;
}
function watch(ms) { if (Q.has("q") || document.hidden || ms > 1500 || ++warm < 20) return; slow = Math.max(0, slow + (ms > 60 ? 5 : ms > 34 ? 2.5 : ms > 21 ? 1 : -.6)); if (slow > 40 && tier < (ms > 45 ? 5 : 4)) { tier = Math.min(ms > 45 ? 5 : 4, tier + (ms > 60 ? 2 : 1)); while (tier < 3 && TIERS[tier].s > (devicePixelRatio || 1) && TIERS[tier].rf) tier++; pref.set("fl-tier3", tier); size(); } }

// ---- the loop ------------------------------------------------------------------------------
// Some screens are short clips. Each plays only while a wall that shows it is in view.
const clipSrc = (v, name) => { for (const e of ["mp4", "webm"]) { const s = document.createElement("source"); s.src = name + "." + e; s.type = "video/" + e; v.append(s); } };
const near = (h, a, d) => walk && Math.abs(h - a) < d;
// how many walls away that picture is (0 while a door or a zoom is showing it)
const first = (slug, src, L = LAYERS[slug]) => ({ src: "assets/video/" + src, layer: () => L, far: (h) => (seq && ((doorK < 1 && doorL === L) || (zoomK > 0 && zoomB === 2 + L)) ? 0 : !reading ? Math.abs(u - 2 - L) : Math.min(walk && reading === slug ? Math.abs(h - 4) : 9, walk && nextOf[reading] === slug ? Math.abs(h - 13) : 9)) });
const CLIPS = [
  // each project's first screen: it hangs on the home wall, on its own case wall, and on the wall of the case before it
  first("hey-uli", "hey-uli-landing"), first("invoisure", "invoisure-dashboard"), first("capchainx", "capchainx-dashboard"), first("free-musictribe", "freemt-home"),
  { src: "assets/video/hey-uli-registration", layer: () => hung["heyuli-g3"] || 0, stops: [6] },
  { src: "assets/video/hey-uli-troubleshooting", layer: () => hung["heyuli-g2"] || 0, stops: [5, 10] },
  { src: "assets/video/hey-uli-resolution", layer: () => hung["heyuli-g4"] || 0, stops: [7] },
  { src: "assets/video/invoisure-customers", of: "invoisure", layer: () => hung["invoisure-customer-management"] || 0, stops: [5, 10] },
  { src: "assets/video/invoisure-invoicing", of: "invoisure", layer: () => hung["invoisure-payment-invoicing"] || 0, stops: [6] },
  { src: "assets/video/capchainx-wallet", of: "capchainx", layer: () => hung["capchainx-g2"] || 0, stops: [5, 10] },
  { src: "assets/video/capchainx-setup", of: "capchainx", layer: () => hung["capchainx-g3"] || 0, stops: [6] },
  { src: "assets/video/capchainx-send", of: "capchainx", layer: () => hung["capchainx-g4"] || 0, stops: [7] },
  { src: "assets/video/freemt-product", of: "free-musictribe", layer: () => hung["freemt-g2"] || 0, stops: [5, 10] },
  { src: "assets/video/freemt-profile", of: "free-musictribe", layer: () => hung["freemt-g3"] || 0, stops: [6] },
  { src: "assets/video/freemt-dashboard", of: "free-musictribe", layer: () => hung["freemt-g4"] || 0, stops: [7] },
];
let btn_ = () => {}, hung = {};
const load = (c) => { const v = (c.v = document.createElement("video")); v.muted = v.loop = v.playsInline = true; v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true"); v.tabIndex = -1; v.preload = "auto"; v.className = "clip"; clipSrc(v, c.src); document.body.append(v); c.fresh = false; return v; };
function playClips() {
  const h = u - HB, ok = running && !$("#zoom").open && !document.hidden;
  CLIPS.forEach((c, k) => {
    // clips with stops are little stories: they play at those stops, and start over each time you arrive
    const at = (d) => reading === (c.of || "hey-uli") && !!c.layer() && c.stops.some((s) => near(h, s, d));
    let v = c.v; const d = c.far ? c.far(h) : 9;
    if (c.far && d > 1.2 && c.on) { c.on = false; c.at = 0; v.pause(); v.currentTime = 0; } // out of sight: back to the opening frame
    if (c.far && ok && d < 1.7 && !v) v = load(c);
    if (!ok || !(c.stops ? at(.45) : d < .6)) { if (v && !v.paused) v.pause(); if (c.stops && !at(1.2)) c.fresh = true; return; }
    if (!v) v = load(c);
    if (c.fresh) { c.fresh = false; v.currentTime = 0; }
    if (v.paused && !c.wait) { c.wait = true; v.play().catch(() => {}).then(() => setTimeout(() => (c.wait = false), 800)); }
    if (v.currentTime !== c.at && v.currentTime > 0 && !v.seeking && E.setClip(v, k)) { c.at = v.currentTime; c.on = true; }
  });
  CLIPS.forEach((c, k) => E.x.clip(k, c.on && (!c.stops || reading === (c.of || "hey-uli")) ? c.layer() : 0));
}
let advance = (dt) => {
  clock += dt; if (seq) { const q = seq[0]; q.t = (q.t || 0) + dt; q.at(clamp(q.t / q.s)); if (q.t >= q.s) { seq.shift(); if (!seq.length) { seq = null; settle(); } } }
  const target = reading ? HB + (walk && !(seq && seq[0].hold) ? stopAt(scrollY) : walk ? u - HB : 0) : seq && seq[0].hold ? u : scrollToU(scrollY); u += (target - u) * (1 - Math.exp(-dt * (reading ? 7 : 5.5))); if (Math.abs(target - u) < .0004) u = target;
  cover = Math.max(0, cover - dt / .9);
  E.x.setPan(phone ? hold(8) : .5); E.x.zoomTo(zoomK, zoomB); E.x.doors(doorK, doorL); E.x.input(u, ptr.x, ptr.y, ptr.on && !seq ? 1 : 0); E.x.step(dt); dom();
};
let zoomB = 3, doorL = 1;
function dom() {
  const v = new Float32Array(E.mem.buffer, E.x.viewPtr(), 8), camX = v[0], camY = v[1], ppu = v[2], D = v[3], rest = v[4], intro = v[6];
  root.style.setProperty("--ppu", rest.toFixed(2) + "px");
  const sx = (x, z) => vw / 2 + (x - camX) * ppu * D / (D - z);
  if (reading) { if (walk) hallDom(camX, camY, ppu, rest, sx); else if (stations[0]) stations[0].el.style.opacity = ease(.3, .9, doorK); }
  for (const b of bays) {
    const x = b.k * BAYW, vis = !reading && Math.abs(u - b.k) < .999; b.el.style.visibility = vis ? "visible" : "hidden"; if (!vis) continue;
    const f = phone && F[b.k], ox = f ? f.x : 0, s = ppu / (f ? f.ppu : rest);
    b.in.style.transform = `translate(${((x + ox - camX) * ppu).toFixed(2)}px,${((camY - 3.25) * ppu).toFixed(2)}px) scale(${s.toFixed(5)})`;
    if (b.k === 8) b.h.style.transform = phone ? `translateX(${((camX - x) * ppu).toFixed(1)}px)` : "";
    // the side walls really do pass in front of the words
    const L = Math.max(sx(x - HALF, 0), sx(x - HALF, PART)), R = Math.min(sx(x + HALF, 0), sx(x + HALF, PART)); b.el.style.clipPath = phone ? "" : `inset(0 ${Math.max(0, vw - R).toFixed(1)}px 0 ${Math.max(0, L).toFixed(1)}px)`;
    b.el.style.opacity = (1 - ease(0, .42, zoomK)) * (phone ? 1 - ease(.25, .6, Math.abs(u - b.k)) : 1);
  }
  const lit = Math.round(clamp((scrollY - (marks[1].a - vh * .3)) / (marks[1].b - marks[1].a)) * 1.12 * words.length); words.forEach((w, i) => w.classList.toggle("lit", i < lit));
  const at = reading ? 0 : Math.round(u); rail.forEach((a, i) => (i === at ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
  const dk = !!(reading ? tone(reading, walk ? Math.round(u - HB) : scrollY < vh * .9 ? 0 : 1) : ROOMS[at])[1]; if (dk !== dark) { dark = dk; root.toggleAttribute("data-dark", dk); }
  const show = !reading && !seq && intro > 3 && (u < .06 || u > 8.97); bubble.classList.toggle("on", show);
  if (show) { const p = new Float32Array(E.mem.buffer, E.x.headAnchor(), 2), w = bubbleText.offsetWidth, h = bubbleText.offsetHeight; bubble.style.transform = `translate(${phone ? clamp(p[0] - 40, 12, vw - w - 12) : p[0]}px,${Math.max(p[1], 70 + h)}px)`; bubbleText.textContent = u > 5 ? "Hi again. Let's talk?" : GREET[greet % 3]; }
hot = ptr.on && !ptr.ui && !seq && (!reading || walk) ? E.x.hot(ptr.x, ptr.y) : 0; root.classList.toggle("hot", !!hot);
  if (hot === 100 && !over && u < 1) greet++; over = hot === 100;
  $(".totop").classList.toggle("on", scrollY > vh * 1.5);
}
// the hall's copy hangs on the wall exactly as the home copy does, and passes behind the same partitions
function hallDom(camX, camY, ppu, rest, sx) {
  const s = ppu / rest, at = u - HB, fade = ease(.32, .85, doorK) * (1 - ease(0, .42, zoomK));
  for (const q of stations) {
    const near = at > q.h - 1.05 && at < q.h + q.n + .05, x = HX + q.h * BAYW; q.el.style.opacity = near ? fade : 0; if (!near) { if (q.near !== false) q.in.style.transform = "translate(400vw,0)"; q.near = false; continue; } q.near = true;
    q.in.style.transform = `translate(${((x - camX) * ppu).toFixed(2)}px,${((camY - 3.25) * ppu).toFixed(2)}px) scale(${s.toFixed(5)})`;
    if (q.h === 4) q.figs.forEach((f, i) => (f.style.opacity = 1 - ease(.25, .75, Math.abs(at - 4 - i))));
    const l = x - HALF, r = x + (q.n - 1) * BAYW + HALF, L = Math.max(sx(l, 0), sx(l, PART)), R = Math.min(sx(r, 0), sx(r, PART)); q.el.style.clipPath = `inset(0 ${Math.max(0, vw - R).toFixed(1)}px 0 ${Math.max(0, L).toFixed(1)}px)`;
  }
  const c = stations.findLast((q) => at > q.h - .5); if (c !== chapAt) { chapAt = c; chap.querySelectorAll("a").forEach((a, i) => (stations[i] === c ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"))); }
}
let chapAt = null;
let active = 0, skip = false; for (const k of ["scroll", "touchstart", "touchmove", "pointermove"]) addEventListener(k, () => (active = performance.now()), { passive: true }); // on phones an idle room draws half as often, to spare the battery
function tick(now) {
  if (!running) return; requestAnimationFrame(tick); if (phone && !seq && now - active > 1500 && (skip = !skip)) return; const raw = now - last; last = now; if (reading && !walk && !seq && scrollY > vh * 1.1) return;
  let dt = clamp(raw / 1000, .001, .05); if (dt > .025) { advance(dt / 2); dt /= 2; } advance(dt); playClips(); E.x.draw(cover); watch(raw);
}

// ---- getting around ---------------------------------------------------------------------------
const isUI = (t) => !!t.closest?.("a,button,.tools img,dialog,p,h1,h2,h3,blockquote,li,dt,dd");
addEventListener("pointermove", (e) => { ptr.x = e.clientX / vw * 2 - 1; ptr.y = 1 - e.clientY / canvas.clientHeight * 2; ptr.on = true; ptr.ui = isUI(e.target); }, { passive: true });
document.addEventListener("pointerleave", () => (ptr.on = false)); addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") setTimeout(() => (ptr.on = false), 900); }, { passive: true });
let goal = null; for (const k of ["wheel", "pointerdown", "touchstart"]) addEventListener(k, () => (goal = null), { passive: true });
const go = (y, how) => ((goal = running && !how ? { y, t: performance.now() } : null), scrollTo({ top: y, behavior: how || (running ? "smooth" : "auto") }));
addEventListener("click", (e) => {
  if (!running || isUI(e.target)) return; const x = e.clientX / vw * 2 - 1, y = 1 - e.clientY / canvas.clientHeight * 2;
  if (seq) return; if (reading) { if (!walk) return; const h = E.x.hot(x, y); if (h === 100) E.x.nod(); else if (h === 300) location.hash = "#/work/" + nextOf[reading]; else if (h >= 200) { const b = $$(".zoom", $("#r-" + reading))[h === 204 ? 1 : h - 200]; if (b) zoom(b.dataset.zoom, b.dataset.cap); } return; }
  const h = E.x.hot(x, y); if (h === 100) { E.x.nod(); greet++; } else if (h) { if (Math.round(u) === 2) go(restY(2 + h)); else location.hash = "#/work/" + Object.keys(LAYERS)[h - 1]; }
});
document.addEventListener("click", (e) => {
  const a = e.target.closest?.('a[href^="#"]'); if (!a) return; const h = a.getAttribute("href"); menu(false); if (h.startsWith("#/")) return; e.preventDefault();
  if (a.classList.contains("totop") && reading) return go(0);
  if (reading || seq) { history.pushState(null, "", location.pathname + location.search); if (h === "#work") return travel(null); swap(null, true); seq = null; zoomK = 0; doorK = 1; want = null; cover = 1; root.classList.remove("moving"); const b = bays.find((b) => "#" + b.el.id === h); if (b && running) { scrollTo(0, restY(b.k)); u = b.k; } }
  const t = $(h), b = bays.find((b) => b.el === t); if (!b) return; running ? go(restY(b.k)) : t.scrollIntoView(); if (!a.closest(".rail")) { t.style.visibility = "visible"; t.tabIndex = -1; t.focus({ preventScroll: true }); }
});
// tabbing to a link in another room walks you there
readers.addEventListener("focusin", (e) => { if (!walk || !reading || !e.target.matches(":focus-visible")) return; const el = e.target.closest(".st"), f = e.target.closest("figure"); if (!el) return; const h = +el.dataset.h + (f ? [...f.parentNode.children].indexOf(f) : 0); if (Math.abs(u - HB - h) > .3) go(stopY(h)); });
// one flick, one stop: when the wheel rests between two stops, finish the step in the direction you were going
let prevY = 0, dir = 1, idle; addEventListener("scroll", () => { if (scrollY !== prevY) dir = scrollY > prevY ? 1 : -1; prevY = scrollY; clearTimeout(idle); if (running && settles()) idle = setTimeout(rest, 170); if (reading && !walk) root.classList.toggle("down", dir > 0 && scrollY > 120 && scrollY < document.documentElement.scrollHeight - innerHeight - 160); }, { passive: true });
const settles = () => (reading ? walk : phone);
function rest() {
  if (!settles() || seq || down || root.classList.contains("menu") || $("#zoom").open) return; if (goal && Math.abs(scrollY - goal.y) > 2 && performance.now() - goal.t < 3000) { idle = setTimeout(rest, 250); return; } goal = null;
  const list = reading ? stops : marks, k = list.findIndex((m) => scrollY <= m.b + 2); if (k < 0) return;
  if (scrollY >= list[k].a - 2) { // standing at a stop: only the testimonials have places of their own to settle on
    if (!reading && k === 8) { const q = hold(8) * 2, n = clamp(dir > 0 ? Math.ceil(q - .18) : Math.floor(q + .18), 0, 2); if (Math.abs(quoteY(n) - scrollY) > 2) go(quoteY(n)); } return;
  }
  const f = (scrollY - list[k - 1].b) / ((reading ? hallGo : GO) * vh), on = dir > 0 ? f > .1 : f >= .9; // go on to stop k, or fall back to the end of the one before it
  if (reading) return go(stopY(on ? k : k - 1)); const m = list[on ? k : k - 1], t = k - (on ? 0 : 1), edge = t === 1 ? .02 : t === 8 ? 0 : .4, len = m.b - m.a; go(on ? m.a + len * edge : m.b - len * edge);
}
const quoteY = (n) => marks[8].a + (marks[8].b - marks[8].a) * n / 2;
let down = false; addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") down = true; }); const letGo = () => { down = false; if (running && settles()) { clearTimeout(idle); idle = setTimeout(rest, 200); } }; addEventListener("pointerup", (e) => e.pointerType === "mouse" && letGo());
// the wall runs sideways, so a sideways swipe moves along it too
let sw = null; addEventListener("touchstart", (e) => { down = true; const t = e.touches[0]; sw = e.touches.length === 1 && !e.target.closest(".row,.tools,dialog,.nav") ? { x: t.clientX, y: t.clientY } : null; }, { passive: true });
addEventListener("touchend", (e) => { if (e.touches.length) return; const t = e.changedTouches[0], dx = sw && t.clientX - sw.x, dy = sw && t.clientY - sw.y; letGo(); if (!sw || !running || seq || !settles() || root.classList.contains("menu") || Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.4) return; const s = dx < 0 ? 1 : -1; clearTimeout(idle);
  if (reading) return go(stopY(clamp(Math.round(stopAt(scrollY)) + s, 0, HN - 1))); const k = Math.round(scrollToU(scrollY)); if (k === 8) { const q = Math.round(hold(8) * 2) + s; if (q >= 0 && q <= 2) return go(quoteY(q)); } go(k + s === 8 && s < 0 ? marks[8].b : restY(clamp(k + s, 0, 9))); }, { passive: true });
addEventListener("touchcancel", letGo, { passive: true });
addEventListener("wheel", (e) => { if (running && Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.2 && (!reading || walk) && !e.target.closest("dialog")) scrollBy(0, e.deltaX); }, { passive: true });
main.addEventListener("focusin", (e) => { if (!running || reading || !e.target.matches(":focus-visible")) return; const b = e.target.closest(".bay"); if (b && Math.abs(u - b.dataset.k) > .3) go(restY(+b.dataset.k)); });
const burger = $(".burger"); function menu(on) { root.classList.toggle("menu", on); burger.setAttribute("aria-expanded", on); burger.setAttribute("aria-label", on ? "Close menu" : "Open menu"); } burger.addEventListener("click", () => menu(!root.classList.contains("menu")));
addEventListener("keydown", (e) => { if (e.key === "Escape") { if (root.classList.contains("menu")) { menu(false); burger.focus(); } else if (reading && !$("#zoom").open) $(".r-close").click(); } else if (running && reading && walk && !$("#zoom").open && !seq && (e.key === "ArrowRight" || e.key === "ArrowLeft")) go(stopY(clamp(Math.round(stopAt(scrollY)) + (e.key === "ArrowRight" ? 1 : -1), 0, HN - 1))); else if (running && !reading && (e.key === "ArrowRight" || e.key === "ArrowLeft")) go(restY(clamp(Math.round(u) + (e.key === "ArrowRight" ? 1 : -1), 0, 9))); });
$$("[data-copy]").forEach((b) => b.addEventListener("click", async () => { const s = $("span", b); try { await navigator.clipboard.writeText(b.dataset.copy); s.textContent = "Copied"; $("#status").textContent = "Email copied"; setTimeout(() => ((s.textContent = "Copy"), ($("#status").textContent = "")), 1800); } catch { location.href = "mailto:" + b.dataset.copy; } }));
const dlg = $("#zoom"), clips = Object.fromEntries($$(".zoom video").map((v) => [v.getAttribute("poster"), v.dataset.clip])); function zoom(src, cap) { const im = $("img", dlg), name = clips[src]; let v = $("video", dlg); v?.remove(); v = null; im.hidden = !!name; if (name) { v = document.createElement("video"); v.muted = v.loop = v.playsInline = true; v.poster = src; v.controls = !running; v.autoplay = running; v.setAttribute("aria-label", cap); clipSrc(v, name); im.after(v); if (running) v.play().catch(() => (v.controls = true)); } im.src = src; im.alt = cap; $("p", dlg).textContent = cap; dlg.showModal(); btn_(); const pan = $(".pan", dlg), mid = () => (pan.scrollLeft = /troubleshooting|registration|capchainx-send|freemt-product|freemt-profile|freemt-dashboard/.test(name || "") ? 0 : (pan.scrollWidth - pan.clientWidth) / 2); /* chats are read from the left */ mid(); $("img", dlg).onload = mid; } dlg.addEventListener("close", () => $("video", dlg)?.remove()); dlg.addEventListener("click", (e) => { if (!/IMG|VIDEO/.test(e.target.tagName)) dlg.close(); });
$$("[data-zoom]").forEach((b) => b.addEventListener("click", () => zoom(b.dataset.zoom, b.dataset.cap)));

// ---- going into a case study, and back out --------------------------------------------------------
// The screen on the wall is the door: walk up to it, it fills the view, parts down the middle, and the project's own hall is behind it.
const chap = $(".chap"), nextOf = Object.fromEntries($$(".case").map((r) => [r.dataset.slug, $("[data-next]", r).getAttribute("href").split("/").pop()]));
const lin = (c, o, t) => { for (let k = 0; k < 3; k++) t[o + k] = (parseInt(c[0].slice(1 + k * 2, 3 + k * 2), 16) / 255) ** 2.2; t[o + 3] = c[1] || 0; };
let loads = Promise.resolve();
function hang(slug) { // the project's colours, and its pictures, on the hall's walls
  const t = new Float32Array(E.mem.buffer, E.x.tint(), 100), nx = nextOf[slug]; for (let h = 0; h < HN; h++) lin(tone(slug, h), (HB + h) * 4, t); lin(HALLS[nx][0], 96, t);
  const el = $("#r-" + slug), list = $$("[data-shot]", el).slice(0, 4), L = [1, 1, 1, 1]; let free = 5; const todo = [];
  list.forEach((f, i) => { const src = f.dataset.shot, k = Object.entries(HERO).find(([, n]) => src.endsWith("/" + n + ".webp")); L[i] = k ? +k[0] : free++; if (!k) { todo.push([i, L[i], src, +f.dataset.fy > 40 ? .02 : .5]); L[i] = 0; } });
  const put = () => E.x.hall(L[0], L[1], L[2], L[3], L[1], LAYERS[nx]);
  put(); hung = {};
  if (walk) for (const [i, l, src, y] of todo) loads = loads.then(async () => { if (reading !== slug) return; await E.setScreen(l, src, { y }); if (reading === slug) { L[i] = l; hung[src.split("/").pop().replace(".webp", "")] = l; put(); } }).catch(() => {});
}
// change the page from one place to another; the picture filling the view hides the change
function swap(slug, quiet) {
  const from = reading; reading = slug; dark = null; chapAt = null; root.classList.toggle("walk", !!slug && walk); root.classList.toggle("page", !!slug && !walk); main.inert = !!slug; readers.hidden = chap.hidden = $(".r-close").hidden = !slug; $$(".case").forEach((r) => (r.hidden = r.dataset.slug !== slug)); root.classList.toggle("reading", !!slug); main.hidden = !!slug && root.classList.contains("still"); measure();
  if (slug) {
    const el = $("#r-" + slug), h1 = $("h1", el); stations = $$(".st", el).map((e) => ({ el: e, in: $(".in", e), h: +e.dataset.h, n: +e.dataset.span, figs: $$("figure", e) })); u = HB;
    for (const q of stations) { const c = tone(slug, q.h); q.el.classList.toggle("dk", !!c[1]); q.el.style.setProperty("--sb", c[0]); q.el.style.opacity = q.el.style.clipPath = q.in.style.transform = ""; q.figs.forEach((f) => (f.style.opacity = "")); }
    chap.replaceChildren(...stations.map((q) => { const a = document.createElement("a"); a.href = "#" + q.el.id; a.textContent = q.el.dataset.name; a.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); go(stopY(q.h)); q.el.tabIndex = -1; q.el.focus({ preventScroll: true }); }); return a; }));
    if (E) hang(slug); scrollTo(0, 0); prevY = 0; h1.focus({ preventScroll: true }); document.title = h1.textContent + ", a case study by DJ Delos Santos"; if (root.classList.contains("still")) root.toggleAttribute("data-dark", !!tone(slug, 0)[1]);
  } else {
    root.removeAttribute("data-dark"); document.title = TITLE; if (quiet || !from) return; const k = 2 + LAYERS[from], b = bays[k];
    if (running || Q.has("test")) { scrollTo(0, restY(k)); u = k; b.el.style.visibility = "visible"; } else b.el.scrollIntoView(); $(".cta", b.el)?.focus({ preventScroll: true });
  }
}
const io = (t) => t * t * (3 - 2 * t), zoomIn = (b, s = 1.05) => ({ s, hold: 1, at: (t) => { zoomB = b; zoomK = t; } }), open = () => ({ s: 1.35, at: (t) => { doorK = t; if (t > .55) root.classList.remove("moving"); } }), shut = (l) => ({ s: .8, hold: 1, at: (t) => { doorL = l; doorK = 1 - t; } });
const change = (slug, layer) => ({ s: .001, hold: 1, at: () => { if (change.done) return; change.done = true; swap(slug); if (slug) { zoomK = 0; doorL = layer; doorK = 0; } else { doorK = 1; } } });
function travel(to) {
  want = to; if (seq || to === reading) return; if (!E || !root.classList.contains("gl")) return swap(to); root.classList.add("moving"); menu(false); change.done = false; const from = reading, L = LAYERS[to];
  if (!from) seq = [...(Math.abs(u - 2 - L) < 1.2 && cover < .5 ? [zoomIn(2 + L)] : []), change(to, L), open()];
  else if (to) seq = [walk && nextOf[from] === to && u > HB + 12.6 ? zoomIn(HB + 13) : walk || scrollY < vh * .4 ? shut(L) : { s: .001, at() {} }, change(to, L), open()];
  else { const k = 2 + LAYERS[from]; seq = [...(walk || scrollY < vh * .4 ? [shut(LAYERS[from])] : []), change(null), { s: 1.05, hold: 1, at: (t) => { zoomB = k; zoomK = 1 - t; if (t > .5) root.classList.remove("moving"); } }]; }
}
function settle() { zoomK = 0; doorK = 1; root.classList.remove("moving"); if (want !== reading) travel(want); }
function route() { const m = location.hash.match(/^#\/work\/([\w-]+)/), slug = m && LAYERS[m[1]] ? m[1] : null; if (slug || reading || seq) travel(slug); }
addEventListener("hashchange", route); addEventListener("popstate", route);

const seen = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting: on }) => { v.on = on; pagePlay(v); }), { threshold: .4 });
function pagePlay(v) { if (v.on && running && reading && !walk && !$("#zoom").open) { if (!v.childElementCount) clipSrc(v, v.dataset.clip); v.play().catch(() => {}); } else v.pause(); }
$$(".zoom video").forEach((v) => { v.muted = true; seen.observe(v); }); dlg.addEventListener("close", () => $$(".zoom video").forEach(pagePlay)); btn_ = () => $$(".zoom video").forEach(pagePlay);

// ---- the four tools can still be thrown ----------------------------------------------------------------
{
  const S = $$(".tools img").map((el) => ({ el, x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, free: false })); let held = null; const put = (s) => (s.el.style.transform = `translate(${s.x}px,${s.y}px) rotate(${s.r}deg)`);
  for (const s of S) {
    s.el.addEventListener("pointerdown", (e) => { if (!running) return; held = { s, dx: e.clientX - s.x, dy: e.clientY - s.y, lx: e.clientX, ly: e.clientY, t: performance.now() }; held.x0 = e.clientX; held.y0 = e.clientY; s.free = true; s.vx = s.vy = 0; s.el.setPointerCapture(e.pointerId); s.el.classList.add("held"); });
    s.el.addEventListener("pointermove", (e) => { if (held?.s !== s) return; const n = performance.now(), dt = Math.max(8, n - held.t) / 1000; s.vx = s.vx * .5 + (e.clientX - held.lx) / dt * .5; s.vy = s.vy * .5 + (e.clientY - held.ly) / dt * .5; held.lx = e.clientX; held.ly = e.clientY; held.t = n; s.x = e.clientX - held.dx; s.y = e.clientY - held.dy; put(s); if (Math.hypot(e.clientX - held.x0, e.clientY - held.y0) > 6) $(".tools").classList.add("thrown"); });
    const up = () => { if (held?.s === s) { held = null; s.el.classList.remove("held"); s.vr = s.vx * .3; } }; s.el.addEventListener("pointerup", up); s.el.addEventListener("pointercancel", up);
  }
  const base = advance; advance = (dt) => { base(dt); if (reading || Math.abs(u - 1) > .6) { for (const s of S) if (s.free) { s.free = false; s.x = s.y = s.r = s.vx = s.vy = s.vr = 0; put(s); } return; }
    for (const s of S) { if (!s.free || held?.s === s) continue; const f = Math.exp(-dt * .9); s.vx *= f; s.vy *= f; s.vr *= f; s.x += s.vx * dt; s.y += s.vy * dt; s.r += s.vr * dt; const bx = s.el.parentElement.getBoundingClientRect(), l = bx.left + s.el.offsetLeft, t = bx.top + s.el.offsetTop, w = s.el.offsetWidth; if (l + s.x < 0 || l + s.x > vw - w) { s.x = clamp(s.x, -l, vw - w - l); s.vx *= -.7; s.vr *= -1; } if (t + s.y < 66 || t + s.y > vh - w) { s.y = clamp(s.y, 66 - t, vh - w - t); s.vy *= -.7; }
      for (const o of S) { if (o === s) continue; const dx = o.x + o.el.offsetLeft - s.x - s.el.offsetLeft, dy = o.y + o.el.offsetTop - s.y - s.el.offsetTop, d = Math.hypot(dx, dy) || 1; if (d < w * .74) { const nx = dx / d, ny = dy / d, p = w * .74 - d; o.free = true; o.x += nx * p; o.y += ny * p; const rv = (s.vx - o.vx) * nx + (s.vy - o.vy) * ny; if (rv > 0) { o.vx += nx * rv * .9; o.vy += ny * rv * .9; s.vx -= nx * rv * .9; s.vy -= ny * rv * .9; o.vr += rv * .2; } put(o); } } put(s); } };
}

// ---- start, stop ---------------------------------------------------------------------------------------------
const btn = $(".motion"); function label() { btn_(); btn.textContent = running ? "Motion on" : "Motion off"; btn.setAttribute("aria-pressed", running); }
function still() { running = false; CLIPS.forEach((c) => c.v?.pause()); seq = null; zoomK = 0; doorK = 1; root.classList.remove("boot", "gl", "moving"); root.classList.add("still"); root.removeAttribute("data-dark"); if (reading) main.hidden = true; if (want !== reading) swap(want); if (reading) root.toggleAttribute("data-dark", !!tone(reading, 0)[1]); [...bays, ...stations].forEach((b) => { b.el.style.visibility = b.el.style.opacity = b.el.style.clipPath = b.in.style.transform = ""; }); measure(); label(); }
async function start() {
  await document.fonts.ready;
  if (!E) {
    E = await createEngine(canvas, "", { low: phone, layers: 9, keep: Q.has("test") });
    const info = E.gl.getExtension("WEBGL_debug_renderer_info"), name = info ? E.gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : ""; if (/swiftshader|llvmpipe|basic render/i.test(name) && !Q.has("test") && !Q.has("force")) throw new Error("No graphics card available to the browser");
    const t = new Float32Array(E.mem.buffer, E.x.tint(), 100); ROOMS.forEach((c, i) => lin(c, i * 4, t));
    await Promise.all(Object.entries(HERO).map(([l, n]) => E.setScreen(+l, `assets/shots/${n}.webp`))); if (location.hash) E.x.skip();
  } else { E.x.skip(); cover = 1; }
  root.classList.remove("still"); root.classList.add("gl"); dark = null; main.hidden = false; size(); measure(); if (reading) { hang(reading); u = HB + (walk ? stopAt(scrollY) : 0); } else u = scrollToU(scrollY); root.classList.remove("boot"); running = !Q.has("test"); active = performance.now(); was_ = document.documentElement.clientWidth + "x" + canvas.clientHeight; label(); last = performance.now(); if (running) requestAnimationFrame(tick);
}
let lostAt = 0; canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lostAt = reading ? 0 : Math.round(u); still(); });
canvas.addEventListener("webglcontextrestored", () => { E = null; CLIPS.forEach((c) => { c.on = false; c.at = -1; }); start().then(() => { E.x.skip(); if (!reading) { scrollTo(0, restY(lostAt)); u = lostAt; } }).catch(fail); }); // phones drop the 3D when you switch apps; pick it up again where you were
btn.addEventListener("click", () => { if (running) { pref.set("fl-motion", "off"); still(); } else { pref.set("fl-motion", "on"); start().catch(fail); } });
function fail(e) { console.warn("3D is off:", e.message); still(); btn.hidden = !E; }
let rt, was_ = ""; addEventListener("resize", () => { const now = document.documentElement.clientWidth + "x" + canvas.clientHeight; if (now === was_ && root.classList.contains("gl")) return; /* a browser bar sliding away is not a new layout */ was_ = now; clearTimeout(rt); rt = setTimeout(() => { const k = Math.round(u); if (E && root.classList.contains("gl")) size(); const h = Math.round(u - HB), was = walk; measure(); if (reading && walk && running) { if (!was && E) hang(reading); scrollTo(0, stopY(was ? h : 0)); } else if (reading && was) { stations.forEach((q) => { q.el.style.opacity = q.el.style.clipPath = q.in.style.transform = ""; q.figs.forEach((f) => (f.style.opacity = "")); }); } if (E && !reading && running) scrollTo(0, restY(k)); }, 140); });
document.addEventListener("visibilitychange", () => { last = performance.now(); warm = 0; });
history.scrollRestoration = "manual"; if (!root.classList.contains("still")) measure();
(root.classList.contains("still") ? Promise.resolve(still()) : start().catch(fail)).then(() => { route(); const k = bays.find((b) => "#" + b.el.id === location.hash); if (k) running ? scrollTo(0, restY(k.k)) : k.el.scrollIntoView(); });
if (Q.has("test")) window.T = { clipLayer: (k) => E.x.clip(k, CLIPS[k].layer()),  get E() { return E; }, advance: (dt, n) => { for (let i = 0; i < n; i++) advance(dt); }, draw: () => E.x.draw(cover), rest: (k) => scrollTo(0, restY(k)), marks: () => marks, get u() { return u; }, stop: (k) => scrollTo(0, stopY(k)), get walk() { return walk; }, get seq() { return !!seq; } };
