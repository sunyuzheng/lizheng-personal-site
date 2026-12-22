export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Scroll to an element by id, honoring the reduced-motion preference. A chapter on the way may
 * take its final height only as it comes into view (the project wall does), which moves the
 * target after the browser has settled where to stop; so once the page is still, the target is
 * put in place again if it is off. Any sign of the reader's own scrolling calls that off.
 */
export function scrollToSection(id: string) {
  const target = document.getElementById(id);
  if (!target) return;
  const go = () =>
    target.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block: "start",
    });
  go();

  const ways = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
  let last = NaN;
  let checks = 0;
  const stop = () => {
    clearInterval(timer);
    ways.forEach(way => removeEventListener(way, stop));
  };
  const timer = setInterval(() => {
    const top = target.getBoundingClientRect().top;
    if (++checks > 20) return stop();
    if (top !== last) {
      last = top;
      return;
    }
    stop();
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    if (Math.abs(top - margin) > 2) go();
  }, 150);
  ways.forEach(way => addEventListener(way, stop, { passive: true }));
}
