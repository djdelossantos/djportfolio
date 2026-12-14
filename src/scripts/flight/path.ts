import * as THREE from "three";

/**
 * The flight plan: one camera keyframe per page section, in page order.
 *
 * Index matters. main.ts maps scroll position to a fractional keyframe index
 * `u` (0 = hero, 1 = intro, ... 9 = contact), and every animation in the scene
 * keys off that same number, so section k and keyframe k always line up.
 */
export const KF = {
  hero: 0,
  intro: 1,
  work: 2,
  station0: 3, // Hey Uli
  station1: 4, // Invoisure
  station2: 5, // CapChainX
  station3: 6, // Free MusicTribe
  nda: 7,
  voices: 8,
  contact: 9,
} as const;

export const FLOOR_Y = -2;

export interface Layout {
  mobile: boolean;
  /** Centre of the tangle / wireframe screen. */
  tangle: THREE.Vector3;
  /** Scale of the tangle and the screen it resolves into. */
  tangleScale: number;
  /** Where the drone idles in the hero, before the cursor pulls it about. */
  droneHome: THREE.Vector3;
  /** Where it perches once the tangle has become a screen. */
  dronePerch: THREE.Vector3;
  stations: THREE.Vector3[];
  nda: THREE.Vector3;
  pad: THREE.Vector3;
  cam: THREE.Vector3[];
  look: THREE.Vector3[];
}

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export function buildLayout(mobile: boolean): Layout {
  const pad = v(0, FLOOR_Y, -122);

  if (!mobile) {
    // Desktop: copy sits on the left, so the scene leans right; case panels
    // alternate sides and the HTML card takes the other half of the screen.
    const tangle = v(3.05, 0.15, 0);
    const stations = [v(-4.3, 0.7, -24), v(4.3, 0.7, -42), v(-4.3, 0.7, -60), v(4.3, 0.7, -78)];
    const nda = v(0, 0.9, -94);
    const cam: THREE.Vector3[] = [];
    const look: THREE.Vector3[] = [];
    cam[KF.hero] = v(0.9, 0.25, 9.5);
    look[KF.hero] = v(0.9, 0.05, 0);
    // Pull back so the finished screen sits whole in the right half.
    cam[KF.intro] = v(-0.3, 0.2, 10.2);
    look[KF.intro] = v(-0.3, 0.1, 0);
    cam[KF.work] = v(2.2, 0.6, -5);
    look[KF.work] = v(-6.5, 0.4, -24);
    stations.forEach((s, i) => {
      const side = Math.sign(s.x); // -1 panel on the left, +1 on the right
      cam[KF.station0 + i] = v(-side * 0.9, 1.1, s.z + 10.6);
      // Aim past the panel toward the middle so it sits in its own half of
      // the frame, leaving the other half for the HTML card.
      look[KF.station0 + i] = v(s.x * 0.12, 0.75, s.z);
    });
    cam[KF.nda] = v(0, 1.0, nda.z + 7.4);
    look[KF.nda] = v(0, 0.55, nda.z);
    cam[KF.voices] = v(0, 9.5, -100);
    look[KF.voices] = v(0, 0, -121);
    cam[KF.contact] = v(0, 2.8, pad.z + 11);
    look[KF.contact] = v(-4.6, -0.9, pad.z);
    return { mobile, tangle, tangleScale: 1, droneHome: v(3.9, 1.95, 1.2), dronePerch: v(4.25, 1.95, 0.5), stations, nda, pad, cam, look };
  }

  // Mobile: one column. The scene sits in the top half, copy in the bottom.
  const tangle = v(0, 2.6, 0);
  const stations = [v(0, 1.5, -24), v(0, 1.5, -42), v(0, 1.5, -60), v(0, 1.5, -78)];
  const nda = v(0, 1.4, -94);
  const cam: THREE.Vector3[] = [];
  const look: THREE.Vector3[] = [];
  cam[KF.hero] = v(0, 0.2, 11.5);
  look[KF.hero] = v(0, 0.1, 0);
  cam[KF.intro] = v(0, 0.4, 10.5);
  look[KF.intro] = v(0, -0.4, 0);
  cam[KF.work] = v(0, 0.8, -5);
  look[KF.work] = v(0, 0.4, -22);
  stations.forEach((s, i) => {
    const sway = i % 2 === 0 ? -0.6 : 0.6;
    cam[KF.station0 + i] = v(sway, 0.7, s.z + 9.5);
    look[KF.station0 + i] = v(0, -0.6, s.z);
  });
  cam[KF.nda] = v(0, 0.6, nda.z + 9);
  look[KF.nda] = v(0, -0.6, nda.z);
  cam[KF.voices] = v(0, 10, -98);
  look[KF.voices] = v(0, 0, -121);
  cam[KF.contact] = v(0, 3.2, pad.z + 12);
  look[KF.contact] = v(0, -3.6, pad.z);
  return { mobile, tangle, tangleScale: 0.74, droneHome: v(1.4, 3.6, 2.8), dronePerch: v(1.55, 3.75, 0.6), stations, nda, pad, cam, look };
}

/** Smooth curves through the keyframes, sampled by fractional index. */
export class FlightPath {
  private camCurve: THREE.CatmullRomCurve3;
  private lookCurve: THREE.CatmullRomCurve3;
  readonly count: number;

  constructor(layout: Layout) {
    this.count = layout.cam.length;
    this.camCurve = new THREE.CatmullRomCurve3(layout.cam, false, "centripetal", 0.5);
    this.lookCurve = new THREE.CatmullRomCurve3(layout.look, false, "centripetal", 0.5);
  }

  private t(u: number): number {
    return Math.min(1, Math.max(0, u / (this.count - 1)));
  }

  cam(u: number, out: THREE.Vector3): THREE.Vector3 {
    return this.camCurve.getPoint(this.t(u), out);
  }

  look(u: number, out: THREE.Vector3): THREE.Vector3 {
    return this.lookCurve.getPoint(this.t(u), out);
  }
}
