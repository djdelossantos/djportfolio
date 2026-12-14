import * as THREE from "three";
import { buildLayout, FlightPath, FLOOR_Y, KF, type Layout } from "./path";
import { Tangle, type PointerSample } from "./tangle";
import { Drone } from "./drone";
import { landingPad, redactedPanel, Station, type StationInfo } from "./stations";
import { clamp, smooth } from "./util";

const BG = 0x0a1124;

/** Blueprint floor: an anti-aliased grid that fades into the fog. */
function makeFloor(): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: new THREE.Color(0x2b4c8c) },
      uMajor: { value: new THREE.Color(0x3f6fbf) },
      uFogColor: { value: new THREE.Color(BG) },
      uCam: { value: new THREE.Vector3() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform vec3 uMajor;
      uniform vec3 uCam;
      varying vec3 vWorld;
      float grid(vec2 p, float size) {
        vec2 g = abs(fract(p / size - 0.5) - 0.5) / fwidth(p / size);
        return 1.0 - min(min(g.x, g.y), 1.0);
      }
      void main() {
        float minor = grid(vWorld.xz, 1.0);
        float major = grid(vWorld.xz, 5.0);
        float d = length(vWorld.xz - uCam.xz);
        float fade = exp(-d * 0.055);
        vec3 col = mix(uColor, uMajor, major);
        float a = max(minor * 0.35, major * 0.8) * fade;
        gl_FragColor = vec4(col, a);
      }`,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 320), mat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, FLOOR_Y, -60);
  floor.renderOrder = 0;
  return floor;
}

/** Drifting dust along the route: it is what makes the flight feel like speed. */
function makeDust(count: number): THREE.Points {
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 34;
    pos[i * 3 + 1] = FLOOR_Y + Math.random() * 14;
    pos[i * 3 + 2] = 14 - Math.random() * 150;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xc9d6ff,
    size: 0.045,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    sizeAttenuation: true,
  });
  return new THREE.Points(geo, mat);
}

export class FlightScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly camera: THREE.PerspectiveCamera;
  readonly scene = new THREE.Scene();
  readonly layout: Layout;
  readonly path: FlightPath;
  readonly tangle: Tangle;
  readonly drone = new Drone();
  readonly stations: Station[] = [];
  private floor: THREE.Mesh;
  private pad: ReturnType<typeof landingPad>;
  private raycaster = new THREE.Raycaster();
  private tmp = new THREE.Vector3();
  private tmp2 = new THREE.Vector3();
  private tmp3 = new THREE.Vector3();
  private camPos = new THREE.Vector3();
  private camLook = new THREE.Vector3();
  private plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  private sway = new THREE.Vector2();

  constructor(canvas: HTMLCanvasElement, infos: StationInfo[], mobile: boolean) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
    this.renderer.setClearColor(BG, 1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.camera = new THREE.PerspectiveCamera(mobile ? 55 : 42, 1, 0.1, 220);
    this.scene.fog = new THREE.FogExp2(BG, mobile ? 0.03 : 0.026);

    this.layout = buildLayout(mobile);
    this.path = new FlightPath(this.layout);

    // Light for the drone (everything else is unlit, on purpose: flat, graphic).
    this.scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x1a2140, 1.6));
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(3, 6, 5);
    this.scene.add(key);

    this.floor = makeFloor();
    this.scene.add(this.floor);
    this.scene.add(makeDust(mobile ? 900 : 1800));

    this.tangle = new Tangle(mobile ? 1300 : 2400);
    this.tangle.place(this.layout.tangle, this.layout.tangleScale);
    this.scene.add(this.tangle.object);

    this.drone.group.position.copy(this.layout.droneHome);
    this.drone.group.scale.setScalar(mobile ? 0.62 : 0.78);
    this.scene.add(this.drone.group, this.drone.beam);

    const loader = new THREE.TextureLoader();
    infos.forEach((info, i) => {
      const at = this.layout.stations[i]!;
      const st = new Station(info, i, at, this.layout.cam[KF.station0 + i]!, mobile, loader);
      this.stations.push(st);
      this.scene.add(st.group);
    });

    const nda = redactedPanel(mobile);
    nda.position.copy(this.layout.nda);
    nda.lookAt(this.layout.cam[KF.nda]!.x, this.layout.nda.y, this.layout.cam[KF.nda]!.z);
    this.scene.add(nda);

    this.pad = landingPad();
    this.pad.group.position.copy(this.layout.pad);
    this.scene.add(this.pad.group);

    this.plane.constant = -this.layout.tangle.z;
  }

  resize(w: number, h: number, dpr: number): void {
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.tangle.setResolution(w * dpr, h * dpr);
  }

  /** Pointer in NDC projected onto the tangle's plane. */
  pointerToPlane(ndc: THREE.Vector2, out: THREE.Vector3): THREE.Vector3 | null {
    this.raycaster.setFromCamera(ndc, this.camera);
    return this.raycaster.ray.intersectPlane(this.plane, out);
  }

  /** Case-study panel under the pointer, if any. */
  pick(ndc: THREE.Vector2, u: number): Station | null {
    this.raycaster.setFromCamera(ndc, this.camera);
    for (let i = 0; i < this.stations.length; i++) {
      if (Math.abs(u - (KF.station0 + i)) > 0.45) continue;
      const st = this.stations[i]!;
      if (this.raycaster.intersectObject(st.hit, false).length) return st;
    }
    return null;
  }

  /**
   * One frame.
   * @param u fractional keyframe index from scroll
   * @param pointer hero comb input, NDC pointer for the drone's gaze
   */
  frame(dt: number, time: number, u: number, pointer: PointerSample | null, ndc: THREE.Vector2 | null): void {
    const L = this.layout;

    // Camera: on the path, with a little hand-held drift so stops never freeze.
    this.path.cam(u, this.camPos);
    this.path.look(u, this.camLook);
    const tx = ndc && u < 1.2 ? ndc.x : 0;
    const ty = ndc && u < 1.2 ? ndc.y : 0;
    this.sway.x += (tx - this.sway.x) * Math.min(1, dt * 2);
    this.sway.y += (ty - this.sway.y) * Math.min(1, dt * 2);
    // Mobile panels sit on the flight line, so duck under each one between stops.
    if (L.mobile && u > KF.station0 && u < KF.nda) {
      const hop = Math.sin(Math.PI * (u % 1));
      this.camPos.y -= hop * 1.9;
      this.camLook.y -= hop * 1.0;
    }
    this.camera.position.copy(this.camPos);
    this.camera.position.x += Math.sin(time * 0.31) * 0.06 + this.sway.x * 0.35;
    this.camera.position.y += Math.sin(time * 0.43) * 0.05 + this.sway.y * 0.2;
    this.camera.lookAt(this.camLook);
    (this.floor.material as THREE.ShaderMaterial).uniforms.uCam!.value.copy(this.camera.position);

    // Tangle: mess in the hero, wireframe by the time the intro settles.
    const order = smooth(0.12, 0.92, u);
    this.tangle.object.visible = u < KF.work + 0.4;
    if (this.tangle.object.visible) this.tangle.update(dt, time, order, u < 0.5 ? pointer : null);

    // Drone.
    const fly = smooth(1.25, 2.1, u); // hero/intro -> flight
    const land = smooth(KF.nda + 0.35, KF.contact, u);
    const heroScale = L.mobile ? 0.62 : 0.78;
    const flyScale = L.mobile ? 0.36 : 0.42;
    this.drone.group.scale.setScalar(heroScale + (flyScale - heroScale) * fly);
    const target = this.tmp;
    const face = this.tmp2;
    const look = this.tmp3;
    if (fly < 1) {
      // Hero: hover near home, drift toward the cursor, watch it.
      const p = pointer?.world;
      // Hero: near the tangle. Intro: perched on the finished screen.
      const perch = smooth(0.25, 0.95, u);
      target.copy(L.droneHome).lerp(L.dronePerch, perch);
      if (ndc && perch < 1) {
        target.x += ndc.x * (L.mobile ? 0.5 : 0.9) * (1 - perch);
        target.y += ndc.y * 0.45 * (1 - perch);
      }
      if (p) look.copy(p);
      else look.set(this.camera.position.x, this.camera.position.y, this.camera.position.z);
      face.set(look.x - target.x, 0, look.z - target.z).lerp(this.tmp.clone().set(0, 0, 1), 0.6);
    }
    if (fly > 0) {
      // Flight: a little ahead of the camera, toward what the camera looks at.
      const dir = new THREE.Vector3().subVectors(this.camLook, this.camPos).normalize();
      const ahead = new THREE.Vector3().copy(this.camPos).addScaledVector(dir, L.mobile ? 4.6 : 4.4);
      ahead.y -= L.mobile ? 1.15 : 1.0;
      const padTarget = new THREE.Vector3(L.pad.x, L.pad.y + 0.22, L.pad.z);
      ahead.lerp(padTarget, land);
      if (fly >= 1) target.copy(ahead);
      else target.lerp(ahead, fly);
      const lf = new THREE.Vector3().copy(this.camLook);
      if (fly >= 1) look.copy(lf);
      else look.lerp(lf, fly);
      const fdir = new THREE.Vector3(dir.x, 0, dir.z);
      if (fly >= 1) face.copy(fdir);
      else face.lerp(fdir, fly);
    }
    // Light the subject at each stop.
    let beam = 0;
    for (let i = 0; i < 4; i++) beam = Math.max(beam, 1 - smooth(0.12, 0.42, Math.abs(u - (KF.station0 + i))));
    beam = Math.max(beam, 1 - smooth(0.12, 0.42, Math.abs(u - KF.nda)));
    const rotor = 1 - land * 0.92;
    this.drone.update(dt, time, target, face, look, beam * (1 - land), rotor, fly > 0 && fly < 1 ? 2.4 : 3.6);

    // Stations.
    this.stations.forEach((st, i) => {
      const k = KF.station0 + i;
      const arrive = smooth(k - 0.75, k - 0.05, u);
      const near = clamp(1 - Math.abs(u - k) / 1.6);
      st.update(dt, time, arrive, near);
    });

    this.pad.update(time, smooth(KF.voices, KF.contact, u));

    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    this.tangle.dispose();
    this.drone.dispose();
    this.renderer.dispose();
  }
}
