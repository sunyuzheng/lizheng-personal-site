import { liang, liangNotes } from "../shared/orca";
import { describe, expect, it } from "vitest";
import { guestDirectory } from "../shared/guest-data";
import { features, guestSpelling, highlights } from "../shared/guest-discovery";
import { guestQueryMatch } from "../shared/guest-search";
import { buildGuestStructuredData } from "../shared/guest-structured-data";
import { chapterId } from "../shared/guest-chapters";
import { topicIds } from "../shared/reading";
import { guides } from "../content/reading";

const directory = guestDirectory();
const profile = (slug: string) => directory.find(g => g.slug === slug)!;

describe("searchable guest sources", () => {
  it("preserves the published name and legacy aliases while naming a verified spelling", () => {
    for (const [slug, name] of [
      ["davin-dong", "Davin YC Dong"],
      ["tian-yuandong", "Yuandong Tian"],
      ["liu-jiake", "Jiake Liu"],
      ["yu-zhou", "Zhou Yu"],
    ]) {
      const guest = profile(slug);
      expect(guestSpelling(guest)).toEqual({ name, pinyin: false });
      expect(guestQueryMatch(guest, name)).toBeDefined();
      const entity = buildGuestStructuredData(guest, "").mainEntity;
      expect(entity.alternateName).toContain(name);
      expect(entity.alternateName).toContain(guest.guest_en_name);
      expect(entity.name).toBe(guest.guest_name);
    }
    for (const guest of directory) {
      if (guest.entity_type !== "person")
        expect(guestSpelling(guest)).toBeUndefined();
    }
    expect(guestSpelling(profile("xu-hanquan"))).toBeUndefined();
    expect(guestSpelling(profile("liu-ruoxi"))?.pinyin).toBe(true);
  });

  it("can combine a name and chapter, without mixing episodes or losing mixed-language terms", () => {
    const guest = profile("tian-yuandong");
    expect(guestQueryMatch(guest, "Yuandong Tian 顿悟")?.target).toBe(
      "video-dymM40bVIhQ-at-494s"
    );
    expect(guestQueryMatch(profile("zhou-nan"), "高通创投")).toEqual({
      target: "guest-introductions",
      title: expect.stringContaining("高通创投"),
    });
    expect(
      guestQueryMatch(profile("zhou-nan"), "高通创投 工程风险")?.target
    ).toBe("video-ycof5TV2Z00-at-1846s");
    expect(
      guestQueryMatch(profile("davin-dong"), "YC 董有超 简历")?.target
    ).toMatch(/^video-/);
    expect(guestQueryMatch(profile("liu-ruoxi"), "DoorDash 折扣")?.target).toBe(
      "video-CD3V4Z5hCgM-at-272s"
    );
    expect(
      guestQueryMatch(profile("jinjing-liang"), "400个AI")?.title
    ).toBeTruthy();
    expect(
      guestQueryMatch(profile("davin-dong"), "不存在的提问")
    ).toBeUndefined();
  });

  it("links every introduction and topic to a real chapter on the named guest", () => {
    const links = topicIds.flatMap(id =>
      guides[id].sections.flatMap(s => s.sources.map(([href]) => href))
    );
    for (const [slug, { video, seconds }] of Object.entries(highlights)) {
      links.push(
        "/guests/" + slug + "#video-" + video + "-at-" + seconds + "s"
      );
    }
    for (const href of links.filter(path => path.startsWith("/guests/"))) {
      const [slug, fragment] = href.slice(8).split("#");
      const guest = profile(slug);
      expect(guest, href).toBeDefined();
      if (!fragment) continue;
      if (fragment === "guest-feature")
        expect(features[slug], href).toBeTruthy();
      else if (slug === liang && fragment.startsWith("note-")) {
        const note = liangNotes.find(n => "note-" + n.id === fragment);
        expect(note, href).toBeDefined();
        expect(
          guest.episodes.some(
            e =>
              e.videoId === note!.video &&
              e.notes?.chapters.some(c => c.seconds === note!.at)
          ),
          href
        ).toBe(true);
      } else
        expect(
          guest.episodes.some(e =>
            e.notes?.chapters.some(c => chapterId(e, c) === fragment)
          ),
          href
        ).toBe(true);
    }
  });
});
