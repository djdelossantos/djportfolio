/**
 * Homepage "Curated Work" card presentation, transcribed from the v2 DC build.
 *
 * Kept separate from caseStudies.ts because that file is generated — hand edits
 * there would be lost on regeneration. These values are per-card by design:
 * each panel has its own palette and the layout alternates image side.
 */
export interface WorkCard {
  slug: string;
  number: string;
  title: string;
  /** Panel background + foreground. */
  background: string;
  color: string;
  borderLeft: string;
  /** "01 / 04" colour — CapChainX uses a lighter blue on its navy panel. */
  numberColor: string;
  tagBorder: string;
  tags: string[];
  /**
   * What actually happened. Condensed from each case study's own outcomes and
   * signals — no claim here that the case study doesn't already make.
   */
  outcome: string;
  role: string;
  roleColor: string;
  ctaBackground: string;
  ctaColor: string;
  ctaShadow: string;
  image: string;
  imageBorder: string;
  imageShadow: string;
  imageRotate: string;
  /** Text column order — even cards put the image first. */
  imageFirst: boolean;
  gridColumns: string;
  /**
   * Stage behind the mockup in the Curated Work list. PLACEHOLDER — these are
   * brand-derived gradients standing in for photography. Swap for
   * `url("/assets/backdrops/<slug>.jpg") center/cover` once the shots are picked.
   */
  backdrop: string;
}

export const workCards: WorkCard[] = [
  {
    slug: "hey-uli",
    number: "01 / 04",
    title: "Hey Uli",
    background: "#1B1916",
    color: "#F5F1E8",
    borderLeft: "1px solid rgba(245,241,232,0.14)",
    numberColor: "#2683C6",
    tagBorder: "1px solid rgba(245,241,232,0.32)",
    tags: ["AI-Native Support", "Intent Detection", "Conversational UX"],
    outcome: "Shipped to public production. The support team reported fewer tickets reaching agents.",
    role: "Role: Sole Product Designer",
    roleColor: "#A79E8E",
    ctaBackground: "#F5F1E8",
    ctaColor: "#1B1916",
    ctaShadow: "0 12px 28px rgba(0,0,0,0.35)",
    image: "/assets/hey-uli-landing.webp",
    imageBorder: "2px solid #F5F1E8",
    imageShadow: "0 30px 60px rgba(0,0,0,0.35)",
    imageRotate: "-1.2deg",
    imageFirst: false,
    gridColumns: "1.05fr 0.95fr",
    backdrop: "linear-gradient(135deg, #241F1A 0%, #2683C6 120%)",
  },
  {
    slug: "invoisure",
    number: "02 / 04",
    title: "Invoisure",
    background: "#F5F1E8",
    color: "#1B1916",
    borderLeft: "1px solid rgba(27,25,22,0.16)",
    numberColor: "#2683C6",
    tagBorder: "1px solid rgba(27,25,22,0.28)",
    tags: ["Multi-tenant SaaS", "Design System", "White-label"],
    // Deliberately makes no claim about launch or merchant results: the
    // platform was still in build when DJ left CashJar, so any outcome in the
    // world is not his to claim. What he did is claim enough.
    outcome:
      "Admin, merchant, and customer payment screens unified into one branded platform. Still in build when I handed over.",
    role: "Role: End-to-end Product Designer",
    roleColor: "#5C564B",
    ctaBackground: "#1B1916",
    ctaColor: "#F5F1E8",
    ctaShadow: "0 12px 28px rgba(0,0,0,0.25)",
    image: "/assets/invoisure-hero.webp",
    imageBorder: "2px solid #1B1916",
    imageShadow: "0 30px 60px rgba(0,0,0,0.22)",
    imageRotate: "1.2deg",
    imageFirst: true,
    gridColumns: "0.95fr 1.05fr",
    backdrop: "linear-gradient(135deg, #E8DFCC 0%, #B9A88B 120%)",
  },
  {
    slug: "capchainx",
    number: "03 / 04",
    title: "CapChainX",
    background: "#192A51",
    color: "#F5F1E8",
    borderLeft: "1px solid rgba(245,241,232,0.14)",
    numberColor: "#7FB4DE",
    tagBorder: "1px solid rgba(245,241,232,0.32)",
    tags: ["Fintech", "Blockchain / ICO", "Compliance-first"],
    outcome: "A complete compliance-first platform, launched publicly. Adoption stayed low, and that is in the write-up.",
    role: "Role: End-to-end Product Designer",
    roleColor: "#A9B4CC",
    ctaBackground: "#F5F1E8",
    ctaColor: "#192A51",
    ctaShadow: "0 12px 28px rgba(0,0,0,0.35)",
    image: "/assets/capchainx-hero.webp",
    imageBorder: "2px solid #F5F1E8",
    imageShadow: "0 30px 60px rgba(0,0,0,0.4)",
    imageRotate: "-1.2deg",
    imageFirst: false,
    gridColumns: "1.05fr 0.95fr",
    backdrop: "linear-gradient(135deg, #101B33 0%, #2683C6 130%)",
  },
  {
    slug: "free-musictribe",
    number: "04 / 04",
    title: "Free MusicTribe",
    background: "#262019",
    color: "#F5F1E8",
    borderLeft: "1px solid rgba(245,241,232,0.14)",
    numberColor: "#2683C6",
    tagBorder: "1px solid rgba(245,241,232,0.32)",
    tags: ["C2C Marketplace", "Trust & Identity", "Design System"],
    outcome: "Leadership cut payments mid-build. I rebuilt it around identity and reputation, and it still shipped and ran for about a year.",
    role: "Role: Product Designer",
    roleColor: "#A79E8E",
    ctaBackground: "#F5F1E8",
    ctaColor: "#262019",
    ctaShadow: "0 12px 28px rgba(0,0,0,0.35)",
    image: "/assets/free-musictribe-hero.webp",
    imageBorder: "2px solid #F5F1E8",
    imageShadow: "0 30px 60px rgba(0,0,0,0.4)",
    imageRotate: "1.2deg",
    imageFirst: true,
    gridColumns: "0.95fr 1.05fr",
    backdrop: "linear-gradient(135deg, #2A2119 0%, #9A3B22 130%)",
  },
];
