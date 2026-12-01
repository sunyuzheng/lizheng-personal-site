/**
 * The wall below the opening: every project's picture, whole, newest first.
 *
 * Pictures sit in rows that run edge to edge. A row is as tall as its pictures
 * deserve: the best-looking of each month share tall rows of two or three,
 * ordinary ones medium rows, plain screenshots a thin strip. Nothing is
 * cropped (a very long screenshot keeps its top, cut by the daily build) and
 * nothing is left empty.
 */
import type { WallFile, WallItem } from "@shared/project-wall";
import { escapeHtml, pageUrl, pictureUrl } from "./data";

export const FILTERS: [
  key: string,
  label: string,
  test: (item: WallItem) => boolean,
][] = [
  ["all", "全部", () => true],
  ["paid", "已有人付费", item => item.t.includes("已有付费")],
  ["open", "开源", item => item.t.includes("开源项目")],
  ["side", "副业在做", item => item.t.includes("副业在做")],
];

/** 3: the best pictures of a month; 2: the next; 1: ordinary; 0: plain screenshots. */
const tier = (item: WallItem) =>
  item.f === 2 ? 3 : item.f === 1 ? 2 : item.sc < 0.22 ? 0 : 1;

function rowsHtml(
  file: WallFile,
  indices: number[],
  width: number,
  narrow: boolean
) {
  const gap = narrow ? 6 : 10;
  const target = narrow
    ? [84, 124, 210, 250]
    : width > 1500
      ? [150, 205, 380, 500]
      : [132, 184, 340, 450];
  const waiting: number[][] = [[], [], [], []];
  const aspect = [0, 0, 0, 0];
  let html = "";
  const emit = (list: number[], height: number, full: boolean) => {
    html += `<div class="row" style="height:${height.toFixed(1)}px${full ? "" : ";justify-content:flex-start"}">`;
    for (const index of list) {
      const item = file.items[index];
      const title = escapeHtml(item.n);
      html +=
        `<a class="tile${height > 300 ? " big" : ""}" href="${pageUrl(item)}" data-index="${index}" style="width:${(item.ar * height).toFixed(1)}px;background:${item.col}">` +
        `<img loading="lazy" decoding="async" src="${pictureUrl(item, height > 250 ? "l" : "s")}" alt="${title}">` +
        `<span class="cap"><b>${title}</b>${item.a ? `<i>${escapeHtml(item.a)}</i>` : ""}</span></a>`;
    }
    html += "</div>";
  };
  const flush = (t: number) => {
    const list = waiting[t];
    if (!list.length) return;
    const height = (width - gap * (list.length - 1)) / aspect[t];
    if (height > target[t] * 1.04) return; // not full yet
    emit(list, height, true);
    waiting[t] = [];
    aspect[t] = 0;
  };
  for (const index of indices) {
    const t = tier(file.items[index]);
    waiting[t].push(index);
    aspect[t] += file.items[index].ar;
    flush(t);
  }
  // What is left at the end: neighbours of similar size share a last row, so it is full too.
  [waiting[3].concat(waiting[2]), waiting[1].concat(waiting[0])].forEach(
    (list, i) => {
      if (!list.length) return;
      const total = list.reduce((sum, index) => sum + file.items[index].ar, 0);
      const wanted = target[i ? 1 : 2];
      const height = (width - gap * (list.length - 1)) / total;
      if (height <= wanted * 1.6) emit(list, height, true);
      else emit(list, wanted, false);
    }
  );
  return `<div class="rows" style="--gap:${gap}px">${html}</div>`;
}

const hundreds = (count: number) => `${Math.floor(count / 100) * 100}多个`;

export interface GalleryState {
  filter: string;
  query: string;
}

/**
 * Draws the wall into `host` and returns the indices shown, in order (the lightbox steps
 * through them). With no filter the wall is grouped by year under large numerals.
 */
export function drawGallery(
  file: WallFile,
  host: HTMLElement,
  width: number,
  state: GalleryState
) {
  const narrow = window.innerWidth < 820;
  const test =
    FILTERS.find(([key]) => key === state.filter)?.[2] ?? (() => true);
  const query = state.query.toLowerCase();
  const order: number[] = [];
  file.items.forEach((item, index) => {
    if (
      test(item) &&
      (!query || `${item.n} ${item.a}`.toLowerCase().includes(query))
    )
      order.push(index);
  });
  if (state.filter === "all" && !query) {
    const thisYear = file.asOf.slice(0, 4);
    const years = [
      ...new Set(order.map(index => file.items[index].d.slice(0, 4))),
    ]
      .sort()
      .reverse();
    host.innerHTML = years
      .map(year => {
        const count = file.years[year] ?? 0;
        // The running year is rounded down to the hundred, so the page is not restating a count every day.
        const label =
          year === thisYear
            ? count >= 100
              ? hundreds(count)
              : ""
            : `${count}个`;
        return (
          `<h2 class="year"><span class="y">${year}</span>${label ? `<span class="yc">${label}</span>` : ""}</h2>` +
          rowsHtml(
            file,
            order.filter(index => file.items[index].d.startsWith(year)),
            width,
            narrow
          )
        );
      })
      .join("");
  } else if (order.length) {
    host.innerHTML = rowsHtml(file, order, width, narrow).replace(
      'class="rows"',
      'class="rows flat"'
    );
  } else {
    host.innerHTML = `<p class="none">没有找到。换个词试试。</p>`;
  }
  // Pictures fade in over their average colour.
  host.querySelectorAll<HTMLImageElement>(".tile img").forEach(image => {
    if (image.complete && image.naturalWidth) image.classList.add("in");
    else
      image.addEventListener("load", () => image.classList.add("in"), {
        once: true,
      });
  });
  return order;
}
