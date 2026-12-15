import * as THREE from "three";

/**
 * DJ as a halftone dot figure, in 3D.
 *
 * Built from his bobblehead avatar (pre-processed into
 * public/assets/portrait-dots.png: R = ink, G = denim, B = red accents,
 * A = subject mask; desktop uses portrait-head.png, the head on its own). Every dot sits on a domed head and a rounded body, so
 * when the figure turns to look at the cursor it reads as volume, not a flat
 * image. Moving the cursor across it knocks the dots loose (they spring back),
 * and it works as a lens that lifts and enlarges the dots
 * under it, a click scatters them for a moment, and scrolling blows them out
 * past the camera: that is the "fly into my head" transition. At the end of
 * the page the same dots gather back into the portrait.
 */

/**
 * Eyes, measured on the dot artwork in its own pixels (x across, y down).
 * At this size each eye is a dark band with a small white patch either side
 * of the iris. The iris is the artwork's own (glints included), slid sideways
 * and a touch up or down inside the opening; both eyes move together.
 *   o: the opening (centre and radii), i: the iris at rest (centre, radius)
 */
type Eye = { o: number[]; i: number[] };
// The full figure (phones).
const EYES_FIGURE: Eye[] = [
  { o: [63.8, 97.2, 7.6, 2.6], i: [63.8, 96.6, 5.0] },
  { o: [112.2, 96.6, 7.0, 2.6], i: [112.0, 96.2, 4.9] },
];
// The head-only artwork (desktop).
const EYES_HEAD: Eye[] = [
  { o: [61.4, 94.6, 7.6, 2.6], i: [60.6, 94.2, 4.8] },
  { o: [110.0, 93.8, 7.3, 2.6], i: [109.6, 93.4, 4.9] },
];
const GAZE_X = 2.2; // furthest the iris slides sideways, in artwork pixels
const GAZE_Y = 0.9; // and up or down (the lids are close, he's smiling)
const SCLERA = 0.08; // ink of the eye white where the iris has moved away

