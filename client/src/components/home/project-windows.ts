import type { WallItem } from "@shared/project-wall";

// These keys are also the public /wall/t/<key> routes. Only tags applied by
// members are used for stage filters; neither title nor popularity implies one.
export const lenses = [
  { id: "everyone", zh: "全城", en: "All" },
  { id: "makers", zh: "作品作者", en: "Makers" },
  { id: "open-source", zh: "开源项目", en: "Open source", tag: "开源项目" },
  { id: "paid", zh: "已有付费", en: "Paying users", tag: "已有付费" },
  { id: "retros", zh: "项目复盘", en: "Recaps", tag: "项目复盘" },
] as const;
export type Lens = (typeof lenses)[number]["id"];

/** Use only confirmed profile slugs, never matching by a person's name. */
export function projectWindows(
  profiles: readonly string[],
  items: readonly WallItem[],
  lens: Lens
) {
  const selected = lenses.find(choice => choice.id === lens)!;
  const index = new Map<string, number>();
  profiles.forEach((uid, i) => {
    if (uid) index.set(uid, i);
  });
  const byMember = new Map<number, WallItem[]>();
  let count = 0;
  for (const item of items) {
    if (!item.u || !item.n || !item.s) continue;
    const member = index.get(item.u);
    if (
      member === undefined ||
      ("tag" in selected && !item.t?.includes(selected.tag))
    )
      continue;
    const group = byMember.get(member);
    if (group) group.push(item);
    else byMember.set(member, [item]);
    count++;
  }
  // A keyboard can walk the same windows ordered by month, not a ranking.
  const authors = Array.from(byMember.keys()).sort((a, b) => a - b);
  return { authors, byMember, count };
}
