import * as THREE from "three";

/**
 * The journey, as camera keyframes.
 *
 * `u` is a fractional section index driven by scroll (0 = hello ... 9 =
 * contact). Each section has a keyframe at its whole number, and some flights
 * between sections pass through extra "via" points: that is how the camera
 * flies into the portrait, and then through each project window into the next.
 *
 *   outside        inside DJ's head                                   outside
 *   0 hello -> 1 about -> 2 work -> 3..6 projects -> 7 nda -> 8 voices -> 9 contact
 */
export const S = {
  hello: 0,
  about: 1,
  work: 2,
  first: 3, // first project window; 3..6
  nda: 7,
  voices: 8,
  contact: 9,
} as const;

export interface Layout {
  mobile: boolean;
  /** Where the portrait stands at the start, and where it re-forms at the end. */
  portraitStart: THREE.Vector3;
  portraitEnd: THREE.Vector3;
  portraitScale: number;
  /** Scale when it re-forms at the contact section (smaller, to clear the copy). */
  portraitEndScale: number;
  /** Desktop experiment: just a huge head, no body. Set false to bring the body back. */
  headOnly: boolean;
  windows: THREE.Vector3[];
  nda: THREE.Vector3;
  keys: { u: number; cam: THREE.Vector3; look: THREE.Vector3 }[];
}

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export function buildLayout(mobile: boolean): Layout {
  const keys: Layout["keys"] = [];
  const key = (u: number, cam: THREE.Vector3, look: THREE.Vector3) => keys.push({ u, cam, look });

  if (!mobile) {
    // A huge head on the right, partly off the edge of the screen.
    const P0 = v(3.25, 0.2, 0);
    // At the contact section the head sits centred in the space right of the copy.
    const PE = v(2.5, 0.55, -190);
    const windows = [v(-2.5, 0.35, -40), v(2.5, 0.35, -64), v(-2.5, 0.35, -88), v(2.5, 0.35, -112)];
    const nda = v(0, 0.35, -138);

    key(S.hello, v(0.2, 0, 10.5), v(0.2, 0, 0));
    // Into the head: straight at the face, then through it.
    key(0.55, v(2.4, 0.35, 3.2), v(2.7, 0.3, -6));
    key(S.about, v(2.0, 0.4, -9), v(0.8, 0.3, -30));
    // From a little above and to the left, so Invoisure peeks out behind
    // Hey Uli: the first view of the work already says there is more than one.
    key(S.work, v(-2.75, 2.5, -22), v(-5.68, 0.27, -40));
    windows.forEach((w, i) => {
      const k = S.first + i;
      // Hold: window in one half of the frame, card in the other.
      key(k, v(-w.x * 0.2, 0.5, w.z + 11), v(w.x * 0.32, 0.35, w.z));
      // Then fly past it on the far side, so the window slides out toward its
      // own edge of the screen as it gets close, instead of filling the view.
      const next = windows[i + 1] ?? nda;
      key(k + 0.55, v(-w.x * 1.15, 0.5, w.z - 0.5), v(next.x * 0.5, 0.35, next.z));
    });
    key(S.nda, v(0, 0.5, nda.z + 8.5), v(0, -0.1, nda.z));
    // The NDA window is locked, so we go over it instead of through.
    key(7.55, v(0, 4.2, nda.z - 0.5), v(0, 0.5, nda.z - 20));
    key(S.voices, v(0, 2.2, -158), v(0, 0.8, -175));
    key(S.contact, v(0.2, 0, PE.z + 10.5), v(0.2, 0, PE.z));
    return { mobile, portraitStart: P0, portraitEnd: PE, portraitScale: 1.7, portraitEndScale: 1.4, headOnly: true, windows, nda, keys };
  }

  // Phone: one column. The head (on its own, as on desktop) fills the top
  // half, the copy sits in the bottom half.
  const P0 = v(0, 2.6, 0);
  const PE = v(0, 2.6, -190);
  const windows = [v(0, 1.4, -40), v(0, 1.4, -64), v(0, 1.4, -88), v(0, 1.4, -112)];
  const nda = v(0, 1.4, -138);
  key(S.hello, v(0, 0.2, 11), v(0, 0.2, 0));
  key(0.55, v(0, 2.2, 3.4), v(0, 2.2, -6));
  key(S.about, v(0, 0.6, -9), v(0, 0.2, -30));
  // Hey Uli fills the space above the "Case Studies" card, with Invoisure
  // peeking out behind its top right corner.
  key(S.work, v(1.5, 2.75, -29.5), v(-2.86, -7.76, -60));
  windows.forEach((w, i) => {
    const k = S.first + i;
    key(k, v(0, 0.2, w.z + 10.5), v(0, -1.0, w.z));
    // Pass on the right, so the window slides out to the left.
    const next = windows[i + 1] ?? nda;
    key(k + 0.55, v(2.7, 0.6, w.z - 0.5), v(0, 0.3, next.z));
  });
  key(S.nda, v(0, 0.2, nda.z + 10.5), v(0, -0.6, nda.z));
  key(7.55, v(0, 5, nda.z - 0.5), v(0, 1, nda.z - 20));
  key(S.voices, v(0, 2.2, -158), v(0, 0.8, -175));
  key(S.contact, v(0, 0.2, PE.z + 11), v(0, 0.2, PE.z));
  return { mobile, portraitStart: P0, portraitEnd: PE, portraitScale: 1.38, portraitEndScale: 1.38, headOnly: true, windows, nda, keys };
}

/** Smooth camera curve through the keyframes, addressed by section index u. */
export class Path {
  private cam: THREE.CatmullRomCurve3;
  private look: THREE.CatmullRomCurve3;
  private us: number[];

  constructor(layout: Layout) {
    const keys = [...layout.keys].sort((a, b) => a.u - b.u);
    this.us = keys.map((k) => k.u);
    this.cam = new THREE.CatmullRomCurve3(
      keys.map((k) => k.cam),
      false,
      "centripetal",
    );
    this.look = new THREE.CatmullRomCurve3(
      keys.map((k) => k.look),
      false,
      "centripetal",
    );
  }

  /** Section index -> curve parameter, piecewise linear over the key list. */
  private t(u: number): number {
    const us = this.us;
    const n = us.length;
    if (u <= us[0]!) return 0;
    if (u >= us[n - 1]!) return 1;
    let i = 0;
    while (i < n - 2 && u > us[i + 1]!) i++;
    const f = (u - us[i]!) / (us[i + 1]! - us[i]!);
    return (i + f) / (n - 1);
  }

  at(u: number, cam: THREE.Vector3, look: THREE.Vector3): void {
    const t = this.t(u);
    this.cam.getPoint(t, cam);
    this.look.getPoint(t, look);
  }
}
