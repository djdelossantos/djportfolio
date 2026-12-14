import * as THREE from "three";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { clamp, rng, smooth } from "./util";

/**
 * The hero's argument, made physical.
 *
 * A few thousand short strokes start as a scribbled knot: the product before
 * anyone agrees what it is. The visitor can comb through it with the cursor
 * (strokes align with the gesture and turn brand blue), and scrolling resolves
 * every stroke into its place on a clean product-screen wireframe. Same
 * strokes, mess to interface: "I make complex products simple enough to ship."
 */

export interface PointerSample {
  /** Pointer projected onto the tangle's plane, in world space. */
  world: THREE.Vector3;
  /** Smoothed pointer velocity on that plane, world units per second. */
  vel: THREE.Vector2;
  /** True while the pointer is actually moving. */
  moving: boolean;
}

type Tone = "cream" | "dim" | "blue" | "yellow";

const TONES: Record<Tone, [number, number, number]> = {
  cream: [0.96, 0.94, 0.9],
  dim: [0.5, 0.53, 0.62],
  blue: [0.25, 0.62, 0.92],
  yellow: [1.0, 0.95, 0.47],
};
const MESS: [number, number, number] = [0.78, 0.77, 0.76];
const COMBED: [number, number, number] = TONES.blue;

/** The screen the mess resolves into: a dashboard, in screen units. */
function wireframe(): { pts: [number, number][]; tone: Tone }[] {
  const W = 2.7;
  const H = 1.7;
  const rect = (x0: number, y0: number, x1: number, y1: number): [number, number][] => [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
    [x0, y0],
  ];
  const line = (x0: number, y0: number, x1: number, y1: number): [number, number][] => [
    [x0, y0],
    [x1, y1],
  ];
  return [
    { pts: rect(-W, -H, W, H), tone: "cream" },
    { pts: line(-W, 1.2, W, 1.2), tone: "cream" },
    { pts: line(-1.85, -H, -1.85, 1.2), tone: "cream" },
    { pts: rect(-2.5, 1.36, -2.05, 1.56), tone: "blue" },
    { pts: rect(1.75, 1.34, 2.5, 1.58), tone: "yellow" },
    { pts: line(-2.5, 0.88, -2.05, 0.88), tone: "blue" },
    { pts: line(-2.5, 0.6, -2.1, 0.6), tone: "dim" },
    { pts: line(-2.5, 0.32, -2.15, 0.32), tone: "dim" },
    { pts: line(-2.5, 0.04, -2.1, 0.04), tone: "dim" },
    { pts: line(-1.6, 0.98, -0.35, 0.98), tone: "cream" },
    { pts: rect(-1.6, 0.1, -0.32, 0.72), tone: "cream" },
    { pts: rect(-0.14, 0.1, 1.14, 0.72), tone: "cream" },
    { pts: rect(1.32, 0.1, 2.5, 0.72), tone: "cream" },
    { pts: line(-1.45, 0.46, -0.8, 0.46), tone: "blue" },
    { pts: line(0.01, 0.46, 0.55, 0.46), tone: "blue" },
    { pts: line(1.47, 0.46, 2.0, 0.46), tone: "blue" },
    { pts: line(-1.45, 0.28, -1.0, 0.28), tone: "dim" },
    { pts: line(0.01, 0.28, 0.4, 0.28), tone: "dim" },
    { pts: line(1.47, 0.28, 1.9, 0.28), tone: "dim" },
    { pts: rect(-1.6, -1.5, 1.14, -0.1), tone: "cream" },
    {
      pts: [
        [-1.42, -1.28],
        [-1.0, -0.92],
        [-0.62, -1.06],
        [-0.2, -0.58],
        [0.22, -0.76],
        [0.62, -0.38],
        [0.98, -0.46],
      ],
      tone: "blue",
    },
    { pts: line(-1.42, -1.36, 0.98, -1.36), tone: "dim" },
    { pts: rect(1.32, -1.5, 2.5, -0.1), tone: "cream" },
    { pts: line(1.47, -0.4, 2.35, -0.4), tone: "dim" },
    { pts: line(1.47, -0.7, 2.2, -0.7), tone: "dim" },
    { pts: line(1.47, -1.0, 2.35, -1.0), tone: "dim" },
    { pts: line(1.47, -1.3, 2.05, -1.3), tone: "dim" },
  ];
}

