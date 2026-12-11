/**
 * One project, large: its picture, its title, who made it, and the way to the post.
 * Arrow keys and the side buttons step through the wall in the order shown.
 */
import { pageKey, tagged } from "@shared/outbound";
import type { WallFile } from "@shared/project-wall";
import { escapeHtml, formatDay, pageUrl, pictureUrl, postUrl } from "./data";

export function mountLightbox(file: WallFile, box: HTMLElement) {
  const picture = box.querySelector<HTMLElement>("[data-box=picture]")!;
  const side = box.querySelector<HTMLElement>("[data-box=side]")!;
  let list: number[] = [];
  let at = 0;
  let returnTo: HTMLElement | null = null;

  function draw() {
    const item = file.items[list[at]];
    if (!item) return;
    picture.innerHTML = `<img src="${pictureUrl(item, "l")}" alt="${escapeHtml(item.n)}" style="background:${item.col}">`;
    const author =
      item.u && /^[a-z0-9]{4,24}$/i.test(item.u)
        ? `<a href="https://city.lizheng.ai/#${item.u}" target="_blank" rel="noopener">${escapeHtml(item.a)} ↗</a>`
        : escapeHtml(item.a);
    side.innerHTML =
      `<p class="when">${formatDay(item.d)}</p>` +
      `<h3>${escapeHtml(item.n)}</h3>` +
      `<p class="who">${item.a ? `<b>${author}</b> 做的` : ""}${item.a && item.c ? " · " : ""}${item.c ? `${item.c}条评论` : ""}</p>` +
      (item.t.length
        ? `<p class="tags">${item.t.map(topic => `<span>${escapeHtml(topic)}</span>`).join("")}</p>`
        : "") +
      `<p class="ways"><a class="open" href="${escapeHtml(tagged(postUrl(item), pageKey(location.pathname, location.hostname)))}" target="_blank" rel="noopener">打开原帖</a><a class="more" href="${pageUrl(item)}">这个项目的页面</a></p>`;
  }
  function step(by: number) {
    if (!list.length) return;
    at = (at + by + list.length) % list.length;
    draw();
  }
  function close() {
    if (box.hidden) return;
    box.hidden = true;
    document.documentElement.classList.remove("boxed");
    returnTo?.focus({ preventScroll: true });
    returnTo = null;
  }

  box.querySelector("[data-box=close]")!.addEventListener("click", close);
  box
    .querySelector("[data-box=prev]")!
    .addEventListener("click", () => step(-1));
  box
    .querySelector("[data-box=next]")!
    .addEventListener("click", () => step(1));
  box.addEventListener("click", event => {
    const target = event.target as HTMLElement;
    if (
      target === box ||
      target.dataset.box === "picture" ||
      target.classList.contains("stagebox")
    )
      close();
  });
  window.addEventListener("keydown", event => {
    if (box.hidden) return;
    if (event.key === "Escape") close();
    else if (event.key === "ArrowLeft") step(-1);
    else if (event.key === "ArrowRight") step(1);
  });
  // A sideways swipe on the picture steps too.
  let startX = 0,
    startY = 0;
  picture.addEventListener(
    "touchstart",
    event => {
      startX = event.touches[0].clientX;
      startY = event.touches[0].clientY;
    },
    { passive: true }
  );
  picture.addEventListener(
    "touchend",
    event => {
      const dx = event.changedTouches[0].clientX - startX,
        dy = event.changedTouches[0].clientY - startY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5)
        step(dx < 0 ? 1 : -1);
    },
    { passive: true }
  );

  return {
    open(index: number, order: number[]) {
      list = order.includes(index) ? order : [index];
      at = Math.max(0, list.indexOf(index));
      returnTo =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      draw();
      box.hidden = false;
      document.documentElement.classList.add("boxed");
      box.focus({ preventScroll: true });
    },
  };
}
