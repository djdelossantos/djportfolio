/**
 * A sculpted head for the dot avatar.
 *
 * The artwork is flat, so its depth is modelled here by hand, from landmarks
 * measured on public/assets/portrait-dots.png. Coordinates are (u, v): 0..1
 * across the artwork's width and down its height.
 *
 *   face midline u 0.60    eyes (0.45, 0.30) and (0.77, 0.30)
 *   nose tip (0.595, 0.365) mouth (0.60, 0.45)   chin (0.60, 0.55)
 *   visible ear (0.09, 0.40); the other ear is hidden behind the head
 *
 * Front: a rounded skull (a superellipsoid, flatter at the face than an egg)
 * plus the features: brow, eye sockets, nose, cheeks, lips and chin.
 * Back: the same skull, covered in hair down to the nape, skin below, and an
 * ear on each side, so turning the head always shows something plausible.
 */

export const CU = 0.5;
export const CV = 0.29;
export const RU = 0.47;
export const RV = 0.3;
export const P = 2.3;
export const NECK_V = 0.59;

const g = (u: number, v: number, cu: number, cv: number, su: number, sv: number) => {
  const a = (u - cu) / su;
  const b = (v - cv) / sv;
  return Math.exp(-(a * a + b * b));
};

/** Skull profile, 0 at the silhouette to 1 at the front. */
export function skull(u: number, v: number): number {
  if (v >= NECK_V) return 0;
  const a = Math.abs((u - CU) / RU);
  const b = Math.abs((v - CV) / RV);
  const s = 1 - Math.pow(a, P) - Math.pow(b, P);
  return s > 0 ? Math.pow(s, 1 / P) : 0;
}

/** Facial relief, as a fraction of head depth. Positive is toward the viewer. */
function relief(u: number, v: number): number {
  let r = 0;
  r += 0.09 * (g(u, v, 0.45, 0.255, 0.1, 0.02) + g(u, v, 0.77, 0.255, 0.1, 0.02)); // brow
  r -= 0.11 * (g(u, v, 0.45, 0.3, 0.07, 0.028) + g(u, v, 0.77, 0.3, 0.07, 0.028)); // eye sockets
  r += 0.16 * g(u, v, 0.6, 0.325, 0.028, 0.05); // nose bridge
  r += 0.26 * g(u, v, 0.595, 0.365, 0.045, 0.03); // nose tip
  r += 0.07 * (g(u, v, 0.53, 0.373, 0.03, 0.02) + g(u, v, 0.67, 0.373, 0.03, 0.02)); // nostrils
  r += 0.1 * (g(u, v, 0.4, 0.41, 0.08, 0.05) + g(u, v, 0.82, 0.41, 0.08, 0.05)); // cheeks
  r += 0.07 * g(u, v, 0.6, 0.452, 0.12, 0.025); // lips
  r -= 0.04 * (g(u, v, 0.45, 0.44, 0.03, 0.03) + g(u, v, 0.76, 0.44, 0.03, 0.03)); // mouth corners
  r += 0.08 * g(u, v, 0.6, 0.54, 0.09, 0.03); // chin
  r -= 0.05 * g(u, v, 0.6, 0.5, 0.12, 0.02); // under the lip
  return r;
}

/** Front surface depth (local units). */
export function frontDepth(u: number, v: number, depth: number): number {
  const s = skull(u, v);
  if (s <= 0) return 0;
  // Features fade out toward the silhouette, so the outline stays clean.
  return depth * (s + relief(u, v) * Math.min(1, s * 2.5));
}

/** Back surface depth (local units, negative). */
export function backDepth(u: number, v: number, depth: number): number {
  return -depth * 0.98 * skull(u, v);
}

/**
 * Outward normal of the bare skull (no features) at a point given in units of
 * its own semi-axes. Used to sort dots into "face" and "sides and back".
 */
export function skullNormal(
  x: number,
  y: number,
  z: number,
  axes: [number, number, number],
  out: { set(x: number, y: number, z: number): unknown },
): void {
  const d = (q: number) => Math.sign(q) * Math.pow(Math.abs(q), P - 1);
  out.set(d(x) / axes[0], d(y) / axes[1], d(z) / axes[2]);
}

/** Frames of the glasses stand off the face a little. */
export function glassesLift(u: number, v: number, ink: number): number {
  return v > 0.245 && v < 0.35 && u > 0.21 && u < 0.97 && ink > 0.55 ? 0.1 : 0;
}

/**
 * What the back of the head looks like at (u, v): hair above the nape, skin
 * below, and an ear on each side at ear height.
 */
export function backTone(u: number, v: number, noise: number): { ink: number; push: number } {
  const earBand = v > 0.34 && v < 0.46;
  const side = Math.min(u, 1 - u);
  if (earBand && side < 0.13) {
    // Ear: a patch of skin with a soft, darker outline.
    const cu = u < 0.5 ? 0.06 : 0.94;
    const d = Math.hypot((u - cu) / 0.07, (v - 0.4) / 0.06);
    if (d > 1.15) return { ink: v < 0.43 ? 0.78 + noise * 0.22 : 0.16 + noise * 0.1, push: 0 };
    return { ink: d > 0.8 ? 0.5 + noise * 0.2 : 0.2 + noise * 0.1, push: 0 };
  }
  const hairline = 0.43 + Math.sin(u * 40) * 0.008;
  if (v < hairline) return { ink: 0.78 + noise * 0.22, push: 0 };
  return { ink: 0.16 + noise * 0.1, push: 0 };
}
