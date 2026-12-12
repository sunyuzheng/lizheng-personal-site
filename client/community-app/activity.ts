import {
  activeMembers,
  activityHint,
  activitySummary,
  memberLenses,
  type MemberLens,
} from "@shared/member-lenses";
import { projectWindows } from "@shared/project-windows";
import { homeWall } from "../wall-app/data";
import type { Community } from "./data";
import type { Lang } from "./copy";
import type { CityWindow } from "./embed";

// Keep the main map interactive even when the separately hosted gallery is slow.
export function mountActivity(
  c: Community,
  lang: Lang,
  map: CityWindow,
  choose: (id: MemberLens) => void
) {
  const zh = lang === "zh";
  const city = document.getElementById("city")!;
  const sky = document.getElementById("sky")!;
  const group = document.getElementById("activity")!;
  const result = document.getElementById("activity-result")!;
  const text = result.querySelector<HTMLElement>("p")!;
  const meet = document.getElementById("meet-lit") as HTMLButtonElement;
  meet.textContent = zh ? "认识一位 →" : "Meet one →";
  const label = sky.getAttribute("aria-label")!;
  const random = document.getElementById("random") as HTMLButtonElement;
  const input = document.getElementById("find-input") as HTMLInputElement;
  const placeholder = input.placeholder;
  const inputLabel = input.getAttribute("aria-label")!;
  let lens: MemberLens = "everyone";
  let eligible: Set<number> | null = null;
  let members: readonly number[] | null = null;
  let makers: ReturnType<typeof projectWindows> | undefined;
  const groups: Partial<Record<"posts" | "comments", number[]>> = {};
  let revision = 0;

  group.setAttribute(
    "aria-label",
    zh ? "按参与方式点亮成员的窗" : "Highlight members by activity"
  );
  const buttons = memberLenses.map(option => {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.lens = option.id;
    b.textContent = option[lang];
    b.setAttribute("aria-pressed", String(option.id === lens));
    // Start just the shared index on intent. No project images are needed here.
    if (option.id === "makers") {
      const warm = () => void homeWall();
      b.addEventListener("pointerenter", warm, { once: true });
      b.addEventListener("focus", warm, { once: true });
    }
    b.onclick = () => choose(option.id);
    group.append(b);
    return b;
  });

  function light(indices: readonly number[] | null) {
    members = indices;
    eligible = indices && new Set(indices);
    map.setAuthors?.(indices);
    random.disabled = indices?.length === 0;
    meet.hidden = !indices?.length;
    result.hidden = !indices;
  }

  async function select(next: MemberLens) {
    const current = ++revision;
    lens = next;
    city.classList.toggle("filtering", lens !== "everyone");
    for (const b of buttons)
      b.setAttribute("aria-pressed", String(b.dataset.lens === lens));
    input.placeholder =
      lens === "everyone"
        ? placeholder
        : zh
          ? "在点亮的成员中搜索"
          : "Search highlighted members";
    input.setAttribute(
      "aria-label",
      next === "everyone" ? inputLabel : input.placeholder
    );
    if (next === "everyone") {
      light(null);
      text.replaceChildren();
      sky.setAttribute("aria-label", label);
      return;
    }
    if (next === "makers" && !makers) {
      light([]);
      text.textContent = zh ? "正在查找项目作者…" : "Finding project authors…";
      sky.setAttribute("aria-label", text.textContent);
      const file = await homeWall();
      if (current !== revision) return;
      if (!file) {
        text.textContent = zh
          ? "暂时读不到项目墙。点「发过项目」重试。"
          : "Gallery unavailable. Select Shared projects to retry.";
        sky.setAttribute("aria-label", text.textContent);
        return;
      }
      makers = projectWindows(c.linked, file.items, "makers");
    }
    const indices =
      next === "makers"
        ? makers!.authors
        : (groups[next] ??= activeMembers(c, next));
    light(indices);
    const summary = activitySummary(lang, next, indices.length, makers?.count);
    const hint = indices.length ? activityHint(lang, next) : "";
    const count = document.createElement("strong");
    count.textContent = summary;
    const instruction = document.createElement("span");
    instruction.textContent = hint;
    text.replaceChildren(count, instruction);
    sky.setAttribute("aria-label", summary + " " + hint);
  }

  return {
    select,
    get lens() {
      return lens;
    },
    get members() {
      return members;
    },
    accepts: (i: number) => !eligible || eligible.has(i),
  };
}
