import * as THREE from "three";
import { clamp, damp, rng, smooth } from "./util";

/**
 * One stop per case study: the real product screen on a floating panel, plus a
 * small kinetic sculpture of that project's core problem. Each sculpture plays
 * out as you arrive (`arrive` runs 0 to 1 on the approach), so the story of the
 * project is told in motion before the card is read:
 *
 *  - Hey Uli: questions flow into the assistant, most are resolved, a few
 *    escalate to a person. (Fewer tickets reaching agents.)
 *  - Invoisure: scattered tools fall into one aligned, branded stack.
 *  - CapChainX: blocks in a chain are checked and locked one by one.
 *  - Free MusicTribe: strangers become a network as trust links light up.
 */

const CREAM = new THREE.Color(0xf5f1e8);
const BLUE = new THREE.Color(0x3ea0ec);
const YELLOW = new THREE.Color(0xfff379);
const DIM = new THREE.Color(0x5f6a86);

export interface StationInfo {
  slug: string;
  title: string;
  src: string;
  href: string;
}

interface Sculpture {
  group: THREE.Group;
  update(dt: number, time: number, arrive: number): void;
}

const PANEL_W = 5.6;
const PANEL_H = 3.5;

export class Station {
  readonly group = new THREE.Group();
  readonly hit: THREE.Mesh;
  readonly href: string;
  private panel = new THREE.Group();
  private sculpture: Sculpture;
  private hover = 0;
  private hovered = false;
  private frameMat: THREE.MeshBasicMaterial;

  constructor(info: StationInfo, index: number, at: THREE.Vector3, faceFrom: THREE.Vector3, mobile: boolean, loader: THREE.TextureLoader) {
    this.href = info.href;
    this.group.position.copy(at);

    const scale = mobile ? 0.62 : 1;
    this.panel.scale.setScalar(scale);
    this.group.add(this.panel);

    // Frame, then the screenshot, cover-fitted to the panel.
    this.frameMat = new THREE.MeshBasicMaterial({ color: 0xf5f1e8 });
    const frame = new THREE.Mesh(new THREE.PlaneGeometry(PANEL_W + 0.12, PANEL_H + 0.12), this.frameMat);
    frame.position.z = -0.01;
    const shotMat = new THREE.MeshBasicMaterial({ color: 0x223055 });
    const shot = new THREE.Mesh(new THREE.PlaneGeometry(PANEL_W, PANEL_H), shotMat);
    loader.load(info.src, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      const img = tex.image as { width: number; height: number };
      const imgAr = img.width / img.height;
      const panelAr = PANEL_W / PANEL_H;
      if (imgAr > panelAr) {
        tex.repeat.set(panelAr / imgAr, 1);
        tex.offset.set((1 - panelAr / imgAr) / 2, 0);
      } else {
        tex.repeat.set(1, imgAr / panelAr);
        tex.offset.set(0, 1 - imgAr / panelAr); // keep the top of the screen
      }
      shotMat.map = tex;
      shotMat.color.set(0xffffff);
      shotMat.needsUpdate = true;
    });
    // A shadow card behind, for depth.
    const back = new THREE.Mesh(
      new THREE.PlaneGeometry(PANEL_W + 0.12, PANEL_H + 0.12),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 }),
    );
    back.position.set(0.18, -0.2, -0.25);
    this.panel.add(back, frame, shot);
    this.hit = shot;

    // Face the camera's resting point for this stop.
    this.group.lookAt(faceFrom.x, at.y, faceFrom.z);

    // Sculpture sits off the panel's outer edge, slightly toward the viewer.
    const builders = [messagesSculpture, stackSculpture, chainSculpture, trustSculpture];
    this.sculpture = builders[index % 4]!();
    const outward = Math.sign(at.x) || 1;
    if (mobile) {
      this.sculpture.group.position.set(0, (PANEL_H / 2) * scale + 0.75, 0.4);
      this.sculpture.group.scale.setScalar(0.48);
    } else {
      // Above the panel, a little toward the viewer.
      this.sculpture.group.position.set(outward * 0.4, (PANEL_H / 2) * scale + 0.8, 0.6);
      this.sculpture.group.scale.setScalar(0.6);
    }
    this.group.add(this.sculpture.group);
  }

  setHover(on: boolean): void {
    this.hovered = on;
  }

  update(dt: number, time: number, arrive: number, near: number): void {
    // Gentle float, stronger lift on hover.
    this.hover = damp(this.hover, this.hovered ? 1 : 0, 10, dt);
    this.panel.position.y = Math.sin(time * 0.9 + this.group.position.z) * 0.06 + this.hover * 0.08;
    this.panel.rotation.z = Math.sin(time * 0.6 + this.group.position.z * 0.3) * 0.006;
    this.frameMat.color.copy(CREAM).lerp(YELLOW, this.hover * 0.85);
    this.group.visible = near > 0;
    if (this.group.visible) this.sculpture.update(dt, time, arrive);
  }
}