const VERT = /* glsl */ `
  attribute float aInk;
  attribute float aShirt;
  attribute float aAccent;
  attribute vec3 aDir;
  attribute float aSeed;
  attribute float aHead;
  // Which eye opening a dot sits in (0 none, 1 left, 2 right), its artwork
  // pixel, and the ink it shows when the iris is not over it.
  attribute float aEye;
  attribute vec2 aEyeUV;
  attribute float aScl;
  uniform vec2 uGaze;
  uniform sampler2D uArt;
  uniform vec2 uArtSize;
  uniform vec3 uIris0;
  uniform vec3 uIris1;
  uniform float uTime;
  uniform vec2 uHeadRot;
  uniform vec2 uBodyRot;
  uniform vec3 uNeck;
  uniform vec3 uHip;
  uniform float uExplode;
  uniform float uBurst;
  uniform vec3 uMouse;
  uniform float uMouseOn;
  #define TRAIL 16
  // Recent pointer positions: xy on the portrait plane, z = age (s), w = strength.
  uniform vec4 uTrail[TRAIL];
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

    // Scatter: where the cursor passes, dots are knocked loose in random
    // directions, then spring back into place over a second or so.
    vec2 rnd = vec2(fract(sin(aSeed * 91.37) * 43758.55), fract(sin(aSeed * 37.71) * 12345.67)) * 2.0 - 1.0;
    vec3 kick = vec3(0.0);
    for (int k = 0; k < TRAIL; k++) {
      vec4 t = uTrail[k];
      if (t.z > 1.6 || t.w <= 0.0) continue;
      vec2 away = p.xy - t.xy;
      float dd = length(away);
      float fall = 1.0 - smoothstep(0.0, 0.65, dd);
      if (fall <= 0.0) continue;
      float life = exp(-t.z * 2.6) * cos(t.z * 10.0);
      float a = fall * life * t.w;
      kick.xy += (away / max(dd, 1e-3) * 0.1 + rnd * 0.28) * a;
      kick.z += a * 0.3 * fract(aSeed * 7.13);
    }
    float kl = length(kick.xy);
    if (kl > 0.5) kick.xy *= 0.5 / kl;
    p += kick;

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
    // Eyes: inside each eye opening the artwork's iris is replaced by a drawn
    // one that shifts toward the cursor. The lids and lashes stay as drawn.
    float ink0 = aInk;
    if (aEye > 0.5) {
      vec3 iris = aEye < 1.5 ? uIris0 : uIris1;
      vec2 src = aEyeUV - uGaze;
      float inIris = 1.0 - smoothstep(iris.z - 0.5, iris.z + 0.5, length(src - iris.xy));
      float art = texture2D(uArt, (src + 0.5) / uArtSize).r;
      ink0 = mix(aScl, art, inIris);
    }
    float s = max(mix(0.16, 1.0, ink0), aAccent * 0.8) * (1.0 + lens * 0.9) + lens * 0.25;
    gl_PointSize = clamp(s * uDot * uScale / -mv.z, 1.0, 18.0);
    vColor = mix(mix(uInk, uShirt, aShirt), uAccent, aAccent);
    // Fade dots that are about to hit the lens of the camera.
    vAlpha = smoothstep(0.25, 1.4, -mv.z);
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
    if (a <= 0.0) discard;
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
  /** Eye level, in the dots' local frame. */
  eyeY = 0;
  private artW = 150;
  halfH = 3.2;
  private head = new THREE.Vector2();
  private headVel = new THREE.Vector2();
  private body = new THREE.Vector2();
  private headCenterY = 1.3;
  private want = new THREE.Vector2();
  /** Pointer trail for the scatter effect: newest first. */
  private trail: { x: number; y: number; t: number; s: number }[] = [];
  private lastTrail = new THREE.Vector2(99, 99);
  ready = false;

  /** Head-only mode: just the head, centred on the group's origin. */
  readonly headOnly: boolean;
  private eyes: Eye[];
  private dotBase = 0.034;
  private groupScale = 1;

  constructor(src: string, private height = 6.4, headOnly = false) {
    this.headOnly = headOnly;
    this.eyes = headOnly ? EYES_HEAD : EYES_FIGURE;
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
        uTrail: { value: Array.from({ length: 16 }, () => new THREE.Vector4(99, 99, 99, 0)) },
        uScale: { value: 800 },
        uDot: { value: 0.034 },
        uInk: { value: new THREE.Color(0x192a51) },
        uShirt: { value: new THREE.Color(0x2683c6) },
        uAccent: { value: new THREE.Color(0xe86a5b) },
        uHeadRot: { value: new THREE.Vector2() },
        uGaze: { value: new THREE.Vector2() },
        uArt: { value: null },
        uArtSize: { value: new THREE.Vector2(1, 1) },
        uIris0: { value: new THREE.Vector3(...(this.eyes[0]!.i as [number, number, number])) },
        uIris1: { value: new THREE.Vector3(...(this.eyes[1]!.i as [number, number, number])) },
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
      const eyeId: number[] = [];
      const eyeUV: number[] = [];
      const scl: number[] = [];
      const dir: number[] = [];
      const seed: number[] = [];
      // Same dot spacing for either artwork: the height given is for the full figure.
      const step = this.height / (this.headOnly ? 319 : img.height);
      this.halfW = (N * step) / 2;
      this.artW = N;
      this.halfH = (img.height * step) / 2;
      this.dotBase = step * 1.15;
      this.material.uniforms.uDot!.value = this.dotBase * this.groupScale;
      // Pivots, from where the neck and hips sit in the artwork.
      const yAt = (v: number) => this.halfH * (1 - 2 * v);
      // The head runs down to the bottom of the chin; everything below it is body.
      // The head-only artwork is all head.
      const NECK = this.headOnly ? 2 : 0.59;
      const HEAD_V = this.headOnly ? 0.5 : 0.29;
      const HEAD_RV = this.headOnly ? 0.5 : 0.3;
      const HEAD_RU = this.headOnly ? 0.49 : 0.47;
      (this.material.uniforms.uNeck!.value as THREE.Vector3).set(0, yAt(NECK), 0);
      (this.material.uniforms.uHip!.value as THREE.Vector3).set(0, yAt(0.8), 0);
      this.headCenterY = yAt(HEAD_V);
      this.eyeY = yAt(this.eyes[0]!.i[1]! / img.height);
      let s = 7;
      const rand = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
      for (let y = 0; y < img.height; y++) {
        for (let x = 0; x < N; x++) {
          const i = (y * N + x) * 4;
          if (data[i + 3]! < 128) continue;
          const u = x / N;
          const v = y / img.height;
          const px = (x - N / 2) * step;
          const py = (img.height / 2 - y) * step;
          // A big domed head (it is a bobblehead) over a rounded body.
          // The chin belongs to the head, all of it: splitting it between head
          // and body is what sheared it when the head turned.
          const inHead = v < NECK;
          if (this.headOnly && !inHead) continue;
          const hx = (u - 0.5) / HEAD_RU;
          const hy = (v - HEAD_V) / HEAD_RV;
          const head = inHead ? Math.sqrt(Math.max(0, 1 - hx * hx - hy * hy)) : 0;
          const bx = (u - 0.5) / 0.3;
          const body = inHead ? 0 : Math.sqrt(Math.max(0, 1 - bx * bx)) * 0.4;
          // Big on screen, the head-only artwork gets a shallow dome: a deep one
          // puffs the face toward you and shrinks the outline into an egg.
          const pz = Math.max(head * (this.headOnly ? 0.35 : 1.25), body);
          pos.push(px, py, pz);
          ink.push(data[i]! / 255);
          shirt.push(data[i + 1]! > 128 ? 1 : 0);
          accent.push(data[i + 2]! > 128 ? 1 : 0);
          isHead.push(inHead ? 1 : 0);
          let eye = 0;
          let sc = 0;
          this.eyes.forEach((E, k) => {
            const [ox, oy, rx, ry] = E.o as [number, number, number, number];
            const [ix, iy, ir] = E.i as [number, number, number];
            if (((x - ox) / rx) ** 2 + ((y - oy) / ry) ** 2 < 1) {
              eye = k + 1;
              // Under the resting iris there is no white to show, so use a fill.
              sc = Math.hypot(x - ix, y - iy) < ir + 0.5 ? SCLERA : Math.min(data[i]! / 255, 0.55);
            }
          });
          eyeId.push(eye);
          eyeUV.push(x, y);
          scl.push(sc);
          // Mostly outward from the face, plus toward the viewer, so the burst
          // streams past the camera as it flies in.
          const d = new THREE.Vector3(px * 1.4 + (rand() - 0.5) * 2.5, py * 0.8 + (rand() - 0.5) * 2.5, 1.5 + rand() * 2.5).normalize();
          dir.push(d.x, d.y, d.z);
          seed.push(rand());
        }
      }
      const g = this.points.geometry;
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("aInk", new THREE.Float32BufferAttribute(ink, 1));
      g.setAttribute("aShirt", new THREE.Float32BufferAttribute(shirt, 1));
      g.setAttribute("aAccent", new THREE.Float32BufferAttribute(accent, 1));
      g.setAttribute("aHead", new THREE.Float32BufferAttribute(isHead, 1));
      g.setAttribute("aEye", new THREE.Float32BufferAttribute(eyeId, 1));
      g.setAttribute("aEyeUV", new THREE.Float32BufferAttribute(eyeUV, 2));
      g.setAttribute("aScl", new THREE.Float32BufferAttribute(scl, 1));
      // The artwork itself, so the eyes can show its iris wherever it moves to.
      const art = new THREE.DataTexture(new Uint8Array(data), N, img.height, THREE.RGBAFormat);
      art.magFilter = THREE.LinearFilter;
      art.minFilter = THREE.LinearFilter;
      art.needsUpdate = true;
      this.material.uniforms.uArt!.value = art;
      (this.material.uniforms.uArtSize!.value as THREE.Vector2).set(N, img.height);
      g.setAttribute("aDir", new THREE.Float32BufferAttribute(dir, 3));
      g.setAttribute("aSeed", new THREE.Float32BufferAttribute(seed, 1));
      // The head-only artwork is centred on the head already.
      this.ready = true;
    };
    img.src = src;
  }

  /**
   * Keep dots the right size when the whole figure is scaled up (dot size is
   * in local units, but the group's scale only moves positions).
   */
  setGroupScale(s: number): void {
    this.groupScale = s;
    this.group.scale.setScalar(s);
    this.material.uniforms.uDot!.value = this.dotBase * s;
  }

  /** Is a point on the figure's plane (in the dots' local frame) over the figure? */
  contains(p: THREE.Vector3): boolean {
    if (this.headOnly) {
      const dx = p.x / (this.halfW * 0.95);
      const dy = (p.y - this.headCenterY) / (this.halfH * 0.98);
      return dx * dx + dy * dy < 1;
    }
    return Math.abs(p.x) < this.halfW * 0.95 && Math.abs(p.y) < this.halfH;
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
    const on = local && (this.headOnly ? this.contains(local) : Math.abs(local.x) < this.halfW * 1.1 && Math.abs(local.y) < this.halfH * 1.1) ? 1 : 0;
    u.uMouseOn!.value += (on - u.uMouseOn!.value) * Math.min(1, dt * 8);
    if (local) (u.uMouse!.value as THREE.Vector3).copy(local);

    // Drop a trail point whenever the cursor has moved a little over the figure;
    // faster strokes knock the dots further.
    if (local && on) {
      const moved = Math.hypot(local.x - this.lastTrail.x, local.y - this.lastTrail.y);
      if (moved > 0.06 && moved < 3) {
        const speed = moved / Math.max(dt, 1 / 120);
        this.trail.unshift({ x: local.x, y: local.y, t: time, s: Math.min(1, 0.35 + speed / 8) });
        if (this.trail.length > 16) this.trail.length = 16;
      }
      if (moved > 0.06) this.lastTrail.set(local.x, local.y);
    }
    const tr = u.uTrail!.value as THREE.Vector4[];
    for (let k = 0; k < 16; k++) {
      const t = this.trail[k];
      if (t) tr[k]!.set(t.x, t.y, time - t.t, t.s);
      else tr[k]!.set(99, 99, 99, 0);
    }
    // Face the cursor: aim from the middle of the head at the look point.
    const dx = look.x;
    const dy = look.y - this.headCenterY;
    const dz = Math.max(0.5, look.z - 0.6);
    const clampTo = (v: number, m: number) => Math.max(-m, Math.min(m, v));
    const yaw = clampTo(Math.atan2(dx, dz), 0.55);
    const pitch = clampTo(-Math.atan2(dy, Math.hypot(dx, dz)), 0.36);
    // The head barely moves, just a hint of a turn; the eyes do the looking.
    this.want.set(yaw * 0.12, pitch * 0.06);
    // Gaze from where the cursor is relative to the eyes themselves, so it
    // looks right, left, up and down even when the cursor is over the face.
    let gx: number;
    let gy: number;
    if (local) {
      const eyeX = ((this.eyes[0]!.i[0]! + this.eyes[1]!.i[0]!) / 2 / this.artW - 0.5) * this.halfW * 2;
      const eyeY = this.eyeY;
      gx = clampTo((local.x - eyeX) / (this.halfW * 0.85), 1);
      gy = clampTo(-(local.y - eyeY) / (this.halfH * 0.4), 1);
    } else {
      gx = clampTo(yaw / 0.45, 1);
      gy = clampTo(pitch / 0.3, 1);
    }
    gx *= GAZE_X;
    gy *= GAZE_Y;
    const gaze = u.uGaze!.value as THREE.Vector2;
    const fe = Math.min(1, dt * 14);
    gaze.x += (gx - gaze.x) * fe;
    gaze.y += (gy - gaze.y) * fe;
    // Head on a spring, so it overshoots and settles like a bobblehead.
    const k = 70;
    const c = 9;
    this.headVel.x += ((this.want.x - this.head.x) * k - this.headVel.x * c) * dt;
    this.headVel.y += ((this.want.y - this.head.y) * k - this.headVel.y * c) * dt;
    this.head.x += this.headVel.x * dt;
    this.head.y += this.headVel.y * dt;
    // Body turns less and lags behind.
    const f = Math.min(1, dt * 3);
    // With no body there is nothing to turn below the neck.
    const bodyShare = this.headOnly ? 0 : 1;
    this.body.x += (this.want.x * 0.3 * bodyShare - this.body.x) * f;
    this.body.y += (this.want.y * 0.15 * bodyShare - this.body.y) * f;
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
