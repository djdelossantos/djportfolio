import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, ZoomIn, ZoomOut } from "lucide-react";
import { caseStudies } from "../data/caseStudies";
import { ImageWithFallback } from "../components/ImageWithFallback";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "../components/ui/dialog";

export function CaseStudyPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const study = caseStudies.find((s) => s.slug === slug);

  const [zoomedImage, setZoomedImage] = useState<string | null>(null);
  const [imageScale, setImageScale] = useState(1);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  if (!study) {
    return (
      <div className="flex min-h-screen items-center justify-center text-white">
        <div className="text-center">
          <p className="text-neutral-400">Case study not found.</p>
          <button
            type="button"
            onClick={() => navigate("/")}
            className="mt-4 text-sm text-violet-400 hover:text-violet-300"
          >
            Back to portfolio
          </button>
        </div>
      </div>
    );
  }

  const handleZoomIn = () => setImageScale((prev) => Math.min(prev + 0.5, 3));
  const handleZoomOut = () => setImageScale((prev) => Math.max(prev - 0.5, 1));
  const handleCloseImage = () => { setZoomedImage(null); setImageScale(1); };

  return (
    <>
      <div className="min-h-screen bg-[#0b0b0d] text-white">

        {/* Sticky top nav */}
        <div className="sticky top-0 z-30 border-b border-white/10 bg-[#0b0b0d]/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3 sm:px-8 lg:px-12">
            <button
              type="button"
              onClick={() => navigate("/")}
              className="flex items-center gap-2 text-sm text-neutral-400 transition-colors hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to projects</span>
            </button>
            <span className="text-xs uppercase tracking-[0.2em] text-violet-500/50">Case Study</span>
          </div>
        </div>

        {/* ── HERO ── */}
        <div className="mx-auto max-w-5xl px-5 pb-8 pt-10 sm:px-8 sm:pb-12 sm:pt-14 lg:px-12 lg:pb-16 lg:pt-20">
          <p className="mb-3 text-xs uppercase tracking-[0.28em] text-violet-400 sm:mb-4">Case Study</p>
          <h1 className="bg-gradient-to-br from-white to-neutral-400 bg-clip-text text-3xl font-semibold leading-tight text-transparent sm:text-[48px] sm:leading-[1.1]">{study.title}</h1>
          <p className="mt-3 text-sm leading-relaxed text-neutral-300 sm:mt-5 sm:text-xl">
            {study.tagline}
          </p>
        </div>

        {/* ── PROJECT METADATA STRIP ── */}
        <div className="border-b border-white/[0.06] bg-white/[0.02]">
          <div className="mx-auto grid max-w-5xl grid-cols-2 px-5 sm:px-8 lg:grid-cols-4 lg:px-12">
            {[
              { label: "Company", value: study.context.company },
              { label: "Duration", value: study.context.duration },
              { label: "Team", value: study.context.team },
              { label: "My Role", value: study.context.myRole },
            ].map(({ label, value }, i) => (
              <div key={label} className={`py-6 sm:py-8 ${i % 2 === 0 ? "pr-4 sm:pr-8" : "pl-4 sm:pl-8 lg:pl-0 lg:pr-8"}`}>
                <p className="text-[10px] uppercase tracking-[0.22em] text-neutral-500">{label}</p>
                <p className="mt-2 text-xs leading-relaxed text-neutral-200 sm:text-sm">{value}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ── DESIGN HIGHLIGHTS ── */}
        {study.solutionImages.length > 0 && (
          <div className="border-b border-white/[0.06]">
            <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-14 lg:px-12">
              <p className="mb-8 text-[10px] uppercase tracking-[0.28em] text-neutral-500">Design Highlights</p>
              <div className="grid gap-3 sm:grid-cols-2 sm:gap-6">
                {study.solutionImages.map((img, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setZoomedImage(img)}
                    className="group overflow-hidden rounded-xl bg-neutral-900 sm:rounded-2xl"
                    aria-label={`View design highlight ${index + 1}`}
                  >
                    <ImageWithFallback
                      src={img}
                      alt={`${study.title} design highlight ${index + 1}`}
                      className="aspect-video w-full origin-top scale-150 object-cover object-top transition-transform duration-500 group-hover:scale-[1.6]"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── MAIN EDITORIAL CONTENT ── */}
        <div className="mx-auto max-w-5xl px-5 sm:px-8 lg:px-12">

          {/* THE PROBLEM */}
          <section className="border-b border-white/[0.06] py-12 sm:py-20">
            <p className="mb-8 text-[10px] uppercase tracking-[0.28em] text-neutral-500">The Problem</p>
            <p className="text-sm leading-[1.85] text-neutral-200 sm:text-lg sm:leading-[1.85]">{study.problem}</p>
          </section>

          {/* THE CHALLENGE */}
          <section className="border-b border-white/[0.06] py-12 sm:py-20">
            <p className="mb-8 text-[10px] uppercase tracking-[0.28em] text-neutral-500">The Challenge</p>
            <p className="border-l-2 border-fuchsia-500/40 pl-4 text-sm italic leading-[1.85] text-neutral-200 sm:pl-6 sm:text-lg sm:leading-[1.85]">{study.challenge}</p>
          </section>

          {/* MY APPROACH */}
          <section className="border-b border-white/[0.06] py-12 sm:py-20">
            <p className="mb-8 text-[10px] uppercase tracking-[0.28em] text-neutral-500">My Approach</p>
            <div className="space-y-12 sm:space-y-16">
              {study.approach.map((step, index) => (
                <div key={index}>
                  {/* Icon + number + phase name */}
                  <div className="mb-4 flex items-center gap-3">
                    <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl border border-violet-500/20 bg-violet-500/10 sm:h-9 sm:w-9">
                      <step.icon className="h-3.5 w-3.5 text-violet-300 sm:h-4 sm:w-4" />
                    </div>
                    <span className="text-base font-bold text-violet-400">0{index + 1}</span>
                    <h3 className="text-sm font-medium text-white sm:text-base">{step.phase}</h3>
                  </div>
                  {/* Description + details */}
                  <p className="text-sm leading-[1.85] text-neutral-200 sm:text-lg">{step.description}</p>
                  <ul className="mt-5 space-y-3">
                    {step.details.map((detail, i) => (
                      <li key={i} className="flex gap-3 text-sm leading-relaxed text-neutral-400 sm:gap-4">
                        <span className="mt-0.5 text-violet-500/50">/</span>
                        <span>{detail}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          {/* SIGNALS & FEEDBACK */}
          {!!study.evidence?.length && (
            <section className="border-b border-white/[0.06] py-12 sm:py-20">
              <p className="mb-8 text-[10px] uppercase tracking-[0.28em] text-neutral-500">Signals & Feedback</p>
              <div className="grid gap-10 sm:grid-cols-3 sm:gap-8">
                {study.evidence.map((item, index) => (
                  <div key={index}>
                    <div className="mb-3 inline-flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      <p className="text-sm font-medium text-white sm:text-base">{item.signal}</p>
                    </div>
                    <p className="text-sm leading-relaxed text-neutral-400">{item.description}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* AI PRODUCT DECISIONS */}
          {!!study.aiBehaviorDecisions?.length && (
            <section className="border-b border-white/[0.06] py-12 sm:py-20">
              <p className="mb-8 text-[10px] uppercase tracking-[0.28em] text-neutral-500">AI Product Decisions</p>
              <ol className="space-y-8">
                {study.aiBehaviorDecisions.map((decision, index) => (
                  <li key={index}>
                    <span className="mb-2 block text-[10px] uppercase tracking-[0.22em] text-violet-400/70">
                      Decision {String(index + 1).padStart(2, "0")}
                    </span>
                    <p className="text-sm leading-[1.85] text-neutral-200 sm:text-lg">{decision}</p>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* PROCESS & ITERATION */}
          {study.processImages.length > 0 && (
            <section className="border-b border-white/[0.06] py-12 sm:py-20">
              <p className="mb-8 text-[10px] uppercase tracking-[0.28em] text-neutral-500">Process & Iteration</p>
              <div className="grid gap-8 sm:grid-cols-2 sm:gap-8">
                {study.processImages.map((img, index) => (
                  <div key={index}>
                    <button
                      type="button"
                      onClick={() => setZoomedImage(img.url)}
                      className="group block w-full overflow-hidden rounded-xl sm:rounded-2xl"
                      aria-label={`Open ${img.phase} process image`}
                    >
                      <div className="overflow-hidden rounded-xl bg-neutral-900 sm:rounded-2xl">
                        <ImageWithFallback
                          src={img.url}
                          alt={img.caption}
                          className="aspect-video w-full origin-top scale-150 object-cover object-top transition-transform duration-500 group-hover:scale-[1.6]"
                        />
                      </div>
                    </button>
                    <div className="mt-3 sm:mt-4">
                      <p className="mb-1.5 text-sm font-medium text-white sm:text-base">{img.phase}</p>
                      <p className="text-sm leading-relaxed text-neutral-400">{img.caption}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* LAUNCH EVIDENCE */}
          {!!study.launchEvidence?.length && (
            <section className="border-b border-white/[0.06] py-12 sm:py-20">
              <p className="mb-8 text-[10px] uppercase tracking-[0.28em] text-neutral-500">Launch Evidence</p>
              <div className="grid gap-10 sm:grid-cols-3 sm:gap-8">
                {study.launchEvidence.map((item, index) => (
                  <div key={index}>
                    <div className="mb-3 inline-flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      <p className="text-sm font-medium text-white sm:text-base">{item.signal}</p>
                    </div>
                    <p className="text-sm leading-relaxed text-neutral-400">{item.description}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* KEY INSIGHT */}
          <section className="border-b border-white/[0.06] py-12 sm:py-20">
            <p className="mb-8 text-[10px] uppercase tracking-[0.28em] text-neutral-500">Key Insight</p>
            <blockquote className="rounded-2xl border border-violet-500/20 bg-violet-500/[0.06] p-6 sm:p-8 lg:p-10">
              <span
                className="mb-4 block select-none font-serif text-4xl leading-none text-violet-400/60 sm:text-5xl"
                aria-hidden
              >
                "
              </span>
              <p className="text-lg leading-[1.7] text-neutral-100 sm:text-2xl sm:leading-[1.7] lg:text-3xl lg:leading-[1.6]">
                {study.keyInsight}
              </p>
            </blockquote>
          </section>

          {/* THE SOLUTION */}
          <section className="border-b border-white/[0.06] py-12 sm:py-20">
            <p className="mb-8 text-[10px] uppercase tracking-[0.28em] text-neutral-500">The Solution</p>
            <p className="whitespace-pre-line text-sm leading-[1.85] text-neutral-200 sm:text-lg sm:leading-[1.85]">
              {study.solution}
            </p>
          </section>

          {/* IMPACT & OUTCOMES */}
          <section className="border-b border-white/[0.06] py-12 sm:py-20">
            <p className="mb-8 text-[10px] uppercase tracking-[0.28em] text-neutral-500">Impact & Outcomes</p>
            <div className="grid gap-10 sm:grid-cols-2 sm:gap-x-16 sm:gap-y-14">
              {study.outcomes.map((outcome, index) => (
                <div key={index}>
                  <div className="mb-3 inline-flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    <p className="text-sm font-medium text-white sm:text-base">{outcome.metric}</p>
                  </div>
                  <p className="text-sm leading-relaxed text-neutral-400">{outcome.description}</p>
                </div>
              ))}
            </div>
          </section>

          {/* WHAT I LEARNED */}
          <section className="py-12 sm:py-20">
            <p className="mb-8 text-[10px] uppercase tracking-[0.28em] text-neutral-500">What I Learned</p>
            <ul className="space-y-8">
              {study.learnings.map((learning, index) => (
                <li key={index}>
                  <span className="mb-2 block text-base font-bold text-violet-400">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <p className="text-sm leading-[1.85] text-neutral-200 sm:text-lg">{learning}</p>
                </li>
              ))}
            </ul>
          </section>

        </div>

        {/* Footer nav */}
        <div className="border-t border-white/[0.06]">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-6 sm:px-8 sm:py-8 lg:px-12">
            <button
              type="button"
              onClick={() => navigate("/")}
              className="flex items-center gap-2 text-sm text-neutral-400 transition-colors hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to projects
            </button>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="text-sm text-neutral-400 transition-colors hover:text-white"
            >
              Scroll to top
            </button>
          </div>
        </div>

      </div>

      {/* Image zoom dialog */}
      {zoomedImage && (
        <Dialog open={!!zoomedImage} onOpenChange={handleCloseImage}>
          <DialogContent className="max-h-[96vh] max-w-[min(1400px,calc(100vw-16px))] overflow-hidden border border-white/10 bg-neutral-950 p-0 sm:max-w-[min(1400px,calc(100vw-48px))]">
            <DialogTitle className="sr-only">Design mockup</DialogTitle>
            <DialogDescription className="sr-only">Expanded design mockup view.</DialogDescription>
            <div className="max-h-[calc(96vh-72px)] overflow-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              <img
                src={zoomedImage}
                alt="Zoomed design mockup"
                className="h-auto w-full object-contain transition-transform duration-200"
                style={{ transform: `scale(${imageScale})`, transformOrigin: "top left" }}
              />
            </div>
            <div className="flex items-center justify-center gap-2 border-t border-white/10 bg-black/30 px-4 py-3">
              <button
                className="rounded-full border border-white/10 bg-white/5 p-2 transition-colors hover:bg-white/10 disabled:opacity-50"
                onClick={handleZoomOut}
                disabled={imageScale <= 1}
              >
                <ZoomOut className="h-5 w-5 text-white" />
              </button>
              <span className="min-w-[3.25rem] rounded-full border border-white/10 bg-white/5 px-3 py-1 text-center text-xs text-white">
                {Math.round(imageScale * 100)}%
              </span>
              <button
                className="rounded-full border border-white/10 bg-white/5 p-2 transition-colors hover:bg-white/10 disabled:opacity-50"
                onClick={handleZoomIn}
                disabled={imageScale >= 3}
              >
                <ZoomIn className="h-5 w-5 text-white" />
              </button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
