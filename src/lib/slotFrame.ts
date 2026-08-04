import type { SlotFrame } from "../data/caseStudies";

/**
 * Reproduces the crop that `image-slot` computed at runtime in the DC build.
 *
 * Its sizing was `k = base * view.s`, where `base` is the cover-fit scale, with
 * the image absolutely positioned at `(50 + x)%, (50 + y)%` and pulled back by
 * `translate(-50%, -50%)`. Because width/height are expressed as percentages of
 * the frame, the result depends only on the frame's aspect ratio — so a
 * responsive resize keeps the same crop, exactly as before.
 *
 * With `s = 1, x = 0, y = 0` this is equivalent to `object-fit: cover`.
 */
export function slotFrameStyle(frame: SlotFrame, frameAspect: number): string {
  const { ar, s, x, y } = frame;
  // Cover: whichever axis is proportionally smaller gets filled to 100%.
  const width = ar > frameAspect ? (ar / frameAspect) * s * 100 : s * 100;
  const height = ar > frameAspect ? s * 100 : (frameAspect / ar) * s * 100;
  return [
    "position: absolute",
    "max-width: none",
    `width: ${width.toFixed(4)}%`,
    `height: ${height.toFixed(4)}%`,
    `left: ${(50 + x).toFixed(4)}%`,
    `top: ${(50 + y).toFixed(4)}%`,
    "transform: translate(-50%, -50%)",
    "display: block",
  ].join("; ");
}

/** Frame aspect ratios used by the case-study template. */
export const HERO_ASPECT = 16 / 11;
export const GALLERY_ASPECT = 16 / 10;