/* ------------------------------------------------------------------------ */

function messagesSculpture(): Sculpture {
  const group = new THREE.Group();
  const N = 46;
  const rand = rng(11);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.5, 0.035, 12, 48),
    new THREE.MeshBasicMaterial({ color: BLUE }),
  );
  ring.rotation.y = Math.PI / 2;
  const agent = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), new THREE.MeshBasicMaterial({ color: YELLOW }));
  agent.position.set(1.5, -0.05, 0);
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshBasicMaterial(), N);
  const starts: THREE.Vector3[] = [];
  const ends: THREE.Vector3[] = [];
  const escalate: boolean[] = [];
  const phase: number[] = [];
  for (let i = 0; i < N; i++) {
    starts.push(new THREE.Vector3(-2.2 - rand() * 0.8, (rand() - 0.5) * 2.2, (rand() - 0.5) * 1.6));
    const esc = i % 7 === 0; // about one in seven reaches a person
    escalate.push(esc);
    ends.push(esc ? agent.position.clone() : new THREE.Vector3(0.3 + rand() * 0.9, 0.9 + rand() * 1.1, (rand() - 0.5) * 1.4));
    phase.push(rand());
  }
  group.add(ring, agent, dots);
  const m = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const c = new THREE.Color();
  const sc = new THREE.Vector3();
  const q = new THREE.Quaternion();
  return {
    group,
    update(_dt, time, arrive) {
      for (let i = 0; i < N; i++) {
        const t = (time * 0.16 + phase[i]!) % 1;
        if (t < 0.6) {
          const f = smooth(0, 1, t / 0.6);
          p.copy(starts[i]!).lerp(ring.position, f);
          c.copy(DIM).lerp(CREAM, f);
        } else {
          const f = smooth(0, 1, (t - 0.6) / 0.4);
          p.copy(ring.position).lerp(ends[i]!, f);
          c.copy(CREAM).lerp(escalate[i] ? YELLOW : BLUE, Math.min(1, f * 2));
        }
        const fade = smooth(0, 0.08, t) * (1 - smooth(0.9, 1, t)) * arrive;
        sc.setScalar(Math.max(0.001, fade));
        m.compose(p, q, sc);
        dots.setMatrixAt(i, m);
        dots.setColorAt(i, c);
      }
      dots.instanceMatrix.needsUpdate = true;
      if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
      ring.scale.setScalar(0.6 + 0.4 * arrive);
      agent.scale.setScalar(Math.max(0.001, arrive));
      agent.rotation.set(time * 0.4, time * 0.6, 0);
    },
  };
}

function stackSculpture(): Sculpture {
  const group = new THREE.Group();
  const rand = rng(22);
  const cards: { mesh: THREE.Group; from: THREE.Vector3; rot: THREE.Euler; to: THREE.Vector3 }[] = [];
  const W = 1.5;
  const H = 1.0;
  const edges = new THREE.EdgesGeometry(new THREE.PlaneGeometry(W, H));
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group();
    const fill = new THREE.Mesh(
      new THREE.PlaneGeometry(W, H),
      new THREE.MeshBasicMaterial({ color: 0x14204a, transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
    );
    const line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: CREAM }));
    // Content lines on each card.
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.86, 0.12), new THREE.MeshBasicMaterial({ color: i === 4 ? BLUE : DIM }));
    bar.position.set(0, H / 2 - 0.16, 0.002);
    const l1 = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.5, 0.04), new THREE.MeshBasicMaterial({ color: DIM }));
    l1.position.set(-W * 0.18, 0.02, 0.002);
    const l2 = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.35, 0.04), new THREE.MeshBasicMaterial({ color: DIM }));
    l2.position.set(-W * 0.255, -0.12, 0.002);
    g.add(fill, line, bar, l1, l2);
    const from = new THREE.Vector3((rand() - 0.5) * 3.2, (rand() - 0.5) * 2.4, (rand() - 0.5) * 1.6);
    const rot = new THREE.Euler((rand() - 0.5) * 1.2, (rand() - 0.5) * 1.4, (rand() - 0.5) * 1.0);
    const to = new THREE.Vector3(i * 0.06, i * 0.06, i * 0.08);
    cards.push({ mesh: g, from, rot, to });
    group.add(g);
  }
  const q0 = new THREE.Quaternion();
  const q1 = new THREE.Quaternion();
  return {
    group,
    update(_dt, time, arrive) {
      cards.forEach((c, i) => {
        const f = smooth(0.15 + i * 0.08, 0.75 + i * 0.05, arrive);
        const drift = (1 - f) * 0.12;
        c.mesh.position.copy(c.from).lerp(c.to, f);
        c.mesh.position.y += Math.sin(time * 1.1 + i) * drift;
        q0.setFromEuler(new THREE.Euler(c.rot.x + Math.sin(time * 0.5 + i) * 0.1, c.rot.y, c.rot.z));
        q1.identity();
        c.mesh.quaternion.copy(q0).slerp(q1, f);
      });
    },
  };
}

