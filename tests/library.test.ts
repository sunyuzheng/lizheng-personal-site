import { describe, expect, it } from "vitest";
import {
  evidenceTrail,
  editorialTitle,
  sourceDetail,
  sourceKey,
} from "../shared/library/answer";
import { listen, listenAt, nextTalk } from "../shared/library/listen";
import { guestDirectory } from "../shared/guest-data";
import { prompts } from "../shared/library/prompts.generated";
import { guestIndex } from "../shared/library/guests.generated";
import { revisions } from "../shared/library/revisions.generated";
import { sourceIndex } from "../shared/library/sources.generated";
import { guestNames } from "../shared/library/names.generated";
import { collections, historyOf } from "../shared/library/project-details";
import {
  originalProject,
  visibleProject,
  type WallPage,
  type WallPagesFile,
} from "../shared/project-wall";
import { renderMakerPage, renderSitemap } from "../shared/wall-pages";
import { renderIdeas } from "../scripts/library/ideas";
import { ideas } from "../content/ideas";
import { companions } from "../content/reading-companions";
import { comparisons } from "../shared/library/comparisons";

const post = (id: number, u = "a1b2c3d4", a = "公开署名"): WallPage => ({
  id,
  u,
  n: "一则项目记录",
  a,
  s: "post-" + id,
  d: "2026-10-2" + id,
  t: [],
  c: 0,
  p: "",
  ar: 1,
  col: "",
  x: "开头",
  k: [],
  h: [],
});
const wall = (...pages: WallPage[]): WallPagesFile => ({
  v: 1,
  generatedAt: "2026-12-21",
  asOf: "2026-12-21",
  pages,
});
describe("public bylines", () => {
  it("drops the collection from both HTML and sitemap after withdrawal", () => {
    const entry = wall(post(1), post(2), post(3));
    expect(renderMakerPage(entry, "a1b2c3d4")).toContain("3篇项目记录");
    expect(renderSitemap(entry)).toContain("/wall/m/a1b2c3d4");
    entry.pages.shift();
    expect(renderMakerPage(entry, "a1b2c3d4")).toBeNull();
    expect(renderSitemap(entry)).not.toContain("/wall/m/");
  });
  it("never pools namesakes, duplicate posts, same-day entries or unsafe bylines", () => {
    for (const pages of [
      [post(1), post(2), post(3, "other")],
      [post(1), post(2), post(2)],
      [post(1), post(2), post(3, undefined, "改名")],
      [post(1), post(2), post(3)].map(p => ({ ...p, d: "2026-10-01" })),
      [post(1), post(2), post(3), post(4, undefined, "test@example.org")],
    ])
      expect(collections(wall(...pages)).size).toBe(0);
  });
  it("keeps editions and the current public post distinct", () => {
    expect(visibleProject({ id: 39540402, s: "gemini-antigravity-0-1" })).toBe(
      false
    );
    expect(visibleProject({ id: 39540402, s: "new-edition" })).toBe(true);
    expect(originalProject({ id: 39423737, s: "ipsion-bc27b6" })).toMatch(
      /\/c\/posts\//
    );
    expect(historyOf(32609953)?.[1][1].length).toEqual(4);
  });
});
describe("material boundaries", () => {
  it("requires exact sources, including the version of the recording", () => {
    expect(
      sourceKey("https://www.youtube.com.evil.invalid/watch?v=-Et3GJRSI_0")
    ).toBe("");
    expect(
      sourceKey("https://www.youtube.com/watch?v=-Et3GJRSI_0&v=tjOWeYOBePU")
    ).toBe("");
    expect(sourceKey("https://name@www.youtube.com/watch?v=-Et3GJRSI_0")).toBe(
      ""
    );
    expect(
      sourceDetail("https://www.youtube.com/watch?v=-Et3GJRSI_0&t=5798s")
    ).toContain('data-evidence="chapter"');
    expect(sourceDetail("https://example.org/unknown")).toBe("");
    expect(
      sourceDetail("https://www.youtube.com/watch?v=-Et3GJRSI_0&t=5798&t=6")
    ).not.toContain('data-evidence="chapter"');
    const alias = Object.keys(sourceIndex).find(
      k => k.startsWith("yt:") && sourceIndex[k].alias
    )!;
    expect(
      sourceDetail("https://youtu.be/" + alias.slice(3) + "?t=5798")
    ).toContain('data-evidence="edition"');
    expect(
      sourceDetail("https://www.youtube.com/watch?v=-Et3GJRSI_0&t=999999s")
    ).not.toContain('data-evidence="chapter"');
  });
  it("uses the specific community source, not the question alone, and drops stale titles", () => {
    const path = "/ask/2026-11-16/ai-education";
    expect(editorialTitle(path, revisions[path])).toEqual(prompts[path]);
    expect(editorialTitle(path, "changed")).toBeUndefined();
    for (const key of Object.keys(comparisons)) {
      const url = "https://www.superlinear.academy/c/" + key;
      expect(evidenceTrail(path, "", [{ id: "S1", url }], [], "")).toContain(
        'data-evidence="comparison"'
      );
      expect(
        evidenceTrail(path, "", [{ id: "t2-source-1", url }], [], "")
      ).not.toContain('data-evidence="comparison"');
    }
  });
  it("finds both selected chapters and points to a distinct guest", () => {
    const seen = new Set<string>();
    for (const guest of guestDirectory()) {
      const { slug } = guest;
      expect(listen[slug], slug).toBeTruthy();
      expect(guestNames[slug]).toEqual(guest.guest_name);
      expect(seen.has(listen[slug])).toBe(false);
      seen.add(listen[slug]);
      for (const ref of guestIndex[slug]?.refs ?? [])
        expect(prompts[ref.q], ref.q).toBeTruthy();
      if (nextTalk[slug]) {
        expect(nextTalk[slug][1]).not.toBe(slug);
        expect(listen[nextTalk[slug][1]]).toBeTruthy();
      }
      if (!listenAt[slug]) continue;
      const [key, times] = listenAt[slug];
      const e = guest.episodes.find(e => e.videoId === key || e.url === key);
      expect(
        e?.notes?.chapters.filter(c => times.includes(c.seconds)).length,
        slug
      ).toBe(2);
    }
  });
  it("keeps the eight sections and distinct study prompts in the initial HTML", () => {
    const html = renderIdeas();
    expect(ideas).toHaveLength(8);
    for (const { id } of ideas) expect(html).toContain('id="' + id + '"');
    expect(new Set(Object.values(companions).map(c => c[0])).size).toBe(52);
  });
});
