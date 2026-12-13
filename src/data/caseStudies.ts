// Case-study content for the portfolio.
//
// Generated from the v2 Design Component build (see v2-dc/) — the copy here is
// byte-identical to what those pages rendered. Edit THIS file from now on;
// v2-dc/ is a frozen reference, not a source.

export interface MetaItem {
  label: string;
  value: string;
}

export interface ApproachStep {
  num: string;
  phase: string;
  description: string;
  details: string[];
}

/** Crop geometry carried over from the DC build's image-slot sidecar.
 *  `ar` is the image's natural aspect ratio; `s`/`x`/`y` are the stored
 *  zoom and percentage offsets. */
export interface SlotFrame {
  ar: number;
  s: number;
  x: number;
  y: number;
}

export interface GalleryItem {
  id: string;
  src: string;
  phase: string;
  caption: string;
  frame: SlotFrame;
}

export interface EvidenceItem {
  signal: string;
  description: string;
}

export interface Outcome {
  metric: string;
  description: string;
}

export interface Learning {
  n: string;
  text: string;
}

export interface SectionHead {
  eyebrow: string;
  heading: string;
}

/** A two-column narrative block (Problem / Challenge). `body` may contain <strong>. */
export interface NarrativeColumn {
  eyebrow: string;
  heading: string;
  lead: string;
  body: string;
}

export interface CaseStudy {
  slug: string;
  /** Display index used by the homepage tiles, e.g. "01 / 04". */
  number: string;
  title: string;
  eyebrow: string;
  tagline: string;
  /** Hero tagline measure — differs per case study. */
  taglineMaxWidth: string;
  heroImage: { id: string; src: string; frame: SlotFrame };
  meta: MetaItem[];
  problem: NarrativeColumn;
  challenge: NarrativeColumn;
  approachHead: SectionHead;
  approach: ApproachStep[];
  galleryHead: SectionHead;
  gallery: GalleryItem[];
  evidenceLabel: string;
  /** Present on the three case studies that render evidence as a card grid. */
  evidenceHeading?: string;
  evidence: EvidenceItem[];
  /** Hey Uli only — the other case studies have no AI-behaviour column. */
  aiDecisionsLabel?: string;
  aiDecisions?: string[];
  /** The quote's inline style — the type scale differs per case study. */
  insight: { eyebrow: string; text: string; style: string };
  solution: {
    eyebrow: string;
    heading: string;
    /** Each paragraph carries its own inline style (type scale varies). */
    paragraphs: { html: string; style: string }[];
    wrapperMargin: string;
    headingMargin: string;
    listLabel?: string;
  };
  /** Hey Uli only — the escalation payload list. */
  handoff?: string[];
  outcomesHead: SectionHead;
  outcomes: Outcome[];
  learningsHead: SectionHead;
  learnings: Learning[];
  /** Slug of the next case study in the chain. */
  nextSlug: string;
}