function chainSculpture(): Sculpture {
  const group = new THREE.Group();
  const N = 6;
  const s = 0.46;
  const boxEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(s, s, s));
  const blocks: { g: THREE.Group; fill: THREE.Mesh; line: THREE.LineSegments; lock: THREE.Mesh }[] = [];
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < N; i++) {
    const a = (i / (N - 1) - 0.5) * 2.4;
    const p = new THREE.Vector3(Math.sin(a) * 1.7, Math.cos(a * 1.3) * 0.5 - 0.2, -Math.cos(a) * 0.8 + 0.6);
    pts.push(p);
    const g = new THREE.Group();
    g.position.copy(p);
    const fill = new THREE.Mesh(
      new THREE.BoxGeometry(s * 0.9, s * 0.9, s * 0.9),
      new THREE.MeshBasicMaterial({ color: BLUE, transparent: true, opacity: 0 }),
    );
    const line = new THREE.LineSegments(boxEdges, new THREE.LineBasicMaterial({ color: DIM }));
    const lock = new THREE.Mesh(
      new THREE.TorusGeometry(0.09, 0.022, 8, 20, Math.PI),
      new THREE.MeshBasicMaterial({ color: YELLOW }),
    );
    lock.position.y = s / 2 + 0.06;
    g.add(fill, line, lock);
    blocks.push({ g, fill, line, lock });
    group.add(g);
  }
  const linkGeo = new THREE.BufferGeometry().setFromPoints(pts);
  const link = new THREE.Line(linkGeo, new THREE.LineBasicMaterial({ color: DIM }));
  group.add(link);
  return {
    group,
    update(_dt, time, arrive) {
      blocks.forEach((b, i) => {
        const v = smooth(0.1 + i * 0.12, 0.2 + i * 0.12, arrive);
        (b.fill.material as THREE.MeshBasicMaterial).opacity = 0.75 * v;
        (b.line.material as THREE.LineBasicMaterial).color.copy(DIM).lerp(CREAM, v);
        b.lock.scale.setScalar(Math.max(0.001, v));
        b.g.rotation.y = time * 0.3 + i * 0.4;
        b.g.position.y = pts[i]!.y + Math.sin(time * 1.2 + i * 0.8) * 0.05;
      });
      (link.material as THREE.LineBasicMaterial).color.copy(DIM).lerp(BLUE, smooth(0.7, 0.9, arrive));
      group.rotation.y = Math.sin(time * 0.25) * 0.2;
    },
  };
}

function trustSculpture(): Sculpture {
  const group = new THREE.Group();
  const N = 26;
  const rand = rng(33);
  const nodes: THREE.Vector3[] = [];
  for (let i = 0; i < N; i++) {
    const u = rand() * 2 - 1;
    const th = rand() * Math.PI * 2;
    const r = 1.1 + rand() * 0.45;
    const s = Math.sqrt(1 - u * u);
    nodes.push(new THREE.Vector3(Math.cos(th) * s * r * 1.3, u * r, Math.sin(th) * s * r));
  }
  // Each node links to its two nearest neighbours.
  const pairs: [number, number][] = [];
  for (let i = 0; i < N; i++) {
    const d = nodes
      .map((n, j) => ({ j, d: j === i ? Infinity : n.distanceTo(nodes[i]!) }))
      .sort((a, b) => a.d - b.d);
    for (const { j } of d.slice(0, 2)) if (!pairs.some(([a, b]) => (a === j && b === i) || (a === i && b === j))) pairs.push([i, j]);
  }
  const linePos = new Float32Array(pairs.length * 6);
  pairs.forEach(([a, b], k) => {
    linePos.set([nodes[a]!.x, nodes[a]!.y, nodes[a]!.z, nodes[b]!.x, nodes[b]!.y, nodes[b]!.z], k * 6);
  });
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute("position", new THREE.BufferAttribute(linePos, 3));
  lineGeo.setDrawRange(0, 0);
  const lines = new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: BLUE, transparent: true, opacity: 0.9 }));
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshBasicMaterial(), N);
  const halos = new THREE.InstancedMesh(new THREE.TorusGeometry(0.13, 0.015, 6, 24), new THREE.MeshBasicMaterial({ color: YELLOW }), N);
  const verified = nodes.map((_, i) => i % 5 !== 0); // most, never all
  group.add(lines, dots, halos);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const sv = new THREE.Vector3();
  const c = new THREE.Color();
  return {
    group,
    update(_dt, time, arrive) {
      const shown = Math.floor(pairs.length * smooth(0.15, 0.9, arrive));
      lineGeo.setDrawRange(0, shown * 2);
      for (let i = 0; i < N; i++) {
        const v = verified[i]! ? smooth(0.3 + (i / N) * 0.5, 0.4 + (i / N) * 0.5, arrive) : 0;
        c.copy(DIM).lerp(CREAM, clamp(arrive * 1.5));
        dots.setColorAt(i, c);
        m.compose(nodes[i]!, q, sv.setScalar(1));
        dots.setMatrixAt(i, m);
        m.compose(nodes[i]!, q, sv.setScalar(Math.max(0.001, v)));
        halos.setMatrixAt(i, m);
      }
      dots.instanceMatrix.needsUpdate = true;
      if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
      halos.instanceMatrix.needsUpdate = true;
      group.rotation.y = time * 0.12;
    },
  };
}

