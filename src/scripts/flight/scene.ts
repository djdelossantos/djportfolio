import * as THREE from "three";
import { buildLayout, Path, S, type Layout } from "./path";
import { Portrait } from "./portrait";
import { faceSquare, lockedWindow, ProjectWindow, type WindowInfo } from "./windows";
import { smooth } from "./util";

const OUTSIDE = new THREE.Color(0xf3eee4);
const INSIDE = new THREE.Color(0x0b1226);
const INK_OUT = new THREE.Color(0x192a51);
const INK_IN = new THREE.Color(0xe9e3d6);
const SHIRT = new THREE.Color(0x2683c6);

/** Specks of thought along the route inside: they are what makes the flight read as speed. */
function makeThoughts(count: number, mobile: boolean): THREE.Points {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const palette = [new THREE.Color(0xe9e3d6), new THREE.Color(0x5fb2f0), new THREE.Color(0xfff379)];
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * (mobile ? 16 : 30);
    pos[i * 3 + 1] = (Math.random() - 0.5) * 16 + 1;
    pos[i * 3 + 2] = -4 - Math.random() * 186;
    const c = palette[Math.random() < 0.82 ? 0 : Math.random() < 0.7 ? 1 : 2]!;
    col.set([c.r, c.g, c.b], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const m = new THREE.PointsMaterial({
    size: 0.06,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    sizeAttenuation: true,
  });
  return new THREE.Points(g, m);
}

export class Scene3D {
  readonly renderer: THREE.WebGLRenderer;
  readonly camera: THREE.PerspectiveCamera;
  readonly scene = new THREE.Scene();
  readonly layout: Layout;
  readonly portrait: Portrait;
  readonly windows: ProjectWindow[] = [];
  private path: Path;
  private thoughts: THREE.Points;
  private nda: ReturnType<typeof lockedWindow>;
  private raycaster = new THREE.Raycaster();
  private camPos = new THREE.Vector3();
  private camLook = new THREE.Vector3();
  private sway = new THREE.Vector2();
  private bg = new THREE.Color();
  private ink = new THREE.Color();
  private lookAt = new THREE.Vector3();
  private plane = new THREE.Plane();
  private tmp = new THREE.Vector3();
  private shake = 0;
  private bumped = false;
  /** 0 outside (cream), 1 inside (navy). Read by the page to swap text colours. */
  inside = 0;

  constructor(canvas: HTMLCanvasElement, infos: WindowInfo[], portraitSrc: string, portraitHeadSrc: string, mobile: boolean) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.camera = new THREE.PerspectiveCamera(mobile ? 52 : 40, 1, 0.05, 260);
    this.layout = buildLayout(mobile);
    this.path = new Path(this.layout);
    this.scene.fog = new THREE.Fog(INSIDE, 18, 60);

    this.portrait = new Portrait(this.layout.headOnly ? portraitHeadSrc : portraitSrc, mobile ? 5.6 : 6.1, this.layout.headOnly);
    this.portrait.setGroupScale(this.layout.portraitScale);
    this.portrait.group.position.copy(this.layout.portraitStart);
    this.scene.add(this.portrait.group);

    this.thoughts = makeThoughts(mobile ? 1400 : 2600, mobile);
    this.scene.add(this.thoughts);

    const loader = new THREE.TextureLoader();
    const winScale = mobile ? 0.6 : 1;
    infos.forEach((info, i) => {
      const at = this.layout.windows[i]!;
      const hold = this.layout.keys.find((k) => k.u === S.first + i)!;
      const w = new ProjectWindow(info, at, hold.cam, hold.look, winScale, loader);
      this.windows.push(w);
      this.scene.add(w.group);
    });

    this.nda = lockedWindow(winScale);
    this.nda.group.position.copy(this.layout.nda);
    const ndaHold = this.layout.keys.find((k) => k.u === S.nda)!;
    faceSquare(this.nda.group, ndaHold.cam, ndaHold.look);
    this.scene.add(this.nda.group);
  }

  resize(w: number, h: number, dpr: number): void {
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.portrait.setViewport(h * dpr, this.camera.fov);
  }

  /** Pointer on the portrait's plane, in the dots' own local frame. */
  pointerOnPortrait(ndc: THREE.Vector2, out: THREE.Vector3): THREE.Vector3 | null {
    const g = this.portrait.group;
    this.raycaster.setFromCamera(ndc, this.camera);
    this.plane.setFromNormalAndCoplanarPoint(g.getWorldDirection(this.tmp), g.position);
    const hit = this.raycaster.ray.intersectPlane(this.plane, out);
    if (!hit) return null;
    return this.portrait.points.worldToLocal(hit);
  }

  /**
   * Where the figure should look, in its own local frame: the cursor, pushed
   * out in front of it, or the camera when there is no cursor.
   */
  private lookTarget(ndc: THREE.Vector2 | null, out: THREE.Vector3): THREE.Vector3 {
    const g = this.portrait.group;
    if (ndc) {
      this.raycaster.setFromCamera(ndc, this.camera);
      const dir = g.getWorldDirection(new THREE.Vector3());
      const front = g.position.clone().addScaledVector(dir, 3.5 * g.scale.x);
      this.plane.setFromNormalAndCoplanarPoint(dir, front);
      if (this.raycaster.ray.intersectPlane(this.plane, out)) return this.portrait.points.worldToLocal(out);
    }
    return this.portrait.points.worldToLocal(out.copy(this.camera.position));
  }

  /** Project window under the pointer while we are parked at it. */
  pick(ndc: THREE.Vector2, u: number): ProjectWindow | null {
    this.raycaster.setFromCamera(ndc, this.camera);
    for (let i = 0; i < this.windows.length; i++) {
      if (Math.abs(u - (S.first + i)) > 0.3) continue;
      const w = this.windows[i]!;
      if (this.raycaster.intersectObject(w.hit, false).length) return w;
    }
    return null;
  }

  /** Screen position (px) of a point just above the portrait's head, for the speech bubble. */
  /** The bubble sits left of the head on desktop (the head is on the right). */
  get bubbleLeft(): boolean {
    return this.portrait.headOnly && !this.layout.mobile;
  }

  bubbleAnchor(out: THREE.Vector2, w: number, h: number): boolean {
    const P = this.portrait;
    // Beside the head, at eye level.
    // Head-only: the bubble goes on the left, toward the copy, since the
    // head runs off the right edge of the screen.
    // Phones: the head fills the width, so the bubble sits on its forehead,
    // to the right.
    const phone = this.layout.mobile;
    const x = phone ? P.halfW * 0.3 : P.headOnly ? -P.halfW * 0.98 : P.halfW * 0.92;
    const y = phone ? P.eyeY + P.halfH * 0.55 : P.eyeY;
    const p = this.tmp.set(x, y, 0.9);
    this.portrait.points.localToWorld(p).project(this.camera);
    out.set(((p.x + 1) / 2) * w, ((1 - p.y) / 2) * h);
    return p.z < 1;
  }

  frame(dt: number, time: number, u: number, ndc: THREE.Vector2 | null, local: THREE.Vector3 | null, burst: number, intro = 0): void {
    const L = this.layout;

    // Outside -> inside -> outside again.
    this.inside = smooth(0.3, 0.9, u) * (1 - smooth(8.15, 8.85, u));
    this.bg.copy(OUTSIDE).lerp(INSIDE, this.inside);
    this.renderer.setClearColor(this.bg, 1);
    (this.scene.fog as THREE.Fog).color.copy(this.bg);

    // Camera.
    this.path.at(u, this.camPos, this.camLook);
    const outside = u < 0.4 || u > 8.7;
    const tx = ndc && outside ? ndc.x : 0;
    const ty = ndc && outside ? ndc.y : 0;
    this.sway.x += (tx - this.sway.x) * Math.min(1, dt * 2.5);
    this.sway.y += (ty - this.sway.y) * Math.min(1, dt * 2.5);
    this.camera.position.copy(this.camPos);
    this.camera.position.x += Math.sin(time * 0.3) * 0.05 + this.sway.x * 0.3;
    this.camera.position.y += Math.sin(time * 0.41) * 0.04 + this.sway.y * 0.18;

    // Bump into the locked NDA window once, the first time we arrive.
    if (Math.abs(u - S.nda) < 0.04 && !this.bumped) {
      this.bumped = true;
      this.shake = 1;
      this.nda.shake();
    }
    if (Math.abs(u - S.nda) > 0.6) this.bumped = false;
    this.shake = Math.max(0, this.shake - dt * 2.2);
    this.camera.position.z += Math.sin(this.shake * 18) * 0.18 * this.shake;
    this.camera.lookAt(this.camLook);

    // Portrait: assembled outside, blown out past the camera on the way in,
    // re-formed at the end.
    const atEnd = u > 4.5;
    this.portrait.group.position.copy(atEnd ? L.portraitEnd : L.portraitStart);
    // Face the camera's resting spot squarely. The head sits off to the side
    // of the frame, and without this you see it from an angle, so it reads as
    // turned away from you rather than as the frontal artwork.
    const rest = L.keys.find((k) => k.u === (atEnd ? S.contact : S.hello))!.cam;
    this.portrait.group.lookAt(rest.x, this.portrait.group.position.y, rest.z);
    const sc = atEnd ? L.portraitEndScale : L.portraitScale;
    if (this.portrait.group.scale.x !== sc) this.portrait.setGroupScale(sc);
    // intro: on arrival the dots fly in and form the portrait (the scroll
    // explosion, played backwards).
    const explode = atEnd ? 1 - smooth(8.1, 8.9, u) : Math.max(smooth(0.08, 0.75, u), intro);
    this.portrait.group.visible = explode < 0.999;
    if (this.portrait.group.visible) {
      this.ink.copy(INK_OUT).lerp(INK_IN, this.inside);
      this.portrait.setColors(this.ink, SHIRT, 1);
      const look = this.lookTarget(outside ? ndc : null, this.lookAt);
      this.portrait.update(dt, time, look, outside ? local : null, explode, burst);
    }

    // Thoughts only show inside.
    (this.thoughts.material as THREE.PointsMaterial).opacity = 0.85 * this.inside;
    this.thoughts.visible = this.inside > 0.01;

    // Windows.
    this.windows.forEach((w, i) => {
      const k = S.first + i;
      const near = u > (i === 1 ? S.work - 0.45 : k - 1.45) && u < k + 0.75;
      // Fade in from the distance rather than popping into view, and be fully
      // there by the time the camera stops at the section before it.
      let appear = smooth(k - 1.45, k - 1.02, u);
      // The second project fades in with the first, peeking out behind it at
      // the "Case Studies" stop.
      if (i === 1) appear = Math.max(appear, 0.9 * smooth(S.work - 0.45, S.work - 0.02, u));
      w.update(dt, time, this.camera.position.distanceTo(w.group.position), near, appear);
    });
    this.nda.update(dt);
    this.nda.group.visible = u > S.nda - 1.4 && u < S.voices;

    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    this.portrait.dispose();
    this.renderer.dispose();
  }
}
