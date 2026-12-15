import * as THREE from "three";
import { backTone, CU, CV, frontDepth, glassesLift, NECK_V, P, RU, RV, skull, skullNormal } from "./head";

/**
 * DJ as a halftone dot figure, in 3D.
 *
 * Built from his bobblehead avatar (pre-processed into
 * public/assets/portrait-dots.png: R = ink, G = denim, B = red accents,
 * A = subject mask). Every dot sits on a domed head and a rounded body, so
 * when the figure turns to look at the cursor it reads as volume, not a flat
 * image. The cursor works as a lens that lifts and enlarges the dots
 * under it, a click scatters them for a moment, and scrolling blows them out
 * past the camera: that is the "fly into my head" transition. At the end of
 * the page the same dots gather back into the portrait.
 */

const VERT = /* glsl */ `
  attribute float aInk;
  attribute float aShirt;
  attribute float aAccent;
  attribute vec3 aDir;
  attribute float aSeed;
  attribute float aHead;
  attribute vec3 aNormal;
  attribute float aCull;
  uniform float uTime;
  uniform vec2 uHeadRot;
  uniform vec2 uBodyRot;
  uniform vec3 uNeck;
  uniform vec3 uHip;
  uniform float uExplode;
  uniform float uBurst;
  uniform vec3 uMouse;
  uniform float uMouseOn;
  uniform float uScale;
  uniform float uDot;
  uniform vec3 uInk;
  uniform vec3 uShirt;
  uniform vec3 uAccent;
  varying vec3 vColor;
  varying float vAlpha;

  // Yaw (x) turns the face toward +x, pitch (y) tips it down.
  vec3 turn(vec3 q, vec2 r) {
    float cy = cos(r.x), sy = sin(r.x), cp = cos(r.y), sp = sin(r.y);
    q = vec3(q.x, q.y * cp - q.z * sp, q.y * sp + q.z * cp);
    return vec3(q.x * cy + q.z * sy, q.y, -q.x * sy + q.z * cy);
  }

  void main() {
    vec3 p = position;
    p.z += sin(uTime * 1.3 + aSeed * 6.2831) * 0.015;

    // Look at the cursor: the head turns on the neck (it's a bobblehead),
    // the body follows a little.
    p = mix(p, uNeck + turn(p - uNeck, uHeadRot - uBodyRot), aHead);
    p = uHip + turn(p - uHip, uBodyRot);
    vec3 n = mix(aNormal, turn(aNormal, uHeadRot - uBodyRot), aHead);
    n = turn(n, uBodyRot);

    // Lens: dots near the cursor lift toward you and swell, like a magnifier.
    vec2 d = p.xy - uMouse.xy;
    float dist = length(d);
    float lens = uMouseOn * (1.0 - smoothstep(0.0, 0.85, dist));
    p.xy += (d / max(dist, 1e-3)) * lens * 0.045;
    p.z += lens * 0.55;

    // Scatter (click) and explode (scroll), each dot on its own path.
    float ex = uExplode + uBurst * (0.35 + aSeed * 0.4);
    p += aDir * ex * (5.0 + aSeed * 9.0);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;

    // The head is a closed shell (face in front, hair behind). Hide whichever
    // dots face away from the camera, so turning it never shows through.
    float facing = dot(normalize(normalMatrix * n), normalize(-mv.xyz));
    float hidden = aCull * step(facing, 0.0) * (1.0 - step(0.05, ex));
    // Light from just above the viewer: whatever turns away from you (the
    // sides of the face, under the nose and chin) gets bigger, darker dots.
    // That is what draws the contours of the head as it turns.
    vec3 L = normalize(vec3(0.08, 0.42, 0.9));
    float lit = max(dot(normalize(normalMatrix * n), L), 0.0);
    float ink = clamp(aInk + (0.86 - lit) * 0.85 * aCull, 0.0, 1.0);
    float s = max(mix(0.16, 1.0, ink), aAccent * 0.8) * (1.0 + lens * 0.9) + lens * 0.25;
    gl_PointSize = clamp(s * uDot * uScale / -mv.z, 1.0, 18.0);
    vColor = mix(mix(uInk, uShirt, aShirt), uAccent, aAccent);
    // Fade dots that are about to hit the lens of the camera.
    vAlpha = smoothstep(0.25, 1.4, -mv.z) * (1.0 - hidden);
    // The sides and back of the head fade out as it scatters, so a burst
    // looks like the artwork breaking up, not a screenful of ink.
    float shell = aCull * step(aNormal.z, 0.45);
    vAlpha *= 1.0 - shell * smoothstep(0.03, 0.35, ex);
    if (hidden > 0.5) gl_PointSize = 0.0;
  }
`;

