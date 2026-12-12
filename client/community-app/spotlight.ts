import { distantPaths } from "./nightscape";
import { calendar, type Community } from "./data";
import type { SkylineLayout } from "./embed";
import { formatNumber, type Copy } from "./copy";

const PAIR_MS = 8000;
const PAUSE_KEY = "city.pairs.paused";

// Use actual window positions. The two labels should clear both the buildings
// and one another even at a viewport width of 320px.
export function featuredPairs(c: Community, map: SkylineLayout) {
  const picks: { pair: number; a: number; b: number; score: number }[] = [];
  for (let pair = 0; pair < c.pairCount; pair++) {
    if (c.pairComments[pair] < 2 || !c.likes[pair]) continue;
    let a = c.pairA[pair],
      b = c.pairB[pair];
    if (map.winX[a] > map.winX[b]) [a, b] = [b, a];
    if (
      [a, b].some(
        i =>
          c.staff.has(i) ||
          !c.linked[i] ||
          !c.names[i] ||
          c.names[i].length > 13
      )
    )
      continue;
    const x = map.winX[a] / map.width,
      y = map.winX[b] / map.width;
    if (
      x < 0.065 ||
      x > 0.36 ||
      y < 0.61 ||
      y > 0.93 ||
      y - x < 0.46 ||
      c.names[a] === c.names[b]
    )
      continue;
    let score =
      Math.abs(x - 0.14) +
      Math.abs(y - 0.71) +
      Math.abs(map.winY[a] / map.ground - 0.81) +
      Math.abs(map.winY[b] / map.ground - 0.74);
    if (c.tie[pair] < 3) score += 0.25;
    if (c.pairFirst[pair] < Math.max(c.joined[a], c.joined[b])) continue;
    picks.push({ a, b, pair, score });
  }
  const seen = new Set<number>();
  return picks
    .sort((a, b) => a.score - b.score)
    .filter(p => {
      if (seen.has(p.a) || seen.has(p.b)) return false;
      seen.add(p.a);
      seen.add(p.b);
      return true;
    });
}

