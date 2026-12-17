/** Time spent actually looking at the introductions. Both maps already
 * have frame loops; never advance from a wall clock or a background tab. */
export const VISIT_MS = 3000;

export function tourClock(paused = false) {
  let previous: number | undefined;
  let elapsed = 0;
  return {
    get paused() {
      return paused;
    },
    get progress() {
      return elapsed / VISIT_MS;
    },
    setPaused(value: boolean) {
      paused = value;
      previous = undefined;
    },
    reset() {
      previous = undefined;
      elapsed = 0;
    },
    tick(now: number, reading: boolean) {
      const delta = previous === undefined ? 0 : now - previous;
      previous = paused || reading ? undefined : now;
      if (paused || reading || delta <= 0 || delta > 500) return false;
      elapsed += delta;
      if (elapsed < VISIT_MS) return false;
      elapsed = 0;
      return true;
    },
  };
}

export function attachTour(
  button: HTMLButtonElement,
  en: boolean,
  reduced: boolean,
  wake?: () => void
) {
  const clock = tourClock(reduced);
  button.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true">
    <circle cx="16" cy="16" r="13.25" opacity=".32"/>
    <circle class="tour-time" cx="16" cy="16" r="13.25" pathLength="100" stroke-dasharray="100" transform="rotate(-90 16 16)"/>
    <path class="tour-pause" d="M12 10.5h2.7v11H12zm5.3 0H20v11h-2.7z"/>
    <path class="tour-play" d="M12.5 9.6 23 16l-10.5 6.4z"/>
    </svg>`;
  const arc = button.querySelector<SVGCircleElement>(".tour-time")!;
  let last = -1;
  function update() {
    const step = Math.round(clock.progress * 100);
    if (step !== last) arc.style.strokeDashoffset = String(100 - step);
    last = step;
  }
  function render() {
    const label = clock.paused
      ? en
        ? "Play member slideshow"
        : "播放成员轮播"
      : en
        ? "Pause member slideshow"
        : "暂停成员轮播";
    button.dataset.paused = String(clock.paused);
    button.setAttribute("aria-label", label);
    button.title = label;
    update();
  }
  function setPaused(value: boolean) {
    clock.setPaused(value);
    render();
    wake?.();
  }
  button.onclick = () => setPaused(!clock.paused);
  render();
  return {
    setPaused,
    get progress() {
      return clock.progress;
    },
    get paused() {
      return clock.paused;
    },
    reset() {
      clock.reset();
      update();
    },
    tick(now: number, reading: boolean) {
      const change = clock.tick(now, reading || document.hidden);
      update();
      return change;
    },
    dispose() {
      button.onclick = null;
    },
  };
}
