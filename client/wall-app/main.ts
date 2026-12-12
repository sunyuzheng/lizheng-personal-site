/**
 * www.lizheng.ai/wall — the project wall: what Superlinear Academy's members
 * have made with AI, one picture each (docs/project-wall.md).
 *
 * The page opens on 做点真东西 with the pictures drifting inside the words;
 * scrolling goes through a stroke into the wall, and below it every project
 * is laid out in rows, newest first. From the homepage's door (/wall#in) it
 * begins on the open wall. Data: scripts/build-project-wall.ts, published
 * daily; this page only reads it.
 *
 *   data.ts      the data file and where it lives
 *   hero.ts      the opening (two canvases)
 *   gallery.ts   the rows of pictures, the filters and the search
 *   lightbox.ts  one project, large
 *   glyphs.ts    the outlines of the opening words
 */
import { inject } from "@vercel/analytics";
import { projectsInWords } from "@shared/project-wall";
import { escapeHtml, formatDay, loadWall } from "./data";
import { drawGallery, FILTERS, type GalleryState } from "./gallery";
import { mountHero } from "./hero";
import { mountLightbox } from "./lightbox";
import "./style.css";

// Serif fonts load after first paint (shared with the homepage).
void import("../src/fonts.css");
if (import.meta.env.PROD) inject();

const $ = <T extends HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const clamp = (value: number, low = 0, high = 1) =>
  Math.min(high, Math.max(low, value));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Screens of scrolling it takes to push through the words (the hero's height in style.css). */
const OPENING = 1.15;
/**
 * Arriving through the homepage's door (/wall#in), the visitor is already inside: the page begins
 * on the open wall, without the words above it, so the first scroll already moves the page.
 */
const inside = location.hash === "#in";
document.documentElement.classList.toggle("inside", inside);

async function start() {
  const file = await loadWall();
  if (!file || !file.items.length) {
    document.body.classList.add("failed");
    return;
  }
  const touch = matchMedia("(hover: none)").matches;
  $("after-title").textContent =
    `${projectsInWords(file.total)}个项目，每天都有新的。`;
  $("after-note").textContent = touch
    ? "点开哪张图，就能看到是谁做的。往下，一个一个看。"
    : "停在哪张图上，就能看到是谁做的。往下，一个一个看。";
  $("foot-note").append(`更新于${formatDay(file.asOf)}`);

  const lightbox = mountLightbox(file, $("box"));
  const heroOrder = file.hero.slice();
  const tip = $("tip");
  const stage = $("stage");
  const hero = mountHero(file, {
    stage,
    wall: $<HTMLCanvasElement>("hero-wall"),
    mask: $<HTMLCanvasElement>("hero-mask"),
    side: $("side"),
    onPoint(pointed) {
      if (!pointed) {
        tip.classList.remove("show");
        return;
      }
      if (tip.dataset.index !== String(pointed.index)) {
        tip.dataset.index = String(pointed.index);
        tip.innerHTML = `<b>${escapeHtml(pointed.item.n)}</b>${pointed.item.a ? `<i>${escapeHtml(pointed.item.a)}</i>` : ""}`;
      }
      const width = tip.offsetWidth || 260,
        height = tip.offsetHeight || 60;
      tip.style.left = `${clamp(pointed.x + 18, 8, window.innerWidth - width - 8)}px`;
      tip.style.top = `${clamp(pointed.y + 22, 8, window.innerHeight - height - 8)}px`;
      tip.classList.add("show");
    },
    onOpen: index => lightbox.open(index, heroOrder),
  });

  // The wall below.
  const state: GalleryState = { filter: "all", query: "" };
  const wall = $("wall"),
    years = $("years");
  let order: number[] = [];
  const draw = () => {
    const style = getComputedStyle(wall);
    const width =
      wall.clientWidth -
      parseFloat(style.paddingLeft) -
      parseFloat(style.paddingRight);
    order = drawGallery(file, years, width, state);
  };
  const filters = $("filters");
  filters.innerHTML = FILTERS.map(
    ([key, label]) =>
      `<button type="button" data-filter="${key}" aria-pressed="${key === "all"}">${label}</button>`
  ).join("");
  filters.addEventListener("click", event => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>(
      "button[data-filter]"
    );
    if (!button) return;
    state.filter = button.dataset.filter!;
    filters
      .querySelectorAll("button")
      .forEach(other =>
        other.setAttribute("aria-pressed", String(other === button))
      );
    draw();
    if (wall.getBoundingClientRect().top < 0) wall.scrollIntoView();
  });
  $<HTMLInputElement>("search").addEventListener("input", event => {
    state.query = (event.target as HTMLInputElement).value.trim();
    draw();
  });
  $("random").addEventListener("click", () => {
    if (order.length)
      lightbox.open(order[Math.floor(Math.random() * order.length)], order);
  });
  years.addEventListener("click", event => {
    const tile = (event.target as HTMLElement).closest<HTMLAnchorElement>(
      "a.tile"
    );
    // A plain click opens the project here; with a modifier key the link opens the project's page.
    if (
      !tile ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    lightbox.open(Number(tile.dataset.index), order);
  });

  function onScroll() {
    const box = $("hero").getBoundingClientRect();
    const height = stage.clientHeight || window.innerHeight;
    const progress = inside ? 1 : clamp(-box.top / (height * OPENING));
    hero.set(progress, box.bottom > -40);
    const leaving = clamp(1 - progress * 4);
    $("side").style.opacity = String(leaving);
    $("down").style.opacity = String(leaving);
    // The line over the open wall stays until the wall below starts to cover it.
    const arrived =
      smooth(clamp((progress - 0.9) / 0.1)) *
      clamp((box.bottom - height * 0.55) / (height * 0.35));
    $("after").style.opacity = String(arrived);
    $("scrim").style.opacity = String(arrived);
    document.body.classList.toggle(
      "in-wall",
      wall.getBoundingClientRect().top < 70
    );
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  let resizing = 0,
    lastWidth = window.innerWidth;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizing);
    resizing = window.setTimeout(() => {
      hero.layout();
      // A phone's address bar sliding away changes the height only: the rows stay as they are.
      if (window.innerWidth !== lastWidth) {
        lastWidth = window.innerWidth;
        draw();
      }
      onScroll();
    }, 120);
  });
  draw();
  onScroll();
  document.body.classList.add("ready");
}

void start();