export class Tangle {
  readonly object: LineSegments2;
  readonly material: LineMaterial;
  private n: number;
  private center = new THREE.Vector3();
  private scale = 1;

  // Per-stroke state, flat typed arrays for speed.
  private chaos: Float32Array; // xyz, centred on 0
  private chaosDir: Float32Array; // xyz unit
  private chaosLen: Float32Array;
  private phase: Float32Array;
  private ord: Float32Array; // xy on the screen
  private ordDir: Float32Array; // xy unit
  private ordTone: Float32Array; // rgb
  private delay: Float32Array;
  private comb: Float32Array;
  private combDir: Float32Array; // xy unit
  private ordLen: number;

  private posBuf: Float32Array;
  private colBuf: Float32Array;
  private posAttr: THREE.InterleavedBuffer;
  private colAttr: THREE.InterleavedBuffer;
  private combedTotal = 0;
  private settledAt = -1;

  constructor(count: number) {
    const n = (this.n = count);
    const rand = rng(20070101);
    this.chaos = new Float32Array(n * 3);
    this.chaosDir = new Float32Array(n * 3);
    this.chaosLen = new Float32Array(n);
    this.phase = new Float32Array(n);
    this.ord = new Float32Array(n * 2);
    this.ordDir = new Float32Array(n * 2);
    this.ordTone = new Float32Array(n * 3);
    this.delay = new Float32Array(n);
    this.comb = new Float32Array(n);
    this.combDir = new Float32Array(n * 2);

    // --- Chaos: strokes strewn along three interlocking torus knots.
    const knots = [
      { p: 2, q: 3, rot: new THREE.Euler(0.3, 0.2, 0.1) },
      { p: 3, q: 5, rot: new THREE.Euler(1.1, -0.4, 0.6) },
      { p: 2, q: 5, rot: new THREE.Euler(-0.7, 0.9, -0.3) },
    ];
    const knotPoint = (p: number, q: number, t: number, out: THREE.Vector3) => {
      const r = Math.cos(q * t) + 2.1;
      return out.set(r * Math.cos(p * t), r * Math.sin(p * t), -Math.sin(q * t) * 1.2).multiplyScalar(0.62);
    };
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const k = knots[i % 3]!;
      const t = rand() * Math.PI * 2;
      knotPoint(k.p, k.q, t, a);
      knotPoint(k.p, k.q, t + 0.01, b);
      const m = new THREE.Matrix4().makeRotationFromEuler(k.rot);
      a.applyMatrix4(m);
      b.applyMatrix4(m).sub(a).normalize();
      const j = 0.32;
      this.chaos[i * 3] = a.x * 1.08 + (rand() - 0.5) * j;
      this.chaos[i * 3 + 1] = a.y * 0.92 + (rand() - 0.5) * j;
      this.chaos[i * 3 + 2] = a.z + (rand() - 0.5) * j;
      const d = new THREE.Vector3(b.x + (rand() - 0.5) * 1.1, b.y + (rand() - 0.5) * 1.1, b.z + (rand() - 0.5) * 1.1).normalize();
      this.chaosDir.set([d.x, d.y, d.z], i * 3);
      this.chaosLen[i] = 0.14 + rand() * 0.16;
      this.phase[i] = rand() * Math.PI * 2;
      this.delay[i] = rand() * 0.7;
      this.combDir.set([1, 0], i * 2);
    }

