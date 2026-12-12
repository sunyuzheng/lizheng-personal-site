import { neighboursForPair, TINT } from "./relationships";
import { resolvePair } from "./pair-link";
import { distantPaths } from "./nightscape";
import { calendar, type Community } from "./data";
import type { SkylineLayout } from "./embed";
import { formatNumber, type Copy } from "./copy";

export const PAIR_MS = 4000;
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

/** CSS pixel placement. The mobile caption gets a row of its own. On desktop
 * it can occupy the unused sky to the right of the introduction. */
export function pairPosition({
  w,
  h,
  ground,
  x,
  y,
  r,
  s,
  tabsRight,
  tabsBottom,
  labelWidth,
  labelHeight,
}: {
  w: number;
  h: number;
  ground: number;
  x: number;
  y: number;
  r: number;
  s: number;
  tabsRight: number;
  tabsBottom: number;
  labelWidth: number;
  labelHeight: number;
}) {
  const compact = h < 550;
  const phone = w <= 760 && h > 490;
  const natural = Math.min(
    ground * (phone ? 0.535 : 0.49),
    Math.min(y, s) - (compact ? 48 : 64)
  );
  const gap = Math.max(12, Math.min(24, h * 0.023));
  const rowTop = Math.max(
    tabsBottom + gap,
    Math.min(natural - labelHeight - 14, tabsBottom + 36)
  );
  const peak = phone
    ? Math.max(
        natural,
        rowTop + labelHeight + 13,
        Math.min(y - 34, s - 34, rowTop + labelHeight + 66)
      )
    : natural;
  const naturalCentre = Math.max(w * 0.39, Math.min(w * 0.61, (x + r) / 2));
  const beside = peak - (compact ? 5 : 19) - labelHeight < tabsBottom + 14;
  const centre = Math.min(
    w - labelWidth / 2 - 12,
    Math.max(naturalCentre, beside ? tabsRight + 26 + labelWidth / 2 : 0)
  );
  return { peak, centre, rowTop };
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
  // Keep the first view continuous with a homepage click, even if this pair
  // falls outside the composition constraints for the automatic rotation.
  function selectLink(hash: string) {
    const found = resolvePair(c, hash);
    if (!found) return false;
    let { a, b, pair } = found;
    if (layout.winX[a] > layout.winX[b]) [a, b] = [b, a];
    const at = choices.findIndex(choice => choice.pair === pair);
    if (at >= 0) choices.splice(at, 1);
    choices.unshift({ a, b, pair, score: 0 });
    return true;
  }
  selectLink(location.hash);
  let index = 0;
  const label = (i: number) => {
    const { year, month } = calendar(c, i);
    return t.month(year, month);
  };
  const background = document.createElement("canvas");
  host.prepend(background);
  // Reserve these relations for the window-to-window layer so a gold pair
  // never also gets a second, green roof-to-roof arc.
  const foreground = new Set(choices.map(p => p.pair));
  for (const { a, b } of choices)
    for (const member of [a, b])
      for (let k = c.offsets[member]; k < c.offsets[member + 1]; k++)
        foreground.add(c.adjacency[k]);
  distantPaths(background, c, layout, foreground);
  const names = host.querySelectorAll<HTMLButtonElement>(".endpoint");
  const buttons = modal.querySelectorAll<HTMLButtonElement>("[data-go]");
  const relation = modal.querySelector<HTMLElement>(".relation")!;
  const caption = host.querySelector<HTMLButtonElement>(".caption")!;
  modal.querySelector("h2")!.textContent = zh
    ? "两个人的来往"
    : "Their interactions";
  modal.querySelector(".pair-close")!.setAttribute("aria-label", t.close);
  const filters = document.getElementById("activity")!;
  const actions = document.getElementById("pair-actions")!;
  const intro = document.querySelector<HTMLElement>(".intro")!;
  const lede = intro.querySelector<HTMLElement>(".lede")!;
  const route = host.querySelector<SVGPathElement>("#route")!;
  const network = host.querySelector<SVGGElement>(".network")!;
  const dot = host.querySelector<SVGCircleElement>(".spark")!;
  let lastNetwork = "";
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
    const first = label(c.pairFirst[pair]);
    const last = label(c.pairLast[pair]);
    const comments = c.pairComments[pair],
      likes = c.likes[pair];
    const stats = t.pairDetail(comments, likes);
    caption.querySelector("small")!.textContent = zh
      ? first + "首次互动"
      : "First interaction · " + first;
    caption.querySelector("b")!.textContent = stats;
    const compact = h < 550;
    const phone = w <= 760 && h > 490;
    const tabs = filters.getBoundingClientRect();
    // In phone browsers text can wrap differently at identical viewport sizes.
    // The bottom of the real filter row is the start of the next row.
    const captionHeight = Math.max(caption.offsetHeight, 42);
    const coords = pairPosition({
      w,
      h,
      ground: g,
      x,
      y,
      r,
      s,
      tabsRight: phone
        ? tabs.right
        : Math.max(tabs.right, lede.getBoundingClientRect().right),
      tabsBottom: tabs.bottom,
      labelWidth: caption.offsetWidth,
      labelHeight: captionHeight,
    });
    const { peak, rowTop } = coords;
    caption.style.left = phone ? "" : coords.centre + "px";
    caption.style.top = phone
      ? rowTop + "px"
      : peak - (compact ? 5 : 19) + "px";
    if (phone) actions.style.top = rowTop + (captionHeight - 44) / 2 + "px";
    else actions.style.removeProperty("top");
    // These paths live under the interactive gold line. Rebuild only when
    // the pair or geometry changes, never on an animation frame.
    const networkKey = [pair, w, h, peak, g].join("/");
    if (lastNetwork !== networkKey) {
      lastNetwork = networkKey;
      const links = neighboursForPair(c, pair, winX, width, w <= 760 ? 8 : 14);
      const group = document.createDocumentFragment();
      const ns = "http://www.w3.org/2000/svg";
      for (const [n, link] of links.entries()) {
        const x0 = winX[link.from] / dpr,
          y0 = winY[link.from] / dpr;
        const x2 = winX[link.to] / dpr,
          y2 = winY[link.to] / dpr;
        const span = Math.abs(x2 - x0);
        const side = x0 < w / 2 ? 1 : -1;
        const cx = (x0 + x2) * 0.5 + side * Math.max(0, 20 - span * 0.42);
        const rise = Math.min(g * 0.23, 14 + span * 0.27);
        const top = Math.max(
          peak + Math.min(52, Math.max(18, (Math.min(y0, y2) - peak) * 0.37)),
          Math.min(y0, y2) - rise
        );
        const cy = Math.min(Math.min(y0, y2) - 8, 2 * top - (y0 + y2) * 0.5);
        const path = document.createElementNS(ns, "path");
        path.setAttribute(
          "d",
          "M" + x0 + " " + y0 + " Q" + cx + " " + cy + " " + x2 + " " + y2
        );
        const delay = 280 + n * 100;
        path.style.setProperty("--delay", delay + "ms");
        path.setAttribute("pathLength", "1");
        path.dataset.tie = String(link.tie);
        path.setAttribute("stroke", "rgb(" + TINT[link.tie] + ")");
        const light = document.createElementNS(ns, "circle");
        light.setAttribute("cx", String(x2));
        light.setAttribute("cy", String(y2));
        light.setAttribute("r", String(1.45 + 0.35 * link.tie));
        light.setAttribute("fill", "rgb(" + TINT[link.tie] + ")");
        light.style.setProperty("--delay", delay + 495 + "ms");
        group.append(path, light);
      }
      network.replaceChildren(group);
    }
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

      const tag = el.querySelector("span")!;
      if (tag.textContent !== c.names[member])
        tag.textContent = c.names[member];
      const degree = c.degree[member];
      const count = formatNumber(degree);
      const detail = zh
        ? "与" + count + "人有来往"
        : count + (degree === 1 ? " connection" : " connections");
      if (tag.dataset.reach !== detail) tag.dataset.reach = detail;
      el.setAttribute(
        "aria-label",
        c.names[member] + (zh ? "，" : ", ") + detail
      );
      const split = Math.max(0.31 * w, Math.min(0.69 * w, (x + r) / 2));
      tag.style.maxWidth =
        Math.min(w * 0.42, (i ? w - split : split) - 14) + "px";
      const half = tag.offsetWidth / 2;
      const tagHeight = tag.offsetHeight || 39;
      const minTop = phone
        ? rowTop + captionHeight + 16
        : peak + (compact ? 1 : 4);
      const lift = Math.min(offset, top - minTop - tagHeight);
      // On a short screen a window can be level with the caption. In that
      // case label it on the other side of the light, still pointing to it.
      const below = phone && lift < 10;
      el.classList.toggle("below", below);
      el.style.setProperty(
        "--lift",
        (below ? Math.max(13, minTop - top) : Math.max(10, lift)) + "px"
      );
      // A linked pair may both be on the same side of the city.
      const mid = split;
      const margin = 8;
      const preferred = left + (phone ? (i ? 1 : -1) * 12 : 0);
      const bound = i
        ? Math.max(mid + half + 4, preferred)
        : Math.min(mid - half - 4, preferred);
      tag.style.left =
        Math.min(w - half - margin, Math.max(half + margin, bound)) -
        left +
        "px";
      el.onclick = () => open(member, i ? a : b);
      const joined = label(c.joined[member]);
      buttons[i].children[0].textContent = c.names[member];
      buttons[i].children[1].textContent = zh
        ? joined + "加入"
        : "Joined " + joined;
      buttons[i].onclick = () => {
        modal.close();
        open(member, i ? a : b);
      };
    });
    relation.textContent = t.ties[c.tie[pair] - 1];
    relation.style.color = "rgb(" + TINT[c.tie[pair]] + ")";
    modal.querySelector(".pair-total")!.textContent = stats;
    modal.querySelector(".dates")!.textContent =
      first === last
        ? first
        : zh
          ? "首次 " + first + " · 最近 " + last
          : "First " + first + " · Last " + last;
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
  let heldAt: number | null = null;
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
    heldAt = null;
    if (fading) {
      fading = false;
      host.classList.remove("fading");
    }
  };
  const setPaused = (value: boolean) => {
    defer();
    paused = value;
    host.classList.toggle("paused", value);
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

  // Hold the countdown while reading or pressing, without restarting on each tap.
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
  });
  for (const event of ["pointerup", "pointercancel"] as const)
    document.addEventListener(event, e => pointers.delete(e.pointerId));
  window.addEventListener("blur", () => {
    pointers.clear();
    hovered = false;
  });
  document.addEventListener("visibilitychange", () => {
    pointers.clear();
    defer();
  });

  const next = () => {
    if (!canRotate) return;
    defer();
    index = (index + 1) % choices.length;
    if (visible) draw();
    // Restart the trace, but leave the label opacity transition alone.
    for (const animation of route.ownerSVGElement!.getAnimations({
      subtree: true,
    }))
      if (animation instanceof CSSAnimation) animation.currentTime = 0;
  };
  // Reflow only when geometry changes. Pair changes never rebuild the skyline.
  const observer = new ResizeObserver(() => {
    if (visible) draw();
  });
  for (const item of [
    intro,
    filters,
    caption,
    ...Array.from(names, el => el.querySelector("span")!),
  ])
    observer.observe(item);
  return {
    available: choices.length > 0,
    restore(hash: string) {
      if (!selectLink(hash)) return false;
      defer();
      index = 0;
      if (visible) draw();
      return true;
    },
    canRotate,
    resize(next: SkylineLayout) {
      layout = next;
      lastNetwork = "";
      distantPaths(background, c, next, foreground);
      if (visible) draw();
    },
    next,
    show(on: boolean, now: number, busy = false) {
      const show = on && !!choices.length;
      if (show !== visible) {
        visible = show;
        host.hidden = !visible;
        city.classList.toggle("featured", visible);
        if (visible) draw();
      }
      if (!visible || !canRotate || paused || document.hidden) {
        if (due) defer();
        return;
      }
      const focus = document.activeElement;
      if (
        busy ||
        hovered ||
        pointers.size ||
        modal.open ||
        ((host.contains(focus) || growth === focus) &&
          focus?.matches(":focus-visible"))
      ) {
        if (due && heldAt === null) {
          heldAt = now;
          ring?.pause();
          fading = false;
          host.classList.remove("fading");
        }
        return;
      }
      if (heldAt !== null) {
        due += now - heldAt;
        heldAt = null;
        ring?.play();
      }
      if (!due) {
        due = now + PAIR_MS;
        // The ring signals an upcoming change even before the first pair turns.
        if (!reducedMotion)
          ring = elapsed.animate({ strokeDashoffset: [1, 0] }, PAIR_MS);
      }
      if (now >= due) next();
      else if (!fading && !reducedMotion && due - now <= 130) {
        fading = true;
        host.classList.add("fading");
      }
    },
  };
}
