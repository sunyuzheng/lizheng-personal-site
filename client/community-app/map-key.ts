import { COPY } from "./copy";
import {
  FOCUS,
  TINT,
  LAMPS,
  HOT,
  MIN_REPLIES,
  MONTH_GAP,
} from "./relationships";

/** Shared by both entry points. Use the actual drawing colours for the key. */
export function showMapKey(
  dialog: HTMLDialogElement,
  language: "zh" | "en",
  month?: string
) {
  const en = language === "en";
  const title = en ? "Reading the map" : "怎么看这座城";
  const intro = en
    ? "A building groups people by the month they joined. Each window is one member."
    : "同一个月加入的人住在同一栋楼里，每人一扇窗。";
  const lamps = ["0", "1–2", "3–7", "8–19", "20–" + (HOT - 1), HOT + "+"];
  const note = en
    ? "A like, comment or reply in either direction counts. Each person counts once. This includes staff, but excludes private messages."
    : "一方点过赞、留过言或回过帖就算有往来。每人只计一次，含团队成员，不含私信。";
  const rule = en
    ? `Gold is reserved for regular two-way interactions with at least ${MIN_REPLIES} comments or replies combined. The first and last activity must be at least ${MONTH_GAP} calendar months apart. Staff links appear on individual profiles and are omitted from the overview. Crowded views show a sample. Replay uses the first interaction.`
    : `金线只出现在常来常往的人之间。双方合计至少有 ${MIN_REPLIES} 条评论或回复，首次和最近一次互动的月份至少相差 ${MONTH_GAP} 个月。个人页计入团队互动，全城远景省略团队连线。人多时只画部分线，回放按首次互动时间点亮。`;
  const labels = [
    en ? "Selected member" : "当前选中的成员",
    ...COPY[language].ties,
    en ? "Matches your filter" : "符合筛选条件的窗",
  ];
  const swatches = [FOCUS, ...TINT.slice(1), "143,255,224"];
  dialog.innerHTML = `<div class="key-body">
    <header><h2>${title}</h2><form method="dialog"><button aria-label="${en ? "Close" : "关闭"}">×</button></form></header>
    <p>${intro}</p>
    <h3>${en ? "Window brightness · people in touch" : "窗的亮度 · 有过往来的人数"}</h3>
    <div class="key-lamps">${LAMPS.map((color, k) => `<span><i style="color:${color}"></i>${lamps[k]}</span>`).join("")}</div>
    <p>${note}</p>
    <h3>${en ? "Rings, lines and filters" : "白环、连线和筛选"}</h3>
    <ul>${labels.map((label, k) => `<li><svg viewBox="0 0 50 20" aria-hidden="true" style="color:rgb(${swatches[k]})">${k === 0 ? '<circle cx="25" cy="10" r="7" stroke="currentColor" fill="none" stroke-width="1.8"/>' : k === 5 ? '<circle cx="25" cy="10" r="4" fill="currentColor"/>' : `<path d="M4 16 Q25 -7 46 16" fill="none" stroke="currentColor" stroke-width="${[0, 1, 1.4, 1.8, 2.4][k]}"/>`}</svg>${label}</li>`).join("")}</ul>
    <small>${rule}</small><p class="key-month"></p>
    </div>`;
  if (month) dialog.querySelector(".key-month")!.textContent = month;
  dialog.setAttribute("aria-label", title);
  dialog.onclick = e => {
    if (e.target === dialog) dialog.close();
  };
  dialog.showModal();
}