    // --- Order: the same strokes, evenly spaced along the wireframe.
    const paths = wireframe();
    const edges: { x0: number; y0: number; x1: number; y1: number; len: number; tone: Tone }[] = [];
    let total = 0;
    for (const p of paths) {
      for (let e = 0; e < p.pts.length - 1; e++) {
        const [x0, y0] = p.pts[e]!;
        const [x1, y1] = p.pts[e + 1]!;
        const len = Math.hypot(x1 - x0, y1 - y0);
        edges.push({ x0, y0, x1, y1, len, tone: p.tone });
        total += len;
      }
    }
    const spacing = total / n;
    this.ordLen = spacing * 0.92;
    let ei = 0;
    let acc = 0;
    for (let i = 0; i < n; i++) {
      const s = (i + 0.5) * spacing;
      while (ei < edges.length - 1 && acc + edges[ei]!.len < s) {
        acc += edges[ei]!.len;
        ei++;
      }
      const e = edges[ei]!;
      const f = clamp((s - acc) / e.len);
      this.ord[i * 2] = e.x0 + (e.x1 - e.x0) * f;
      this.ord[i * 2 + 1] = e.y0 + (e.y1 - e.y0) * f;
      this.ordDir[i * 2] = (e.x1 - e.x0) / e.len;
      this.ordDir[i * 2 + 1] = (e.y1 - e.y0) / e.len;
      this.ordTone.set(TONES[e.tone], i * 3);
    }

    // --- GPU side: fat lines, updated in place every frame.
    const geo = new LineSegmentsGeometry();
    this.posBuf = new Float32Array(n * 6);
    this.colBuf = new Float32Array(n * 6);
    geo.setPositions(this.posBuf);
    geo.setColors(this.colBuf);
    this.posAttr = (geo.attributes.instanceStart as THREE.InterleavedBufferAttribute).data;
    this.colAttr = (geo.attributes.instanceColorStart as THREE.InterleavedBufferAttribute).data;
    this.posBuf = this.posAttr.array as Float32Array;
    this.colBuf = this.colAttr.array as Float32Array;
    this.posAttr.setUsage(THREE.DynamicDrawUsage);
    this.colAttr.setUsage(THREE.DynamicDrawUsage);

