import { COPY } from "./copy";
import { FOCUS, TINT } from "./relationships";

/** Shared by both entry points. Use the actual drawing colours for the key. */
export function showMapKey(
  dialog: HTMLDialogElement,
  language: "zh" | "en",
  month?: string
) {
  const en = language === "en";
  const title = en ? "Reading the map" : "怎么看这座城";
  const intro = en
    ? "Each window is one member. People who joined in the same month share a building."
    : "一扇窗是一位成员。同一个月加入的人，住在同一栋楼里。";
  const labels = [
    en ? "The highlighted pair" : "当前这对成员的互动",
    ...COPY[language].ties,
    en ? "Members matching the filter" : "符合筛选条件的成员",
  ];
  const note = en
    ? "Each like, comment or reply counts once. One line connects each pair, however often they interact. Private messages are excluded."
    : "两个人之间只画一条线。每次点赞、评论或回复都算一次互动。统计不含私信。";
  const scope = en
    ? "The number under each name counts everyone they interacted with, including staff. Only some connections are shown. Select a name to see more."
    : "人名下是和这位成员有过互动的总人数，含团队成员。开场只画部分连线，点开人名可以查看更多。";
  const homeScope = en
    ? "The skyline shows a sample of connections. Open the full city map to explore individual conversations."
    : "这里只画出部分连线。打开社区地图，可以看两个人从什么时候开始来往，彼此留过多少条评论。";
  const swatches = [FOCUS, TINT[1], TINT[2], TINT[3], FOCUS];
  // Markup and labels below are local constants. No names or graph content.
  dialog.innerHTML = `<div class="key-body">
    <header><h2>${title}</h2><form method="dialog"><button aria-label="${en ? "Close" : "关闭"}">×</button></form></header>
    <p>${intro}</p>
    <ul>${labels
      .map(
        (
          label,
          index
        ) => `<li><svg viewBox="0 0 50 20" aria-hidden="true" style="color:rgb(${swatches[index]})">
    ${
      index === 4
        ? '<circle cx="25" cy="10" r="4" fill="currentColor"/>'
        : `<path d="M4 16 Q25 -7 46 16" fill="none" stroke="currentColor" stroke-width="${[2.5, 1, 1.4, 1.8][index]}"/>${index === 0 ? '<circle cx="4" cy="16" r="2.4"/><circle cx="46" cy="16" r="2.4"/>' : ""}`
    }
    </svg>${label}</li>`
      )
      .join("")}</ul>
    <p class="key-month"></p><p>${note}</p><small>${month ? scope : homeScope}</small>
  </div>`;
  if (month) dialog.querySelector(".key-month")!.textContent = month;
  dialog.setAttribute("aria-label", title);
  dialog.onclick = e => {
    if (e.target === dialog) dialog.close();
  };
  dialog.showModal();
}