export function mountSpotlight(
  c: Community,
  t: Copy,
  layout: SkylineLayout,
  open: (member: number, peer: number) => void
) {
  const city = document.getElementById("city")!;
  const host = document.getElementById("spotlight")!;
  const modal = document.querySelector<HTMLDialogElement>("#conversation")!;
  const zh = t.htmlLang !== "en";
  const choices = featuredPairs(c, layout);
  let index = 0;
  const label = (i: number) => {
    const { year, month } = calendar(c, i);
    return t.month(year, month);
  };
  const background = document.createElement("canvas");
  host.prepend(background);
  distantPaths(background, c, layout);
  const names = host.querySelectorAll<HTMLButtonElement>(".endpoint");
  const buttons = modal.querySelectorAll<HTMLButtonElement>("[data-go]");
  const caption = host.querySelector<HTMLButtonElement>(".caption")!;
  const filters = document.getElementById("activity")!;
  // A wide screen can put the first pair beside the activity controls.
  // Reserve their real width, including after a locale or font change.
  function keepClear() {
    const w = layout.width / layout.dpr;
    if (host.hidden || (w <= 760 && layout.height / layout.dpr > 490)) return;
    const tabs = filters.getBoundingClientRect();
    const box = caption.getBoundingClientRect();
    if (
      tabs.width &&
      box.top < tabs.bottom + 12 &&
      box.left < tabs.right + 32
    ) {
      caption.style.left =
        Math.min(w - box.width / 2 - 12, tabs.right + 32 + box.width / 2) +
        "px";
    }
  }
  const route = host.querySelector<SVGPathElement>("#route")!;
  const dot = host.querySelector<SVGCircleElement>(".spark")!;
  const draw = () => {
    if (!choices.length) return;
    const { a, b, pair } = choices[index];
    const { winX, winY, roofY, dpr, ground, width, height } = layout;
    const w = width / dpr,
      h = height / dpr,
      g = ground / dpr;
    const x = winX[a] / dpr,
      y = winY[a] / dpr,
      r = winX[b] / dpr,
      s = winY[b] / dpr;
    const compact = h < 550;
    const peak = Math.min(
      g * (compact ? 0.49 : w <= 760 ? 0.535 : 0.49),
      Math.min(y, s) - (compact ? 48 : 64)
    );
    const control = 2 * peak - (y + s) / 2;
    route.setAttribute("d", `M${x} ${y} Q${(x + r) / 2} ${control} ${r} ${s}`);
    const u = 0.64;
    dot.setAttribute("cx", String(x + (r - x) * u));
    dot.setAttribute(
      "cy",
      String((1 - u) ** 2 * y + 2 * u * (1 - u) * control + u * u * s)
    );
    [a, b].forEach((member, i) => {
      const el = names[i];
      const left = winX[member] / dpr,
        top = winY[member] / dpr;
      const offset = Math.max(
        compact ? 28 : 41,
        top - roofY[member] / dpr + (w < 761 ? Math.min(65, 0.09 * g) : 24)
      );
      el.style.left = left + "px";
      el.style.top = top + "px";
      el.style.setProperty(
        "--lift",
        Math.min(offset, top - peak - (compact ? 30 : 42)) + "px"
      );
      const tag = el.querySelector("span")!;
      tag.textContent = c.names[member];
      const half = Math.min(
        w * 0.21,
        (w <= 760 ? 20 : 26) +
          [...c.names[member]].reduce(
            (n, c) => n + (/[ -~]/.test(c) ? 0.31 : 0.5) * (w <= 760 ? 14 : 17),
            0
          )
      );
      tag.style.left =
        Math.min(
          w - half - 8,
          Math.max(half + 8, left + (w <= 760 ? (i ? 1 : -1) * 12 : 0))
        ) -
        left +
        "px";
      el.onclick = () => open(member, i ? a : b);
      buttons[i].textContent = c.names[member] + " ↗";
      buttons[i].onclick = () => {
        modal.close();
        open(member, i ? a : b);
      };
    });
    const first = label(c.pairFirst[pair]);
    const last = label(c.pairLast[pair]);
    const comments = c.pairComments[pair],
      likes = c.likes[pair];
    const stats = zh
      ? `${formatNumber(comments)}次评论，${formatNumber(likes)}次点赞`
      : t.pairDetail(comments, likes);
    caption.querySelector("small")!.textContent = zh
      ? first + "首次互动"
      : "First interaction · " + first;
    caption.querySelector("b")!.textContent = stats;
    caption.style.left =
      Math.max(w * 0.39, Math.min(w * 0.61, (x + r) / 2)) + "px";
    caption.style.top = peak - (compact ? 5 : w <= 760 ? 10 : 19) + "px";
    keepClear();
    modal.querySelector("h2")!.textContent = stats;
    modal.querySelector("p")!.textContent =
      first === last ? first : first + " – " + last;
  };
  caption.onclick = () => modal.showModal();
  host.querySelector<SVGUseElement>(".target")!.onclick = () =>
    modal.showModal();
  modal.querySelector("small")!.textContent = t.noteSource;
  modal.addEventListener("click", e => {
    if (e.target === modal) modal.close();
  });
  // Drive the rotation from the page frame. A new pair only touches the SVG
  // and its labels. The skyline and the distant paths stay exactly as drawn.
  const canRotate = choices.length > 1;
  const control = document.querySelector<HTMLButtonElement>("#rotation")!;
  const elapsed = control.querySelector<SVGCircleElement>(".elapsed")!;
  let ring: Animation | undefined;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const growth = document.getElementById("growth")!;
  let visible = false;
  let due = 0;
  let fading = false;
  let hovered = false;
  let reducedMotion = motion.matches;
  let pausedByUser = false;
  let paused = false;
  const pointers = new Set<number>();
  const defer = () => {
    ring?.cancel();
    ring = undefined;
    due = 0;
    if (fading) {
      fading = false;
      host.classList.remove("fading");
    }
  };
  const setPaused = (value: boolean) => {
    defer();
    paused = value;
    control.title = paused ? t.resumePairs : t.pausePairs;
    control.setAttribute("aria-label", control.title);
    control.classList.toggle("paused", paused);
  };
  try {
    pausedByUser = localStorage.getItem(PAUSE_KEY) === "1";
  } catch {
    // Storage may be disabled. The toggle still works for this visit.
  }
  setPaused(pausedByUser || reducedMotion);
  control.hidden = !canRotate;
  control.onclick = () => {
    pausedByUser = !paused;
    setPaused(pausedByUser);
    try {
      if (pausedByUser) localStorage.setItem(PAUSE_KEY, "1");
      else localStorage.removeItem(PAUSE_KEY);
    } catch {
      // Keep the in-memory choice.
    }
  };
  motion.addEventListener("change", e => {
    reducedMotion = e.matches;
    setPaused(pausedByUser || reducedMotion);
  });

  // Let the reader finish the interaction, then give them a full interval.
  // Mouse hover is separate from touch, which can leave :hover stuck on.
  for (const el of [host, growth]) {
    el.addEventListener("pointerenter", e => {
      if (e.pointerType === "mouse") hovered = true;
    });
    el.addEventListener("pointerleave", e => {
      if (e.pointerType === "mouse") hovered = false;
    });
  }
  document.addEventListener("pointerdown", e => {
    pointers.add(e.pointerId);
    defer();
  });
  for (const event of ["pointerup", "pointercancel"] as const)
    document.addEventListener(event, e => pointers.delete(e.pointerId));
  document.addEventListener("visibilitychange", () => {
    pointers.clear();
    defer();
  });
  document.addEventListener("keydown", defer);

  const next = () => {
    if (!canRotate) return;
    defer();
    index = (index + 1) % choices.length;
    draw();
    // Restart the trace, but leave the label opacity transition alone.
    for (const animation of route.ownerSVGElement!.getAnimations({
      subtree: true,
    }))
      if (animation instanceof CSSAnimation) animation.currentTime = 0;
  };
  draw();
  return {
    available: choices.length > 0,
    canRotate,
    resize(next: SkylineLayout) {
      defer();
      layout = next;
      distantPaths(background, c, next);
      draw();
    },
    next,
    show(on: boolean, now: number, busy = false) {
      const show = on && !!choices.length;
      if (show !== visible) {
        visible = show;
        host.hidden = !visible;
        if (visible) keepClear();
        city.classList.toggle("featured", visible);
      }
      if (
        !visible ||
        !canRotate ||
        paused ||
        busy ||
        hovered ||
        pointers.size ||
        document.hidden ||
        modal.open ||
        host.contains(document.activeElement) ||
        growth === document.activeElement
      ) {
        defer();
        return;
      }
      if (!due) {
        due = now + PAIR_MS;
        // The ring signals an upcoming change even before the first pair turns.
        if (!reducedMotion)
          ring = elapsed.animate({ strokeDashoffset: [1, 0] }, PAIR_MS);
      }
      if (now >= due) next();
      else if (!fading && !reducedMotion && due - now <= 260) {
        fading = true;
        host.classList.add("fading");
      }
    },
  };
}