    this.material = new LineMaterial({
      vertexColors: true,
      linewidth: 1.6,
      transparent: true,
      opacity: 0.95,
      worldUnits: false,
    });
    this.object = new LineSegments2(geo, this.material);
    this.object.frustumCulled = false;
    this.object.renderOrder = 2;
  }

  place(center: THREE.Vector3, scale: number): void {
    this.center.copy(center);
    this.scale = scale;
    this.settledAt = -1;
  }

  setResolution(w: number, h: number): void {
    this.material.resolution.set(w, h);
  }

  /** Share of the tangle the visitor has combed straight, 0..1. */
  untangled(): number {
    return this.combedTotal / this.n;
  }

  /**
   * @param order 0 = full mess, 1 = finished wireframe (from scroll)
   * @param pointer the comb, or null when the hero is not interactive
   */
  update(dt: number, time: number, order: number, pointer: PointerSample | null): void {
    // Once fully resolved and nobody is combing, nothing moves: skip the work.
    if (order >= 1 && !pointer) {
      if (this.settledAt > 2) return;
      this.settledAt++;
    } else {
      this.settledAt = -1;
    }

    const n = this.n;
    const sc = this.scale;
    const cx0 = this.center.x;
    const cy0 = this.center.y;
    const cz0 = this.center.z;
    const R = 1.05;
    let px = 0;
    let py = 0;
    let vx = 1;
    let vy = 0;
    let strength = 0;
    if (pointer && pointer.moving && order < 0.6) {
      px = pointer.world.x;
      py = pointer.world.y;
      const sp = Math.hypot(pointer.vel.x, pointer.vel.y);
      if (sp > 0.05) {
        vx = pointer.vel.x / sp;
        vy = pointer.vel.y / sp;
      }
      strength = Math.min(1, 0.35 + sp / 3);
    }
    const decay = dt * 0.05;
    const settle = order * 1.7;
    let combSum = 0;
    const pos = this.posBuf;
    const col = this.colBuf;

    for (let i = 0; i < n; i++) {
      const i2 = i * 2;
      const i3 = i * 3;
      const i6 = i * 6;
      const ph = this.phase[i]!;
      // Chaos centre, breathing slightly so the knot feels alive.
      const mx = this.chaos[i3]! + Math.sin(time * 0.7 + ph) * 0.045;
      let my = this.chaos[i3 + 1]! + Math.cos(time * 0.55 + ph * 1.3) * 0.045;
      let mz = this.chaos[i3 + 2]! + Math.sin(time * 0.4 + ph * 0.7) * 0.045;

      // Comb.
      let c = this.comb[i]!;
      if (strength > 0) {
        const dx = cx0 + mx * sc - px;
        const dy = cy0 + my * sc - py;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < R) {
          const k = (1 - d / R) * dt * 7 * strength;
          c = Math.min(1, c + k);
          const cdx = this.combDir[i2]! + (vx - this.combDir[i2]!) * Math.min(1, k * 3);
          const cdy = this.combDir[i2 + 1]! + (vy - this.combDir[i2 + 1]!) * Math.min(1, k * 3);
          const cl = Math.hypot(cdx, cdy) || 1;
          this.combDir[i2] = cdx / cl;
          this.combDir[i2 + 1] = cdy / cl;
        }
      }
      c = Math.max(0, c - decay);
      this.comb[i] = c;
      combSum += c;
      const s = c * c * (3 - 2 * c);

      // Combed strokes line up in rows on the plane.
      const rowY = Math.round(my / 0.11) * 0.11;
      my =my + (rowY - my) * s;
      mz = mz * (1 - 0.75 * s);
      let dxm = this.chaosDir[i3]!;
      let dym = this.chaosDir[i3 + 1]!;
      let dzm = this.chaosDir[i3 + 2]!;
      dxm += (this.combDir[i2]! - dxm) * s;
      dym += (this.combDir[i2 + 1]! - dym) * s;
      dzm += (0 - dzm) * s;

      // Resolve into the wireframe, each stroke on its own little delay.
      const e = smooth(0, 1, settle - this.delay[i]!);
      const ox = this.ord[i2]!;
      const oy = this.ord[i2 + 1]!;
      let odx = this.ordDir[i2]!;
      let ody = this.ordDir[i2 + 1]!;
      // Take whichever end of the edge is closer, so strokes don't spin.
      if (odx * dxm + ody * dym < 0) {
        odx = -odx;
        ody = -ody;
      }
      const x = mx + (ox - mx) * e;
      const y = my + (oy - my) * e;
      const z = mz * (1 - e);
      let dx = dxm + (odx - dxm) * e;
      let dy = dym + (ody - dym) * e;
      let dz = dzm * (1 - e);
      const dl = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      const len = (this.chaosLen[i]! + (this.ordLen - this.chaosLen[i]!) * e) * 0.5 * sc;
      dx = (dx / dl) * len;
      dy = (dy / dl) * len;
      dz = (dz / dl) * len;
      const wx = cx0 + x * sc;
      const wy = cy0 + y * sc;
      const wz = cz0 + z * sc;
      pos[i6] = wx - dx;
      pos[i6 + 1] = wy - dy;
      pos[i6 + 2] = wz - dz;
      pos[i6 + 3] = wx + dx;
      pos[i6 + 4] = wy + dy;
      pos[i6 + 5] = wz + dz;

      // Colour: grey mess, blue where combed, the screen's own tones when resolved.
      const r0 = MESS[0] + (COMBED[0] - MESS[0]) * s;
      const g0 = MESS[1] + (COMBED[1] - MESS[1]) * s;
      const b0 = MESS[2] + (COMBED[2] - MESS[2]) * s;
      const r = r0 + (this.ordTone[i3]! - r0) * e;
      const g = g0 + (this.ordTone[i3 + 1]! - g0) * e;
      const b = b0 + (this.ordTone[i3 + 2]! - b0) * e;
      col[i6] = r;
      col[i6 + 1] = g;
      col[i6 + 2] = b;
      col[i6 + 3] = r;
      col[i6 + 4] = g;
      col[i6 + 5] = b;
    }
    this.combedTotal = combSum;
    this.posAttr.needsUpdate = true;
    this.colAttr.needsUpdate = true;
  }

  dispose(): void {
    this.object.geometry.dispose();
    this.material.dispose();
  }
}
