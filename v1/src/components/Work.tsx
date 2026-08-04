import { motion } from "motion/react";
import gsap from "gsap";
import { ArrowRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ImageWithFallback } from "./ImageWithFallback";
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "./ui/carousel";
import { ScrambleText } from "./ScrambleText";
import { caseStudies, type CaseStudy } from "../data/caseStudies";

function CaseStudyCard({
  study,
  index,
  onOpen,
}: {
  study: CaseStudy;
  index: number;
  onOpen: () => void;
}) {
  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.45, delay: index * 0.08 }}
      onClick={onOpen}
      className="group flex h-full flex-col overflow-hidden rounded-[28px] border border-white/10 bg-white/[0.03] text-left transition-all duration-300 hover:-translate-y-1 hover:border-white/20 hover:bg-white/[0.05]"
    >
      <div className="relative aspect-[4/3] overflow-hidden border-b border-white/10 bg-neutral-900">
        <ImageWithFallback
          src={study.heroImage}
          alt={study.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-neutral-950/25 to-transparent" />
      </div>

      <div className="flex flex-1 flex-col gap-6 p-6 sm:p-7">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs uppercase tracking-[0.24em] text-neutral-500">Case Study {index + 1}</span>
            <ArrowRight className="h-4 w-4 text-neutral-500 transition-transform duration-300 group-hover:translate-x-1 group-hover:text-white" />
          </div>
          <div>
            <h3 className="text-2xl text-white sm:text-[1.75rem]">{study.title}</h3>
            <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-neutral-200 sm:text-[15px]">
              {study.tagline}
            </p>
          </div>
        </div>

        <div className="grid gap-3 border-t border-white/10 pt-5 text-sm text-neutral-400">
          <div className="flex items-start justify-between gap-4">
            <span className="text-neutral-500">Company</span>
            <span className="max-w-[70%] text-right text-neutral-300">{study.context.company}</span>
          </div>
          <div className="flex items-start justify-between gap-4">
            <span className="text-neutral-500">Duration</span>
            <span className="text-right text-neutral-300">{study.context.duration}</span>
          </div>
          <div className="flex items-start justify-between gap-4">
            <span className="text-neutral-500">Role</span>
            <span className="max-w-[70%] text-right text-neutral-300">{study.context.myRole}</span>
          </div>
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-white/10 pt-5 text-sm text-neutral-400">
          <span>Open full details</span>
          <span className="text-neutral-500">{study.outcomes.length} outcomes</span>
        </div>
      </div>
    </motion.button>
  );
}

export function Work() {
  const navigate = useNavigate();
  const [carouselApi, setCarouselApi] = useState<CarouselApi>();
  const [activeCardIndex, setActiveCardIndex] = useState(1);
  const cardShellRefs = useRef<(HTMLDivElement | null)[]>([]);
  const autoScrollRef = useRef<gsap.core.Tween | null>(null);

  const setCardShellRef = useCallback((node: HTMLDivElement | null, index: number) => {
    cardShellRefs.current[index] = node;
  }, []);

  useEffect(() => {
    if (!carouselApi) return;

    const syncActiveCard = () => {
      setActiveCardIndex(carouselApi.selectedScrollSnap());
    };

    carouselApi.scrollTo(1, true);
    syncActiveCard();
    carouselApi.on("select", syncActiveCard);
    carouselApi.on("reInit", syncActiveCard);

    return () => {
      carouselApi.off("select", syncActiveCard);
      carouselApi.off("reInit", syncActiveCard);
    };
  }, [carouselApi]);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    cardShellRefs.current.forEach((card, index) => {
      if (!card) return;
      const isActive = index === activeCardIndex;
      gsap.to(card, {
        y: isActive ? -12 : 22,
        scale: isActive ? 1.08 : 0.86,
        opacity: isActive ? 1 : 0.5,
        filter: isActive ? "brightness(1.03) saturate(1)" : "brightness(0.62) saturate(0.75)",
        duration: reduceMotion ? 0 : 0.75,
        ease: "power3.out",
        overwrite: "auto",
      });
    });
  }, [activeCardIndex]);

  useEffect(() => {
    autoScrollRef.current?.kill();

    if (!carouselApi) return;

    autoScrollRef.current = gsap.delayedCall(2.8, function autoAdvance() {
      carouselApi.scrollNext();
      autoScrollRef.current = gsap.delayedCall(2.8, autoAdvance);
    });

    return () => {
      autoScrollRef.current?.kill();
      autoScrollRef.current = null;
    };
  }, [carouselApi]);

  return (
    <section id="work" className="relative px-4 py-20 sm:px-6 sm:py-32 lg:px-12 lg:py-40">
      <div className="mx-auto max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mb-16 sm:mb-20"
        >
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 backdrop-blur-sm">
            <span className="text-sm text-neutral-300">Case Studies</span>
          </div>

          <h2 className="mb-6 text-5xl lg:text-7xl">
            <ScrambleText text="How I" />{" "}
            <ScrambleText
              text="Think & Work"
              delay={0.12}
              className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-pink-400 bg-clip-text text-transparent"
            />
          </h2>

          <p className="max-w-2xl text-lg leading-relaxed text-neutral-200 sm:text-xl">
            A quieter, more focused overview of each project. Open any case study to see the full story.
          </p>
        </motion.div>

        <Carousel
          setApi={setCarouselApi}
          opts={{
            align: "center",
            loop: true,
            duration: 34,
          }}
          className="overflow-visible"
        >
          <CarouselContent className="-ml-4 py-10 sm:-ml-5 lg:-ml-6">
            {caseStudies.map((study, index) => (
              <CarouselItem
                key={study.title}
                className="basis-[78%] pl-4 sm:basis-[48%] sm:pl-5 lg:basis-1/3 lg:pl-6"
              >
                <div
                  ref={(node) => setCardShellRef(node, index)}
                  className="h-full will-change-transform"
                >
                  <CaseStudyCard
                    study={study}
                    index={index}
                    onOpen={() => navigate(`/case-study/${study.slug}`)}
                  />
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
          <div className="mt-6 flex items-center justify-center gap-2">
            {caseStudies.map((study, index) => (
              <button
                key={study.title}
                type="button"
                onClick={() => carouselApi?.scrollTo(index)}
                aria-label={`Show ${study.title} case study`}
                aria-current={activeCardIndex === index ? "true" : undefined}
                className={`h-2.5 rounded-full transition-all duration-300 ${
                  activeCardIndex === index
                    ? "w-8 bg-gradient-to-r from-violet-400 via-fuchsia-400 to-pink-400"
                    : "w-2.5 bg-white/20 hover:bg-white/40"
                }`}
              />
            ))}
          </div>
        </Carousel>
      </div>
    </section>
  );
}
