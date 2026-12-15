import * as THREE from "three";
import { damp, rng } from "./util";

/**
 * A project as a window you fly up to, read about, then fly through into the
 * next one. The window is the real product screen in a simple app frame
 * (title bar with three dots and the project name), so it reads as "this is a
 * product I worked on" at a glance.
 */

export interface WindowInfo {
  slug: string;
  title: string;
  src: string;
  href: string;
  accent: string;
}

const W = 6.0;
const H = 3.75;
const BAR = 0.34;

function titleBar(title: string, accent: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = Math.round((1024 * BAR) / W);
  const x = c.getContext("2d")!;
  x.fillStyle = "#F5F1E8";
  x.fillRect(0, 0, c.width, c.height);
  const r = c.height * 0.16;
  ["#E86A5B", "#F2C14E", "#6CC08B"].forEach((col, i) => {
    x.beginPath();
    x.arc(c.height * 0.55 + i * r * 3, c.height / 2, r, 0, Math.PI * 2);
    x.fillStyle = col;
    x.fill();
  });
  x.fillStyle = "#192A51";
  x.font = `600 ${Math.round(c.height * 0.42)}px 'Roboto Slab', Georgia, serif`;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText(title, c.width / 2, c.height / 2 + 1);
  x.fillStyle = accent;
  x.fillRect(c.width - c.height * 1.3, c.height * 0.3, c.height * 0.8, c.height * 0.4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class ProjectWindow {
  readonly group = new THREE.Group();
  readonly hit: THREE.Mesh;
  readonly href: string;
  private mats: (THREE.MeshBasicMaterial & { userData: { base: number } })[] = [];
  private frame: THREE.MeshBasicMaterial;
  private hover = 0;
  private hovered = false;
  private bob: number;

  constructor(info: WindowInfo, at: THREE.Vector3, face: THREE.Vector3, scale: number, loader: THREE.TextureLoader) {
    this.href = info.href;
    this.bob = at.z * 0.37;
    this.group.position.copy(at);
    this.group.scale.setScalar(scale);
    this.group.lookAt(face.x, at.y, face.z);

    const mk = (m: THREE.MeshBasicMaterial, base = 1) => {
      m.transparent = true;
      m.opacity = base;
      (m as THREE.MeshBasicMaterial & { userData: { base: number } }).userData.base = base;
      this.mats.push(m as THREE.MeshBasicMaterial & { userData: { base: number } });
      return m;
    };

    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.2, H + BAR + 0.2), mk(new THREE.MeshBasicMaterial({ color: 0x000000 }), 0.35));
    shadow.position.set(0.22, -0.26, -0.3);
    this.frame = mk(new THREE.MeshBasicMaterial({ color: 0xf5f1e8 }));
    const frame = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.1, H + BAR + 0.1), this.frame);
    frame.position.set(0, BAR / 2, -0.01);
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(W, BAR), mk(new THREE.MeshBasicMaterial({ map: titleBar(info.title, info.accent) })));
    bar.position.set(0, H / 2 + BAR / 2, 0);
    const shotMat = mk(new THREE.MeshBasicMaterial({ color: 0x24335e }));
    const shot = new THREE.Mesh(new THREE.PlaneGeometry(W, H), shotMat);
    loader.load(info.src, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      const img = tex.image as { width: number; height: number };
      const ia = img.width / img.height;
      const pa = W / H;
      if (ia > pa) {
        tex.repeat.set(pa / ia, 1);
        tex.offset.set((1 - pa / ia) / 2, 0);
      } else {
        tex.repeat.set(1, ia / pa);
        tex.offset.set(0, 1 - ia / pa);
      }
      shotMat.map = tex;
      shotMat.color.set(0xffffff);
      shotMat.needsUpdate = true;
    });
    this.group.add(shadow, frame, bar, shot);
    this.hit = shot;
  }

  setHover(on: boolean): void {
    this.hovered = on;
  }

  /** @param camDist distance from camera, so the window dissolves as we pass through */
  update(dt: number, time: number, camDist: number, visible: boolean, appear = 1): void {
    this.group.visible = visible;
    if (!visible) return;
    this.hover = damp(this.hover, this.hovered ? 1 : 0, 10, dt);
    this.group.children.forEach((c) => (c.position.y = (c.userData.y0 ??= c.position.y) + Math.sin(time * 0.9 + this.bob) * 0.05 + this.hover * 0.08));
    this.frame.color.set(0xf5f1e8).lerp(new THREE.Color(0xfff379), this.hover);
    const fade = THREE.MathUtils.smoothstep(camDist, 0.6, 3.2) * appear;
    for (const m of this.mats) m.opacity = m.userData.base * fade;
  }
}

/** The NDA stop: a window that is locked. You can see it, but not in. */
export function lockedWindow(scale: number): { group: THREE.Group; shake(): void; update(dt: number): void } {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 640;
  const x = c.getContext("2d")!;
  x.fillStyle = "#121a36";
  x.fillRect(0, 0, 1024, 640);
  const rand = rng(44);
  x.fillStyle = "rgba(245,241,232,0.18)";
  x.fillRect(48, 48, 928, 60);
  for (let row = 0; row < 11; row++) {
    let px = 48;
    while (px < 960) {
      const w = 40 + rand() * 180;
      x.fillStyle = rand() < 0.45 ? "#05070f" : "rgba(245,241,232,0.2)";
      x.fillRect(px, 140 + row * 40, Math.min(w, 976 - px), 20);
      px += w + 14;
    }
  }
  // Padlock.
  x.save();
  x.translate(512, 330);
  x.fillStyle = "rgba(10,17,36,0.85)";
  x.beginPath();
  x.arc(0, 0, 120, 0, Math.PI * 2);
  x.fill();
  x.strokeStyle = "#FFF379";
  x.lineWidth = 14;
  x.beginPath();
  x.arc(0, -22, 34, Math.PI, 0);
  x.stroke();
  x.fillStyle = "#FFF379";
  x.fillRect(-52, -22, 104, 78);
  x.fillStyle = "#121a36";
  x.beginPath();
  x.arc(0, 8, 10, 0, Math.PI * 2);
  x.fill();
  x.fillRect(-4, 8, 8, 24);
  x.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const group = new THREE.Group();
  const inner = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.1, H + BAR + 0.1), new THREE.MeshBasicMaterial({ color: 0x2a3555 }));
  frame.position.set(0, BAR / 2, -0.01);
  const doc = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: tex }));
  inner.add(frame, doc);
  group.add(inner);
  group.scale.setScalar(scale);
  let shake = 0;
  return {
    group,
    shake() {
      shake = 1;
    },
    update(dt) {
      shake = Math.max(0, shake - dt * 1.8);
      inner.position.x = Math.sin(shake * 40) * 0.12 * shake;
      inner.rotation.z = Math.sin(shake * 33) * 0.02 * shake;
    },
  };
}
