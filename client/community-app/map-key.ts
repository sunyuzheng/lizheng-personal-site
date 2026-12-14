import { beam, strength, LAMPS, HOT, SATURATION } from "./relationships";

/** The key uses the real CSS pixel widths, not a second illustrative scale. */
export function showMapKey(
  dialog: HTMLDialogElement,
  language: "zh" | "en",
  month?: string
) {
  const en = language === "en";
  const title = en ? "Reading the city" : "怎么看这座城";
  const lamps = ["0", "1–2", "3–7", "8–19", `20–${HOT - 1}`, HOT + "+"];
  const samples = [1, 2, 4, 8, SATURATION];
  const arc = (n: number) => {
    const light = beam(strength(n));
    return `<span><svg viewBox="0 0 52 25" aria-hidden="true"><path d="M3 21Q26 -11 49 21" fill="none" stroke-linecap="round" stroke="rgb(${light.rgb})" opacity="${light.alpha}" stroke-width="${light.width}" vector-effect="non-scaling-stroke"/></svg>${n}${n === SATURATION ? "+" : ""}</span>`;
  };
  dialog.innerHTML = `<div class="key-body">
  <header><h2>${title}</h2><form method="dialog"><button aria-label="${en ? "Close" : "关闭"}">×</button></form></header>
  <p>${en ? "Each building holds the people who joined that month." : "同一个月加入的人，住在同一栋楼里。"}</p>
  <h3>${en ? "Window · distinct people in touch" : "窗 · 有过往来的人数"}</h3>
  <div class="key-lamps">${LAMPS.map((color, k) => `<span><i style="color:${color}"></i>${lamps[k]}</span>`).join("")}</div>
  <h3>${en ? "Line · interactions between two people" : "线 · 两个人之间的互动次数"}</h3>
  <div class="key-lamps key-lines">${samples.map(arc).join("")}</div>
  <div class="key-markers"><span>${en ? "Selected member" : "当前成员"}</span><span>${en ? "Matches filter" : "符合筛选的成员"}</span></div>
  <small>${en ? "Each public like, comment or reply counts once. Individual views include staff. The overview omits staff links, and crowded views show a sample." : "公开的点赞、评论和回复各算一次。个人页计入团队成员，全城远景省略团队连线。人多时只画部分连线。"}</small>
  <p class="key-month"></p></div>`;
  if (month) dialog.querySelector(".key-month")!.textContent = month;
  dialog.setAttribute("aria-label", title);
  dialog.onclick = e => {
    if (e.target === dialog) dialog.close();
  };
  dialog.showModal();
}