export const caseStudies: CaseStudy[] = [
  {
    slug: "hey-uli",
    number: "01",
    title: "Hey Uli",
    eyebrow: "№ 01, AI-NATIVE SUPPORT",
    tagline: "Turning Music Tribe's support from static forms into a chat-first assistant, designed directly with founder Uli Behringer and launched to the public.",
    taglineMaxWidth: "540px",
    heroImage: { id: "heyuli-hero", src: "/assets/hey-uli-landing.webp", frame: { ar: 2.074595, s: 1.4439235118499179, x: -0.19973413768182624, y: 6.124415491543296 } },
    meta: [
      // Empower Tribe, not Music Tribe: the CV shows Music Tribe ending Aug
      // 2025, while this work was handed off in March 2026, so crediting Music
      // Tribe made it read as work done seven months after leaving. Empower
      // Tribe is Uli Behringer's AI-native restructure of the same company.
      { label: "COMPANY", value: "Empower Tribe (Music Tribe)" },
      { label: "DURATION", value: "4 months (concept to dev handoff)" },
      { label: "TEAM", value: "Sole designer, working directly with founder Uli Behringer and engineering" },
      { label: "MY ROLE", value: "AI Product Designer, independent contractor" }
    ],
    problem: {
      eyebrow: "THE PROBLEM",
      heading: "Support started with the customer guessing",
      lead: "Customers had to understand Music Tribe's internal support structure before they could get help, and every wrong turn cost the business time.",
      body: "Music Tribe customers had to work through static forms and figure out how the company's support was organized before they could get help. A customer might need product registration, troubleshooting, a service center, billing help, or a real person, but it was on <strong>them</strong> to pick the right path and give enough detail. When information was missing or unclear, <strong>agents had to chase it down</strong>, which slowed every case, a cost that grew with the support volume of a global brand.",
    },
    challenge: {
      eyebrow: "THE CHALLENGE",
      heading: "Not a chatbot bolted onto a form",
      lead: "I had to turn a founder's vision into a real product, not just bolt a chat widget onto the old form.",
      body: "The job was to turn Uli's idea of a digital assistant into a product that actually worked. Hey Uli had to feel personal and conversational, understand what people meant from plain language, walk them through support tasks, <strong>know when to stop and hand off to a person</strong>, and give agents cleaner information, all without feeling like a generic bot stuck onto a form.",
    },
    approachHead: { eyebrow: "MY APPROACH & PROCESS", heading: "From a vision to a launch-ready product" },
    approach: [
      {
        num: "01",
        phase: "Framing it as a real product, not a bolt-on",
        description: "I turned the founder's vision of a digital Uli into a real product plan: the main way customers get support, not a chatbot floating on top of the old forms.",
        details: [
          "Set up Hey Uli as Music Tribe's main support experience, not an add-on",
          "Mapped the support requests that cost the most: registration, troubleshooting, service center, billing, and handoffs to a person",
          "Changed the starting point so customers just describe the problem instead of picking the right form"
        ],
      },
      {
        num: "02",
        phase: "Designing it to read what customers mean",
        description: "I built the assistant to figure out what the customer needs and gather details a little at a time, so people describe the problem in their own words while the system quietly collects what agents need.",
        details: [
          "Designed flows for registration, step-by-step troubleshooting, and service center help",
          "Added quick replies, voice, and photo input to make asking easier",
          "Decided exactly when the assistant handles it and when it hands off to a person"
        ],
      },
      {
        num: "03",
        phase: "Prototyping fast with AI tools",
        description: "I used AI tools to get from idea to a working, testable prototype quickly, and gave the assistant a real personality instead of a generic bot voice.",
        details: [
          "Built the working prototype in Figma Make to test the full support journey",
          "Used ChatGPT, Gemini, and Nano Banana for scenarios, content, and visual direction",
          "Shaped a practical, direct, sincere personality modeled on Uli"
        ],
      },
      {
        num: "04",
        phase: "Handoff and public launch",
        description: "After direct reviews with the founder, I refined the product and handed the final design to engineering in mid-March 2026. It launched publicly on the Music Tribe website the following month.",
        details: [
          "Defined when to hand off to a person and exactly what information agents get",
          "Documented the customer flows and support rules for engineering",
          "Delivered a launch-ready design that shipped to real customers after handoff"
        ],
      }
    ],
    galleryHead: { eyebrow: "KEY SCREENS", heading: "Intent-first flows, end to end" },
    gallery: [
      {
        id: "heyuli-g1",
        src: "/assets/hey-uli-landing.webp",
        phase: "Landing",
        caption: "An open, chat-first start, so customers describe their problem in plain words instead of picking a support category.",
        frame: { ar: 2.074595, s: 1, x: 0, y: 0 },
      },
      {
        id: "heyuli-g2",
        src: "/assets/slots/heyuli-g2.webp",
        phase: "Guided Troubleshooting",
        caption: "The assistant asks the right questions, tells smart products from basic ones, and tries to fix the issue before creating a ticket.",
        frame: { ar: 2.077058, s: 1, x: 0, y: 0 },
      },
      {
        id: "heyuli-g3",
        src: "/assets/slots/heyuli-g3.webp",
        phase: "Product Registration",
        caption: "A plain request becomes a guided registration, with details filled in automatically and confirmed step by step.",
        frame: { ar: 2.073427, s: 1, x: 0, y: 0 },
      },
      {
        id: "heyuli-g4",
        src: "/assets/slots/heyuli-g4.webp",
        phase: "Resolution",
        caption: "Confirmation pages wrap things up with reference numbers, warranty details, appointment info, next steps, and a way to give feedback.",
        frame: { ar: 0.74199, s: 1.115922765893934, x: 0.008135675061265779, y: 70.52000144466706 },
      }
    ],
    evidenceLabel: "SIGNALS & FEEDBACK",
    evidence: [
      { signal: "Backed by the founder", description: "Uli approved the direction and pushed to get it live quickly, a clear sign from the top that both the idea and the design were ready." },
      { signal: "Built for agent efficiency", description: "The assistant handles common issues itself and gives agents cleaner information, so the cases that reach a person arrive ready to work, not cold." },
      { signal: "Grounded in real patterns", description: "Research into other products and AI-built scenarios shaped the support categories, handoff points, and limits, instead of guessing at them." }
    ],
    aiDecisionsLabel: "DESIGNING THE AI'S BEHAVIOR",
    aiDecisions: [
      "Let customers start in their own words instead of picking from internal support categories.",
      "Work out what the customer needs first, then ask only for the details that case requires.",
      "Try step-by-step troubleshooting before creating a ticket when the issue can likely be solved.",
      "Hand off to a person when the issue is complex, unresolved, about billing or partners, or beyond what the assistant is sure about.",
      "Pass the person the full history, what the issue is, what was already tried, the AI's read on it, and suggested next steps."
    ],
    insight: { eyebrow: "KEY INSIGHT", text: "Designing an AI product isn't about adding a chatbot to a screen. The real work is deciding how the AI <em style=\"font-style: normal; color: inherit;\">behaves</em>, when it solves the problem itself, when it stops, and when it hands off to a person, because that behavior is what cuts support tickets and makes agents faster.", style: "margin: 0; font-family: 'Caprasimo', serif; font-weight: 400; font-size: clamp(30px, 3.8vw, 52px); line-height: 1.2; letter-spacing: -0.01em;" },
    solution: {
      eyebrow: "THE SOLUTION",
      heading: "A conversational support portal",
      paragraphs: [
        { html: "I designed Hey Uli as a chat-based support assistant that replaced manual forms with guided help. Customers start naturally through chat, voice, or a photo. Hey Uli works out whether they need product registration, troubleshooting, a service center, or a person, then asks only for what that case needs. For common issues it walks through troubleshooting before creating a ticket; for anything complex or about billing or partners, it hands off to a person, giving the agent a fully packaged case.", style: "margin: 0 0 26px; font-size: 17px; line-height: 1.65; color: #454039;" },
      ],
      wrapperMargin: "0 0 56px",
      headingMargin: "0 0 24px",
      listLabel: "WHAT THE AGENT RECEIVES ON ESCALATION",
    },
    handoff: [
      "Full conversation history",
      "Issue classification",
      "Attempted troubleshooting",
      "Priority context",
      "AI analysis",
      "Suggested responses"
    ],
    outcomesHead: { eyebrow: "IMPACT & OUTCOMES", heading: "What shipped" },
    outcomes: [
      { metric: "Shipped to public production", description: "Went from a founder's idea to a designed, prototyped, approved, and publicly launched support product on Music Tribe's site." },
      { metric: "Forms became a conversation", description: "Turned static support forms into a guided conversation, in step with Music Tribe's Industry 4.5/5.0 direction." },
      { metric: "Fewer tickets reaching agents", description: "The support team reported fewer tickets reaching agents and easier cases to handle, because Hey Uli troubleshoots with the customer before it escalates. No figures were shared with me, so I'm not quoting one." },
      { metric: "Effort shifted off the customer", description: "Guided support means customers no longer have to figure out how the company is organized before they can get help." }
    ],
    learningsHead: { eyebrow: "WHAT I LEARNED", heading: "Reflections" },
    learnings: [
      { n: "01", text: "The real design work in an AI product is its behavior: the assistant has to know when to guide, when to solve, and when to hand off, and those lines are what keep trust and cut cost." },
      { n: "02", text: "Personality is a product decision. Hey Uli had to feel practical, sincere, and direct, not like a generic bot, for customers to trust it." },
      { n: "03", text: "AI can improve both sides of support at once: a lighter customer experience and a faster agent workflow behind it." },
      { n: "04", text: "AI tools speed up exploring ideas, but the designer still owns the judgment, trust, tone, and behavior that make it actually usable." }
    ],
    nextSlug: "invoisure",
  },
  {
    slug: "invoisure",
    number: "02",
    title: "Invoisure",
    eyebrow: "№ 02, SAAS PLATFORM DESIGN",
    tagline: "A white-label operations platform that unifies billing, payments, inventory, and customers into one view, and closes the gap between invoicing and getting paid.",
    taglineMaxWidth: "560px",
    heroImage: { id: "invoisure-hero", src: "/assets/invoisure-hero.webp", frame: { ar: 2.97048, s: 1, x: -5.574904884626316, y: 0 } },
    meta: [
      { label: "COMPANY", value: "CashJar — Invoisure (Cloud-based SaaS)" },
      { label: "DURATION", value: "2 years (discovery through build, pre-launch at handover)" },
      { label: "TEAM", value: "1 Product Designer (me), CEO, 2 frontend & 2 backend developers" },
      { label: "MY ROLE", value: "End-to-end Product Designer (remote contractor), owning UX strategy and the design system" }
    ],
    problem: {
      eyebrow: "THE PROBLEM",
      heading: "Growing merchants, fragmented across tools",
      lead: "Merchants ran expanding businesses on disconnected tools, and the gaps between them cost real money.",
      body: "Billing, payment collection, inventory, and customer data each lived in a separate system. That meant invoices built by hand, payments <strong>missed or collected late</strong> from poor tracking, and hours lost consolidating data. With no central view of sales, stock, or finances, merchants couldn't act in real time, and the friction quietly capped their growth.",
    },
    challenge: {
      eyebrow: "THE CHALLENGE",
      heading: "One system, three audiences, no rigidity",
      lead: "Unify billing, payments, inventory, and customers into one platform, for three different audiences, without making it rigid.",
      body: "The system had to handle one-time invoices, recurring billing, and product sales while supporting <strong>white-label branding</strong>. I designed for three user groups at once, admins who configure the system, merchants who run daily operations, and customers who receive and pay invoices, so the architecture had to stay customizable and consistent while making intricate financial data easy to use.",
    },
    approachHead: { eyebrow: "MY APPROACH & PROCESS", heading: "From fragmented tools to a unified platform" },
    approach: [
      {
        num: "01",
        phase: "Understanding the problem",
        description: "I started by mapping how merchants actually work, to find where the time was really going: manual steps, data stuck in separate tools, and constant switching between systems.",
        details: [
          "Mapped how merchants handle billing, inventory, payments, and customers today",
          "Pinpointed the expensive gaps: scattered data, invoices built by hand, and no clear view of who has paid",
          "Defined the three people the product serves: admins, merchants, and their customers"
        ],
      },
      {
        num: "02",
        phase: "Structuring the platform",
        description: "I structured the platform around who does what: setup for admins, daily operations for merchants, and simple paying for customers, all under each merchant's own branding.",
        details: [
          "Split the product into three clear areas: an admin panel, a merchant portal, and customer screens",
          "Built a branding system so each merchant could apply their own look without breaking the product",
          "Ranked features by how often merchants use them and how much they speed up getting paid"
        ],
      },
      {
        num: "03",
        phase: "Building the design system",
        description: "I built a design system that let each merchant apply their own branding while keeping the product consistent and fast to build across all three types of users.",
        details: [
          "Built a reusable component library that adapts to each merchant's branding",
          "Created repeatable patterns for making invoices, taking payments, and reporting",
          "Designed layouts for merchants working on desktop and customers paying on mobile"
        ],
      },
      {
        num: "04",
        phase: "Delivery and working with devs",
        description: "I handed developers complete, detailed designs for every part of the platform and worked with them to keep the build true to the design, plus a marketing site to support launch.",
        details: [
          "Delivered polished prototypes and specs for the admin, merchant, and customer portals",
          "Designed a marketing site that explains what the platform does and why it's different",
          "Worked with frontend and backend developers to solve technical limits without hurting the experience"
        ],
      }
    ],
    galleryHead: { eyebrow: "KEY SCREENS", heading: "One platform, four connected surfaces" },
    gallery: [
      {
        id: "invoisure-g1",
        src: "/assets/slots/invoisure-g1.webp",
        phase: "Merchant Dashboard",
        caption: "Sales, cash flow, and operational health in one glance, no stitching numbers across tools.",
        frame: { ar: 1.613605, s: 1, x: 0, y: 0 },
      },
      {
        id: "invoisure-g2",
        src: "/assets/invoisure-customer-management.webp",
        phase: "Customer Management",
        caption: "Contacts, balances, and full ledger history on one record, the whole relationship at a glance.",
        frame: { ar: 1.601806, s: 1, x: 0, y: 0 },
      },
      {
        id: "invoisure-g3",
        src: "/assets/invoisure-payment-invoicing.webp",
        phase: "Payment & Invoicing",
        caption: "Issue, adjust, and resend invoices from one screen, line items, tax, and discounts handled in place.",
        frame: { ar: 1.587237, s: 1, x: 0, y: 0 },
      },
      {
        id: "invoisure-g4",
        src: "/assets/invoisure-email-templates.webp",
        phase: "Email Templates",
        caption: "One template, re-skinned to each merchant's brand, so receipts feel like the shop, not the software.",
        frame: { ar: 1.465686, s: 1, x: 0, y: 0 },
      }
    ],
    evidenceLabel: "SIGNALS & FEEDBACK",
    evidenceHeading: "What the work surfaced",
    evidence: [
      { signal: "Owner buy-in", description: "The CEO backed the design direction and singled out the Smart Insights concept as the guidance layer he wanted merchants to have." },
      { signal: "Design and dev, in sync", description: "Working side by side with the frontend and backend teams, I solved layout and data problems as they came up, so the shared platform held together without hurting the merchant experience." },
      { signal: "An honest tradeoff", description: "Smart Insights was too big for the team's current capacity, so we built solid reporting first and another team picked it up later." }
    ],
    insight: { eyebrow: "KEY INSIGHT", text: "Putting every merchant on the same system makes it efficient to run, but it can quietly strip away the brand each one has worked to build. The real challenge was making one shared platform still feel like it belonged to each merchant, so their customers always saw their business, never the software underneath.", style: "margin: 0; font-family: 'Caprasimo', serif; font-weight: 400; font-size: clamp(28px, 3.6vw, 50px); line-height: 1.18; letter-spacing: -0.01em;" },
    solution: {
      eyebrow: "THE SOLUTION",
      heading: "A white-label operations platform",
      paragraphs: [
        { html: "I designed Invoisure as a platform that runs a merchant's daily operations, keeps their branding intact, and shortens the time between sending an invoice and getting paid. It connects four areas: the Merchant Dashboard shows how the business is doing at a glance, Customer Management keeps every client's details and billing history in one place, Payment &amp; Invoicing handles both one-time and recurring bills to get merchants paid faster, and Email Templates make every automated message look like it came from the merchant, not from generic software.", style: "margin: 0; font-size: 17px; line-height: 1.65; color: #454039;" },
      ],
      wrapperMargin: "0 0 32px",
      headingMargin: "0 0 24px",
    },
    outcomesHead: { eyebrow: "IMPACT & OUTCOMES", heading: "What we built" },
    outcomes: [
      { metric: "Merchants get paid faster", description: "One-time and recurring invoicing plus automated email/SMS reminders shorten the gap between billing and collection, the platform's core business case." },
      { metric: "Fragmented tools unified", description: "The admin panel, merchant portal, and customer payment screens came together as one branded platform, so nobody has to jump between tools or piece data together by hand." },
      { metric: "One operational view", description: "A single dashboard that brings together sales, inventory, and finances that used to live in separate, disconnected tools." },
      { metric: "Foundation for Smart Insights", description: "Central reporting and history became the base for Smart Insights, the AI-driven guidance layer I conceived and designed; a later team built it." }
    ],
    learningsHead: { eyebrow: "WHAT I LEARNED", heading: "Reflections" },
    learnings: [
      { n: "01", text: "Automate the switch: moving old data in is a huge hurdle. Next time I'd build tools that read a merchant's existing data automatically and save hours of manual entry." },
      { n: "02", text: "Make onboarding adapt: one-size tutorials get skipped. I'd design setup that adjusts to each merchant's type of business and helps them right where they need it." },
      { n: "03", text: "Testing live saves build time: instead of waiting for the next round of development, I'd adjust tricky workflows with users right there in the session." },
      { n: "04", text: "Scale branding without breaking things: letting merchants apply their own look is a delicate balance. I'd automate the theming so their branding never breaks the core product." },
      { n: "05", text: "From data to next steps: clean dashboards are just the start. The real win is moving from reports about the past to clear suggestions about what to do next." }
    ],
    nextSlug: "capchainx",
  },
  {
    slug: "capchainx",
    number: "03",
    title: "CapChainX",
    eyebrow: "№ 03, BLOCKCHAIN FINTECH",
    tagline: "Designing the platform for legally-backed digital shares: a compliance-first way for companies to raise money on the blockchain, built on clarity and trust.",
    taglineMaxWidth: "560px",
    heroImage: { id: "capchainx-hero", src: "/assets/capchainx-hero.webp", frame: { ar: 2.97048, s: 1, x: 0, y: 0 } },
    meta: [
      { label: "COMPANY", value: "CapChainX (Blockchain Fintech)" },
      // Reconciles with the CV's Nov 2016 - Sep 2018. One year covers v1 to
      // launch; the rest was dev support, brand and collateral, plus a v2 that
      // never reached implementation when the company lost funding.
      { label: "DURATION", value: "1 year to public launch (~2 years total, through an unshipped v2)" },
      { label: "TEAM", value: "1 UI/UX Designer (me), CEO, CTO, 4 developers, 1 Business Analyst" },
      { label: "MY ROLE", value: "End-to-end Product Designer, owning UX strategy and the design system" }
    ],
    problem: {
      eyebrow: "THE PROBLEM",
      heading: "Raising money was costly, complex, and unfamiliar",
      lead: "Raising money the traditional way was expensive and complex, and the blockchain alternative had no credibility yet.",
      body: "Small and mid-sized companies face big barriers raising money through a traditional IPO: heavy regulation, high costs, and limited access. Raising money on the blockchain (an ICO) was new but had <strong>little legitimacy, clarity, or trust</strong>. Companies needed a legal, structured way to turn their shares into blockchain tokens and raise money, but mixing crypto, fundraising, and equity left both companies and investors skeptical and confused.",
    },
    challenge: {
      eyebrow: "THE CHALLENGE",
      heading: "Learn the field, then make it clear",
      lead: "I had to learn blockchain, ICOs, and IPOs from scratch, then make all of it clear to people just as new to it as I was.",
      body: "The challenge had two parts. First, I had to learn blockchain, how ICOs work, and how traditional IPOs are structured, all while designing the platform. Second, I had to design for real complexity, turning dense financial and blockchain ideas into something clear and easy to follow for users who didn't know the space either. The product had to <strong>earn trust in a field full of doubt</strong>, and make hard things understandable without dumbing down decisions that involve real money.",
    },
    approachHead: { eyebrow: "MY APPROACH & PROCESS", heading: "Learning the domain while designing for trust" },
    approach: [
      {
        num: "01",
        phase: "Learning & Discovery",
        description: "Blockchain and ICOs were brand new to me, so I made learning part of the design: I studied the investor deck, ran working sessions with the CEO, and researched how traditional IPOs are structured.",
        details: [
          "Learned how blockchain and Ethereum-based tokens actually work",
          "Learned how traditional IPOs work, to map them to their blockchain equivalents",
          "Ran working sessions with the CEO on the legal structure and business model"
        ],
      },
      {
        num: "02",
        phase: "Trust & Clarity Strategy",
        description: "In a high-risk money product, clarity comes before trust. I designed for legitimacy through openness, education, and responsibility, steering clear of crypto hype and leaning on real structure and legal compliance.",
        details: [
          "Required identity checks for every company to reinforce legitimacy and compliance",
          "Explained 'crypto equity' in plain language right inside the product",
          "Revealed complex information a step at a time, so it never overwhelmed"
        ],
      },
      {
        num: "03",
        phase: "Structured Flow Design",
        description: "I broke setting up an ICO into clear, guided steps with guardrails that stop mistakes, putting clarity ahead of speed and turning each decision into a chance to teach.",
        details: [
          "Designed step-by-step ICO setup: how many tokens, how much equity, and how they're priced",
          "Added in-context tips and checks to explain unfamiliar blockchain terms",
          "Built legal document upload and review, with clear status at every step"
        ],
      },
      {
        num: "04",
        phase: "First launch and what it taught",
        description: "I delivered a complete first version: the product flows, a design system, and a marketing site. The CEO approved the design as ready to build for early adopters, and the platform launched publicly.",
        details: [
          "Built the ICO setup, legal review, and launch-monitoring screens",
          "Designed the investor flow, showing each transaction's status in real time",
          "Launched a marketing site that led with credibility and compliance, not hype"
        ],
      }
    ],
    galleryHead: { eyebrow: "KEY SCREENS", heading: "A guided ICO platform, end to end" },
    gallery: [
      {
        id: "capchainx-g1",
        src: "/assets/slots/capchainx-g1.webp",
        phase: "Monitoring Dashboard",
        caption: "Token numbers, wallet balances, and fundraising progress, all in one live view.",
        frame: { ar: 1.713873, s: 1, x: 3.4682080924855474, y: 0 },
      },
      {
        id: "capchainx-g2",
        src: "/assets/slots/capchainx-g2.webp",
        phase: "Wallet",
        caption: "Clear transaction status and balances that make the blockchain side easy to read for newcomers.",
        frame: { ar: 1.778111, s: 1, x: 5.472263868065963, y: 0 },
      },
      {
        id: "capchainx-g3",
        src: "/assets/slots/capchainx-g3.webp",
        phase: "ICO Setup",
        caption: "Step-by-step setup, tokens, equity, and pricing, with guardrails that stop costly mistakes.",
        frame: { ar: 1.307607, s: 1, x: 0, y: 11.283783783783786 },
      },
      {
        id: "capchainx-g4",
        src: "/assets/slots/capchainx-g4.webp",
        phase: "Send Tokens",
        caption: "Investors take part with real-time feedback and a clear status on every transaction.",
        frame: { ar: 1.903692, s: 1, x: 0, y: 0 },
      }
    ],
    evidenceLabel: "SIGNALS & FEEDBACK",
    evidenceHeading: "What the work surfaced",
    evidence: [
      { signal: "Stakeholder Feedback", description: "The CEO approved the direction because the design made a complex crypto-equity process easier for customers to understand." },
      { signal: "Research Input", description: "I studied blockchain, IPOs, investor materials, compliance rules, and rival platforms to find where trust broke down and which patterns felt familiar." },
      { signal: "Launch Signal", description: "The first version launched publicly with full ICO setup, legal review, investor participation, and marketing in place." }
    ],
    insight: { eyebrow: "KEY INSIGHT", text: "A product being ready isn't the same as the market being ready. With financial products, building trust and helping people understand matter just as much as an easy interface. A product can work perfectly and be beautifully built, and still struggle if the market doesn't trust it, regulators aren't confident, and the public doesn't understand it.", style: "margin: 0; font-family: 'Caprasimo', serif; font-weight: 400; font-size: clamp(28px, 3.6vw, 50px); line-height: 1.18; letter-spacing: -0.01em;" },
    solution: {
      eyebrow: "THE SOLUTION",
      heading: "A compliance-first ICO platform",
      paragraphs: [
        { html: "I designed CapChainX as a compliance-first ICO platform that put clarity, openness, and trust ahead of speed and hype. It guided companies through a structured ICO setup with built-in guardrails, required legal documents to be reviewed, and showed fundraising progress in real time. Every decision leaned toward legitimacy: identity checks, plain-language explanations, help in context, and no speculative promises. The result launched and was ready to run, but it taught me that getting a product like this adopted takes trust across the whole market, not just a clear interface.", style: "margin: 0; font-size: 17px; line-height: 1.65; color: #454039;" },
      ],
      wrapperMargin: "0 0 32px",
      headingMargin: "0 0 24px",
    },
    outcomesHead: { eyebrow: "IMPACT & OUTCOMES", heading: "What shipped" },
    outcomes: [
      { metric: "Successfully Launched Publicly", description: "First version delivered, CEO-approved, and launched publicly for early adopters." },
      { metric: "A complete working platform", description: "ICO creation, legal review, and investor participation all working end to end." },
      { metric: "Design System Established", description: "A full component library that kept the product and marketing consistent." },
      { metric: "Market Adoption Remained Low", description: "The product was ready, but the market's trust and understanding of crypto equity weren't there yet." }
    ],
    learningsHead: { eyebrow: "WHAT I LEARNED", heading: "Reflections" },
    learnings: [
      { n: "01", text: "If I did this again, I'd line up one or two flagship companies to go first, before public launch, to show real proof and build credibility." },
      { n: "02", text: "I'd add short lessons inside the product, like 'What is an ICO?' and 'Is this right for your business?', instead of assuming people already know." },
      { n: "03", text: "I'd build interactive demos that show how a token sale might play out before a company commits to launching." },
      { n: "04", text: "Financial products need more than good design: a ready market, confident regulators, and a few success stories matter as much as usability." },
      { n: "05", text: "It taught me the difference between solving practical problems (launching an ICO) and human ones (getting people to trust crypto equity), and it changed how I think about whether a product truly fits its market." }
    ],
    nextSlug: "free-musictribe",
  },
  {
    slug: "free-musictribe",
    number: "04",
    title: "Free MusicTribe",
    eyebrow: "№ 04, TRUST-FIRST MARKETPLACE",
    tagline: "A member-to-member gear marketplace that turned a global music community's conversations into real sales. When leadership cut payments partway through, I rebuilt the platform around identity and reputation, and it still shipped.",
    taglineMaxWidth: "580px",
    heroImage: { id: "freemt-hero", src: "/assets/free-musictribe-hero.webp", frame: { ar: 1.333333, s: 1.152776820654521, x: 7.638841032726051, y: 3.034406936170786 } },
    meta: [
      { label: "COMPANY", value: "Music Tribe" },
      { label: "DURATION", value: "~1.5 years (V1 to launch-approved)" },
      { label: "TEAM", value: "Sole designer on an 8-person team (1 BA, 4 engineers, 2 QA)" },
      { label: "MY ROLE", value: "End-to-end UX/UI Designer, Design System Owner, Marketplace Research Lead" }
    ],
    problem: {
      eyebrow: "THE PROBLEM",
      heading: "A thriving community that stopped at conversation",
      lead: "Music Tribe had a thriving community platform built for musicians to connect and interact, but it was never designed for commerce.",
      body: "Music Tribe had a large global community of musicians and gear enthusiasts who talked, followed its brands, and shared knowledge every day. But whenever a member wanted to actually buy or sell gear, they left, taking the deal, and its value, to <strong>Reverb, eBay, and other outside platforms</strong>. The activity <strong>stopped at conversation</strong>, and the sales it created went to competitors. The goal was to take the community past talking into real buying and selling, and keep that activity, and its value, inside Music Tribe.",
    },
    challenge: {
      eyebrow: "THE CHALLENGE",
      heading: "Engineering trust after the payment system was pulled",
      lead: "Mid-build, payments were pulled from scope, so I had to make strangers trust strangers with no financial safety net.",
      body: "A member-to-member marketplace only works if strangers are willing to trust each other. The original design leaned on a <strong>built-in payment system</strong> to protect each deal, then payments were <strong>cut from scope</strong>. Without that protection, I had to rebuild the whole trust model around <strong>identity, openness, reputation, and a clear record of who did what</strong>, while still keeping out scams and abuse. Trust wasn't a feature to add later; it was the only thing that could make the marketplace work at all.",
    },
    approachHead: { eyebrow: "MY APPROACH & PROCESS", heading: "Designing trust into every step of the trade" },
    approach: [
      {
        num: "01",
        phase: "Studying how marketplaces earn trust",
        description: "I studied how proven marketplaces build trust between strangers, so I could adapt what already works instead of starting from scratch.",
        details: [
          "Studied Reverb and eBay to see which trust features actually get people to buy",
          "Ran sessions with stakeholders to line up what we built with the business goals",
          "Concluded trust had to come from identity, openness, and a clear record of activity"
        ],
      },
      {
        num: "02",
        phase: "Rebuilding the trust model after payments were cut",
        description: "When management removed the payment system, I made a strategic call: replace deal-by-deal protection with visible accountability, since the product could no longer rely on payment guarantees.",
        details: [
          "Designed layered identity checks across email, mobile, and Facebook",
          "Separated casual users from verified sellers with required Shop accounts",
          "Added in-platform messaging, ratings, reporting, and blocking so activity stays on record"
        ],
      },
      {
        num: "03",
        phase: "Designing friction on purpose",
        description: "I made selling a guided, step-by-step flow and deliberately slowed checkout, because in a marketplace with no payments, confidence before a deal matters more than speed.",
        details: [
          "Required a Shop account before selling to raise seller quality",
          "Built a step-by-step listing flow: post details, product details, shipping, publish",
          "Put verification, ratings, and history front and center on every product page"
        ],
      },
      {
        num: "04",
        phase: "Shipping the revised V1 in full",
        description: "I delivered the full platform and a dedicated design system, and it was approved for public launch with nothing else cut, unusual for a project this big.",
        details: [
          "Shipped buyer and seller dashboards, verification flows, and an offer/bidding system",
          "Built a complete design system to keep a wide feature set consistent and easy to grow",
          "Defined error states and edge cases to keep the platform solid at launch"
        ],
      }
    ],
    galleryHead: { eyebrow: "KEY SCREENS", heading: "A marketplace built around trust signals" },
    gallery: [
      {
        id: "freemt-g1",
        src: "/assets/slots/freemt-g1.webp",
        phase: "Marketplace Home",
        caption: "A browsing experience tuned to the community, showing gear, categories, and trusted sellers at a glance.",
        frame: { ar: 1.780781, s: 1, x: 0, y: 0 },
      },
      {
        id: "freemt-g2",
        src: "/assets/slots/freemt-g2.webp",
        phase: "Product Page",
        caption: "Clear condition, history, and photos make each item easy to judge.",
        frame: { ar: 1.749263, s: 1, x: 0, y: 0 },
      },
      {
        id: "freemt-g3",
        src: "/assets/slots/freemt-g3.webp",
        phase: "Seller Profile",
        caption: "Ratings, reviews, and verification signals let buyers judge who they are dealing with.",
        frame: { ar: 1.749263, s: 1, x: 0, y: 0 },
      },
      {
        id: "freemt-g4",
        src: "/assets/slots/freemt-g4.webp",
        phase: "Seller Dashboard",
        caption: "A seller's home base for tracking active listings, earnings, and items sold, so managing a shop feels as light as making a single sale.",
        frame: { ar: 1.749263, s: 1, x: 0, y: 0 },
      }
    ],
    evidenceLabel: "SIGNALS & FEEDBACK",
    evidenceHeading: "What the work surfaced",
    evidence: [
      { signal: "Shipped, not shelved", description: "Stakeholders approved the direction and the marketplace launched publicly with every adjusted V1 feature, a full product, not a pilot." },
      { signal: "A business decision, absorbed", description: "When management pulled the payment system partway through, I rebuilt the trust model around non-payment methods instead of cutting the marketplace down." },
      { signal: "Patterns over invention", description: "Studying Reverb, eBay, and social-platform verification let me adapt proven trust patterns to Music Tribe's community instead of guessing." }
    ],
    insight: { eyebrow: "KEY INSIGHT", text: "In a marketplace, trust <em style=\"font-style: normal; color: inherit;\">is</em> the business. Every verification step and rating is what keeps people buying and selling inside your platform, instead of taking their deals somewhere else.", style: "margin: 0; font-family: 'Caprasimo', serif; font-weight: 400; font-size: clamp(30px, 3.8vw, 52px); line-height: 1.2; letter-spacing: -0.01em;" },
    solution: {
      eyebrow: "THE SOLUTION",
      heading: "A marketplace that earns trust before it asks for checkout",
      paragraphs: [
        { html: "With no payment backstop, I replaced transactional protection with visible accountability at every layer.", style: "margin: 0 0 18px; font-size: 19px; line-height: 1.5; color: #192A51; font-weight: 600;" },
        { html: "I designed Free MusicTribe so trust is built into every step. <strong>Multi-step identity checks</strong> and required <strong>Shop accounts</strong> for sellers raise the bar to list. <strong>In-platform messaging</strong> keeps every conversation on record, open <strong>ratings and history</strong> make reputation easy to read, and deliberate friction pushes buyers and sellers to build confidence before a deal. Instead of pushing for instant checkout, the platform recreates the reassurance of a face-to-face sale, the right trade-off for a community marketplace with no payment safety net.", style: "margin: 0; font-size: 16.5px; line-height: 1.6; color: #454039;" },
      ],
      wrapperMargin: "0 0 32px",
      headingMargin: "0 0 20px",
    },
    outcomesHead: { eyebrow: "IMPACT & OUTCOMES", heading: "What shipped" },
    outcomes: [
      { metric: "Revised V1 shipped in full", description: "All adjusted V1 features launched publicly with stakeholder approval, a complete marketplace, not a trimmed pilot. It ran for about a year." },
      { metric: "Community turned into a marketplace", description: "Gave a global community its first proper way to trade gear on the platform, keeping activity and value inside Music Tribe." },
      { metric: "Trust rebuilt without payments", description: "Layered verification, ratings, and activity records replaced the removed payment safety net and kept the platform solid." },
      { metric: "A design system built to scale", description: "A reusable system kept a broad feature set consistent and ready to grow." }
    ],
    learningsHead: { eyebrow: "WHAT I LEARNED", heading: "Reflections" },
    learnings: [
      { n: "01", text: "Verification should happen at the deal, not the front door. I'd let people browse freely and only require ID checks when a deal is on the line, set up to keep out bad actors without getting in the way of real users." },
      { n: "02", text: "When there aren't many support staff, helping users help themselves matters: guided onboarding, a real help center, and in-context tips. I'd invest in that earlier." },
      { n: "03", text: "As a senior designer, I'd have pushed harder for a payment system and dedicated moderation as core parts of the product, not optional extras." },
      { n: "04", text: "Too little support hurt adoption. Users didn't have help at the exact moments that make or break trust in a marketplace." }
    ],
    nextSlug: "hey-uli",
  },
];

export const caseStudyBySlug = new Map(caseStudies.map((c) => [c.slug, c]));

export function nextCaseStudy(slug: string): CaseStudy {
  const cur = caseStudyBySlug.get(slug);
  if (!cur) throw new Error("unknown case study: " + slug);
  const next = caseStudyBySlug.get(cur.nextSlug);
  if (!next) throw new Error("unknown next case study: " + cur.nextSlug);
  return next;
}