/* ------------------------------------------------------------------------ */

/** The NDA stop: a document you can see exists, but cannot read. */
export function redactedPanel(mobile: boolean): THREE.Group {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 640;
  const x = c.getContext("2d")!;
  x.fillStyle = "#121a36";
  x.fillRect(0, 0, c.width, c.height);
  const rand = rng(44);
  x.fillStyle = "rgba(245,241,232,0.18)";
  x.fillRect(48, 48, 928, 64);
  for (let row = 0; row < 11; row++) {
    const y = 150 + row * 40;
    let px = 48;
    while (px < 960) {
      const w = 40 + rand() * 180;
      x.fillStyle = rand() < 0.45 ? "#05070f" : "rgba(245,241,232,0.22)";
      x.fillRect(px, y, Math.min(w, 976 - px), 20);
      px += w + 14;
    }
  }
  x.save();
  x.translate(700, 470);
  x.rotate(-0.12);
  x.strokeStyle = "#FFF379";
  x.lineWidth = 6;
  x.strokeRect(-150, -44, 300, 88);
  x.fillStyle = "#FFF379";
  x.font = "bold 54px 'Roboto Slab', Georgia, serif";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText("UNDER NDA", 0, 4);
  x.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.PlaneGeometry(PANEL_W + 0.12, PANEL_H + 0.12), new THREE.MeshBasicMaterial({ color: 0x2a3555 }));
  frame.position.z = -0.01;
  const doc = new THREE.Mesh(new THREE.PlaneGeometry(PANEL_W, PANEL_H), new THREE.MeshBasicMaterial({ map: tex }));
  g.add(frame, doc);
  g.scale.setScalar(mobile ? 0.62 : 1);
  return g;
}

/** Landing pad at the end of the flight. */
export function landingPad(): { group: THREE.Group; update(time: number, on: number): void } {
  const group = new THREE.Group();
  const ringMat = new THREE.MeshBasicMaterial({ color: YELLOW, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.36, 64), ringMat);
  const inner = new THREE.Mesh(
    new THREE.RingGeometry(0.0, 1.2, 64),
    new THREE.MeshBasicMaterial({ color: 0x17224a, transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
  );
  const pulseMat = new THREE.MeshBasicMaterial({ color: BLUE, transparent: true, opacity: 0.5, side: THREE.DoubleSide });
  const pulse = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.05, 64), pulseMat);
  const barMat = new THREE.MeshBasicMaterial({ color: CREAM, side: THREE.DoubleSide });
  const b1 = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 1.3), barMat);
  const b2 = b1.clone();
  b1.position.x = -0.38;
  b2.position.x = 0.38;
  const b3 = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.16), barMat);
  for (const m of [ring, inner, pulse, b1, b2, b3]) {
    m.rotation.x = -Math.PI / 2;
    group.add(m);
  }
  inner.position.y = 0.001;
  for (const m of [b1, b2, b3, ring]) m.position.y = 0.004;
  pulse.position.y = 0.003;
  return {
    group,
    update(time, on) {
      const t = (time * 0.6) % 1;
      pulse.scale.setScalar(1 + t * 1.6);
      pulseMat.opacity = (1 - t) * 0.55 * on;
      ringMat.opacity = 0.35 + 0.6 * on;
    },
  };
}
