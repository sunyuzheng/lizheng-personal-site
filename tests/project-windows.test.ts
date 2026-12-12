import { describe, expect, it } from "vitest";
import {
  lenses,
  projectWindows,
} from "../client/src/components/home/project-windows";
import type { WallItem } from "../shared/project-wall";
import { hubByKey } from "../shared/wall-hubs";

const profiles = ["one", "", "two"];
function item(id: number, u?: string, ...t: string[]): WallItem {
  return {
    id,
    u,
    t,
    n: "开源项目",
    s: "project-" + id,
    a: "same name",
    d: "2026-12-10",
    c: 10 * id,
    p: "picture-" + id,
    ar: 1,
    col: "#fff",
    sc: 1,
    f: 0,
    h: 0,
    q: 0,
    sig: "abc",
  };
}
const items = [
  item(1, "two", "开源项目", "项目复盘"),
  item(2, "one", "已有付费"),
  item(3, "two", "项目复盘"),
  item(4, "unknown"),
  item(5, ""),
  item(6),
];

describe("From a city window to a member's work", () => {
  it("uses only public profile IDs, groups posts per person and preserves the wall's order", () => {
    const { authors, byMember, count } = projectWindows(
      profiles,
      items,
      "makers"
    );
    expect(count).toBe(3);
    expect(authors).toEqual([0, 2]);
    expect(byMember.get(2)).toEqual([items[0], items[2]]);
    expect(byMember.get(0)).toEqual([items[1]]);
    expect(projectWindows(profiles, items, "everyone").byMember).toEqual(
      byMember
    );
  });
  it("uses member-selected topics, including multiple topics on one post", () => {
    expect(
      projectWindows(profiles, items, "open-source").byMember.get(2)
    ).toEqual([items[0]]);
    expect(projectWindows(profiles, items, "retros").count).toBe(2);
    expect(projectWindows(profiles, items, "paid").authors).toEqual([0]);
    expect(projectWindows([], items, "makers").count).toBe(0);
  });
  it("links each category to the matching public wall page", () => {
    for (const choice of lenses) {
      if ("tag" in choice) expect(hubByKey(choice.id)?.topic).toBe(choice.tag);
    }
  });
});
