/**
 * Case-study page behaviour: scroll progress bar + on-enter reveals.
 *
 * Ported from the DC build's `Case *.dc.html` logic class. Same effects, but
 * without the framework wrapper — this talks to the DOM directly.
 */
export function initCaseStudy(): void {
  const progress = document.querySelector<HTMLElement>("[data-progress]");

  const onScroll = () => {
    if (!progress) return;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    progress.style.transform = `scaleX(${Math.min(1, window.scrollY / max).toFixed(4)})`;
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (reduce) return;

  const els = document.querySelectorAll<HTMLElement>("[data-cu-reveal]");
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        (e.target as HTMLElement).style.animation = "cuRise 0.7s cubic-bezier(0.22,1,0.36,1) both";
        io.unobserve(e.target);
      }
    },
    { threshold: 0.12 },
  );
  els.forEach((el) => {
    el.style.opacity = "0";
    io.observe(el);
  });
}
