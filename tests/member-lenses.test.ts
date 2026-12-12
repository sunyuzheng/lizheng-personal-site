import { describe, it, expect } from "vitest";
import {
  activeMembers,
  activitySummary,
  memberLenses,
  memberHash,
  lensFromHash,
} from "../shared/member-lenses";
import { decode } from "../client/community-app/data";
import { findMembers } from "../client/community-app/find";

const graph = decode({
  version: 1,
  generatedAt: "2026-12-11",
  start: "2026-11",
  months: 2,
  count: 5,
  names: ["same", "same", "same", "same", "same"],
  linked: ["aaaa", "bbbb", "cccc", "dddd", "eeee"],
  joined: [0, 0, 0, 0, 0],
  angle: [0, 1, 2, 3, 4],
  heat: "01010",
  staff: [],
  // Member 0 only posted; 1 only commented; 2 has just a like; 3 did both.
  activity: [1, 6, 0, 1, 0, 2, 2, 1, 1],
  pairs: {
    a: [0, 0],
    b: [1, 2],
    likes: [0, 1],
    comments: [2, 0],
    tie: "11",
    first: [0, 0],
    last: [1, 1],
  },
});
describe("Activity on the homepage and City", () => {
  it("has three independent filters and a reset, with distinct links from projects and profiles", () => {
    expect(memberLenses.map(v => v.zh)).toEqual([
      "全部成员",
      "发过帖子",
      "发过评论",
      "发过项目",
    ]);
    for (const lens of memberLenses)
      expect(lensFromHash(memberHash(lens.id))).toBe(lens.id);
    for (const route of [
      "#projects/paid",
      "#projects/makers/aaaa",
      "#aaaa",
      "#people/nope",
    ])
      expect(lensFromHash(route)).toBe("everyone");
  });
  it("counts authors once, including overlaps, without interpreting likes or receiving comments as writing", () => {
    expect(activeMembers(graph, "posts")).toEqual([0, 3]);
    expect(activeMembers(graph, "comments")).toEqual([1, 3]);
    expect(
      activeMembers(
        { posts: new Uint32Array(0), comments: new Uint32Array(0) },
        "comments"
      )
    ).toEqual([]);
  });
  it("can limit name matches to visible windows even with identical names", () => {
    const eligible = new Set(activeMembers(graph, "comments"));
    expect(
      findMembers(graph, graph.names, "same", { accept: i => eligible.has(i) })
    ).toEqual([1, 3]);
  });
  it("labels the gallery scope and separates maker and project totals", () => {
    expect(activitySummary("zh", "makers", 2, 3)).toBe(
      "2 位作者 · 3 个配图项目"
    );
    expect(activitySummary("zh", "posts", 2000)).toBe("2,000 位成员发过帖子");
    expect(activitySummary("en", "comments", 1)).toBe("1 member commented");
  });
});
