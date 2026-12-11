import { loadWall, pageUrl, postUrl } from "../wall-app/data";
import {
  WALL_BLOB_ORIGIN,
  WALL_BLOB_DIR,
  wallPictureUrl,
} from "@shared/project-wall";
import { pageKey, tagged } from "@shared/outbound";

let wall: ReturnType<typeof loadWall> | undefined;
/** A slow or unavailable wall must never block the map or replace another person's card. */
export async function showProjects(
  element: HTMLElement,
  uid: string,
  zh: boolean,
  changed: () => void
) {
  if (!uid) return;
  const file = await (wall ??= loadWall());
  if (!file) {
    wall = undefined;
    return;
  }
  if (!element.isConnected) return;
  const items = file.items.filter(item => item.u === uid);
  if (!items.length) return;
  const title = document.createElement("h3");
  title.textContent = zh ? "分享的作品" : "Shared projects";
  element.append(title);
  for (const item of items.slice(0, 3)) {
    const row = document.createElement("article");
    const a = document.createElement("a");
    a.href = "https://www.lizheng.ai" + pageUrl(item);
    a.target = "_blank";
    a.rel = "noopener";
    const image = document.createElement("img");
    image.src = wallPictureUrl(
      item,
      "s",
      WALL_BLOB_ORIGIN + "/" + WALL_BLOB_DIR
    );
    image.alt = "";
    image.loading = "lazy";
    image.onerror = () => image.remove();
    const name = document.createElement("strong");
    name.textContent = item.n + " ↗";
    a.append(image, name);
    const discussion = document.createElement("a");
    discussion.href = tagged(
      postUrl(item),
      pageKey(location.pathname, location.hostname)
    );
    discussion.target = "_blank";
    discussion.rel = "noopener";
    discussion.textContent = zh
      ? item.c
        ? "查看" + item.c + "条评论 ↗"
        : "查看原帖 ↗"
      : item.c
        ? item.c + " comment" + (item.c === 1 ? "" : "s") + " ↗"
        : "View post ↗";
    row.append(a, discussion);
    element.append(row);
  }
  const action = element.closest(".panel")?.querySelector(".panel-actions");
  if (action) {
    const peek = document.createElement("button");
    peek.type = "button";
    peek.className = "project-peek text-button";
    peek.textContent = zh ? "看作品 ↑" : "Projects ↑";
    peek.onclick = () =>
      element
        .closest(".panel")
        ?.querySelector<HTMLButtonElement>(".sheet-handle")
        ?.click();
    action.prepend(peek);
  }
  changed();
}