const FRAG = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c);
    float a = 1.0 - smoothstep(0.42, 0.5, r);
    if (a <= 0.0 || vAlpha <= 0.0) discard;
    gl_FragColor = vec4(vColor, a * vAlpha * uOpacity);
    #include <colorspace_fragment>
  }
`;

export class Portrait {
  readonly group = new THREE.Group();
  readonly points: THREE.Points;
  readonly material: THREE.ShaderMaterial;
  /** Half extents of the figure in local units, for hit tests and anchors. */
  halfW = 1.6;
  halfH = 3.2;
  private head = new THREE.Vector2();
  private headVel = new THREE.Vector2();
  private body = new THREE.Vector2();
  private headCenterY = 1.3;
  private want = new THREE.Vector2();
  ready = false;

  constructor(src: string, private height = 6.4) {
    this.material = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uExplode: { value: 0 },
        uBurst: { value: 0 },
        uMouse: { value: new THREE.Vector3(99, 99, 0) },
        uMouseOn: { value: 0 },
        uScale: { value: 800 },
        uDot: { value: 0.034 },
        uInk: { value: new THREE.Color(0x192a51) },
        uShirt: { value: new THREE.Color(0x2683c6) },
        uAccent: { value: new THREE.Color(0xe86a5b) },
        uHeadRot: { value: new THREE.Vector2() },
        uBodyRot: { value: new THREE.Vector2() },
        uNeck: { value: new THREE.Vector3() },
        uHip: { value: new THREE.Vector3() },
        uOpacity: { value: 1 },
      },
    });
    this.points = new THREE.Points(new THREE.BufferGeometry(), this.material);
    this.points.frustumCulled = false;
    this.group.add(this.points);
    this.load(src);
  }

  private load(src: string): void {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      const N = img.width;
      const c = document.createElement("canvas");
      c.width = N;
      c.height = img.height;
      const ctx = c.getContext("2d", { willReadFrequently: true })!;
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, N, img.height).data;
      const pos: number[] = [];
      const ink: number[] = [];
      const shirt: number[] = [];
      const accent: number[] = [];
      const isHead: number[] = [];
      const normal: number[] = [];
      const cull: number[] = [];
      const dir: number[] = [];
      const seed: number[] = [];
      const step = this.height / img.height;
      this.halfW = (N * step) / 2;
      this.halfH = this.height / 2;
      this.material.uniforms.uDot!.value = step * 1.15;
      // Pivots, from where the neck and hips sit in the artwork.
      const yAt = (v: number) => this.halfH * (1 - 2 * v);
      (this.material.uniforms.uNeck!.value as THREE.Vector3).set(0, yAt(NECK_V), 0);
      (this.material.uniforms.uHip!.value as THREE.Vector3).set(0, yAt(0.8), 0);
      this.headCenterY = yAt(0.29);
      // Head depth scales with the figure, so phone and desktop match.
      const DEPTH = this.height * 0.205;
      const H = img.height;
      const toX = (u: number) => (u - 0.5) * N * step;
      const toY = (v: number) => (0.5 - v) * H * step;
      const du = 1 / N;
      const dv = 1 / H;
      // Surface normal from the depth function, by finite differences.
      const nrm = new THREE.Vector3();
      const normalOf = (f: (u: number, v: number) => number, u: number, v: number, back: boolean) => {
        const dzdx = (f(u + du, v) - f(u - du, v)) / (2 * du * N * step);
        const dzdy = -(f(u, v + dv) - f(u, v - dv)) / (2 * dv * H * step);
        if (back) nrm.set(dzdx, dzdy, -1);
        else nrm.set(-dzdx, -dzdy, 1);
        if (!Number.isFinite(nrm.lengthSq())) nrm.set(0, 0, back ? -1 : 1);
        return nrm.normalize();
      };
      const front = (u: number, v: number) => frontDepth(u, v, DEPTH);
      // Skull semi-axes in local units, for the sides-and-back shell.
      const AX = RU * N * step;
      const AY = RV * H * step;
      const cy = toY(CV);
      const axes: [number, number, number] = [AX, AY, DEPTH];
      const FACE_NZ = 0.45; // grid dots cover the face; the shell covers the rest
      const sn = new THREE.Vector3();
      let s = 7;
      const rand = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
      const push = (px: number, py: number, pz: number, inkV: number, sh: number, ac: number, head: number, n: THREE.Vector3 | null, d: THREE.Vector3) => {
        pos.push(px, py, pz);
        ink.push(inkV);
        shirt.push(sh);
        accent.push(ac);
        isHead.push(head);
        if (n) {
          normal.push(n.x, n.y, n.z);
          cull.push(1);
        } else {
          normal.push(0, 0, 1);
          cull.push(0);
        }
        dir.push(d.x, d.y, d.z);
        seed.push(rand());
      };
      const burstDir = (px: number, py: number, back: boolean) =>
        new THREE.Vector3(px * 1.4 + (rand() - 0.5) * 2.5, py * 0.8 + (rand() - 0.5) * 2.5, (1.5 + rand() * 2.5) * (back ? 0.5 : 1)).normalize();

      // 1. The artwork, dot for dot: the face, plus the body below the neck.
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < N; x++) {
          const i = (y * N + x) * 4;
          if (data[i + 3]! < 128) continue;
          const u = x / N;
          const v = y / H;
          const px = toX(u);
          const py = toY(v);
          const inkV = data[i]! / 255;
          const inHead = v < NECK_V;
          const sk = inHead ? skull(u, v) : 0;
          if (sk > 0.02) {
            // Skip what faces sideways: the shell below draws the sides evenly.
            skullNormal(px / AX, (py - cy) / AY, sk, axes, sn);
            if (sn.normalize().z < FACE_NZ) continue;
            const pz = front(u, v) + glassesLift(u, v, inkV) * sk;
            push(px, py, pz, inkV, 0, data[i + 2]! > 128 ? 1 : 0, 1, normalOf(front, u, v, false).clone(), burstDir(px, py, false));
          } else {
            const bx = (u - 0.5) / 0.3;
            const pz = inHead ? 0 : Math.sqrt(Math.max(0, 1 - bx * bx)) * 0.4;
            push(px, py, pz, inkV, data[i + 1]! > 128 ? 1 : 0, data[i + 2]! > 128 ? 1 : 0, inHead ? 1 : 0, null, burstDir(px, py, false));
          }
        }
      }

      // 2. Sides and back of the head: rings around the skull, row by row,
      // spaced like the artwork's dots so the head reads as one solid surface.
      const pixel = (u: number, v: number) => {
        const x = Math.round(u * N);
        const y = Math.round(v * H);
        if (x < 0 || x >= N || y < 0 || y >= H) return -1;
        const i = (y * N + x) * 4;
        return data[i + 3]! < 128 ? -1 : data[i]! / 255;
      };
      for (let y = 0; y < H; y++) {
        const v = y / H;
        if (v >= NECK_V) break;
        const b = Math.abs((v - CV) / RV);
        const k = 1 - Math.pow(b, P);
        if (k <= 0) continue;
        const r = Math.pow(k, 1 / P);
        const Xm = AX * r;
        const Zm = DEPTH * r;
        const py = toY(v);
        const perim = 2 * Math.PI * Math.sqrt((Xm * Xm + Zm * Zm) / 2);
        const count = Math.max(8, Math.ceil(perim / (step * 1.2)));
        for (let j = 0; j < count; j++) {
          const t = ((j + 0.5) / count) * Math.PI * 2;
          const c = Math.cos(t);
          const sN = Math.sin(t);
          const px = Xm * Math.sign(c) * Math.pow(Math.abs(c), 2 / P);
          const pz = Zm * Math.sign(sN) * Math.pow(Math.abs(sN), 2 / P);
          skullNormal(px / AX, (py - cy) / AY, pz / DEPTH, axes, sn);
          sn.normalize();
          if (sn.z >= FACE_NZ) continue; // the face is already drawn
          const u = CU + px / (N * step);
          let inkV: number;
          let out = 0;
          if (pz > 0) {
            // Front half of a side: take the artwork's colour there (hair, ear, cheek).
            const a = pixel(u, v);
            inkV = a >= 0 ? a : backTone(u, v, rand()).ink;
          } else {
            const tone = backTone(u, v, rand());
            inkV = tone.ink;
            out = tone.push;
          }
          // Arms of the glasses, running back from the frames to the ears.
          if (v > 0.272 && v < 0.29 && pz > -0.2 * Zm) inkV = 0.95;
          // Shorter burst for the shell, so a click scatters the face, not the whole screen.
          push(px + Math.sign(px) * out, py, pz, inkV, 0, 0, 1, sn.clone(), burstDir(px, py, pz < 0).multiplyScalar(0.45));
        }
      }
      const g = this.points.geometry;
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("aInk", new THREE.Float32BufferAttribute(ink, 1));
      g.setAttribute("aShirt", new THREE.Float32BufferAttribute(shirt, 1));
      g.setAttribute("aAccent", new THREE.Float32BufferAttribute(accent, 1));
      g.setAttribute("aHead", new THREE.Float32BufferAttribute(isHead, 1));
      g.setAttribute("aNormal", new THREE.Float32BufferAttribute(normal, 3));
      g.setAttribute("aCull", new THREE.Float32BufferAttribute(cull, 1));
      g.setAttribute("aDir", new THREE.Float32BufferAttribute(dir, 3));
      g.setAttribute("aSeed", new THREE.Float32BufferAttribute(seed, 1));
      this.ready = true;
    };
    img.src = src;
  }

  /** Viewport height in device pixels over the projection's vertical span. */
  setViewport(heightPx: number, fovDeg: number): void {
    this.material.uniforms.uScale!.value = heightPx / (2 * Math.tan(THREE.MathUtils.degToRad(fovDeg) / 2));
  }

  /**
   * @param look what to look at, in the group's local frame (the cursor, or the camera when there is none)
   * @param local pointer on the portrait plane in local units, or null (for the lens)
   */
  update(dt: number, time: number, look: THREE.Vector3, local: THREE.Vector3 | null, explode: number, burst: number): void {
    const u = this.material.uniforms;
    u.uTime!.value = time;
    u.uExplode!.value = explode;
    u.uBurst!.value = burst;
    const on = local && Math.abs(local.x) < this.halfW * 1.1 && Math.abs(local.y) < this.halfH * 1.1 ? 1 : 0;
    u.uMouseOn!.value += (on - u.uMouseOn!.value) * Math.min(1, dt * 8);
    if (local) (u.uMouse!.value as THREE.Vector3).copy(local);
    // Face the cursor: aim from the middle of the head at the look point.
    const dx = look.x;
    const dy = look.y - this.headCenterY;
    const dz = Math.max(0.5, look.z - 0.6);
    const clampTo = (v: number, m: number) => Math.max(-m, Math.min(m, v));
    this.want.set(clampTo(Math.atan2(dx, dz), 0.55), clampTo(-Math.atan2(dy, Math.hypot(dx, dz)), 0.36));
    // Head on a spring, so it overshoots and settles like a bobblehead.
    const k = 70;
    const c = 9;
    this.headVel.x += ((this.want.x - this.head.x) * k - this.headVel.x * c) * dt;
    this.headVel.y += ((this.want.y - this.head.y) * k - this.headVel.y * c) * dt;
    this.head.x += this.headVel.x * dt;
    this.head.y += this.headVel.y * dt;
    // Body turns less and lags behind.
    const f = Math.min(1, dt * 3);
    this.body.x += (this.want.x * 0.3 - this.body.x) * f;
    this.body.y += (this.want.y * 0.15 - this.body.y) * f;
    (u.uHeadRot!.value as THREE.Vector2).copy(this.head);
    (u.uBodyRot!.value as THREE.Vector2).copy(this.body);
  }

  setColors(ink: THREE.Color, shirt: THREE.Color, opacity: number): void {
    (this.material.uniforms.uInk!.value as THREE.Color).copy(ink);
    (this.material.uniforms.uShirt!.value as THREE.Color).copy(shirt);
    this.material.uniforms.uOpacity!.value = opacity;
  }

  dispose(): void {
    this.points.geometry.dispose();
    this.material.dispose();
  }
}
