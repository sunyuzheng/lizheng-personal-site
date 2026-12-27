import { describe, expect, it } from "vitest";
import { getGuestPageMeta, guestDirectory } from "../shared/guest-data";
import { interviews, passageSource } from "../shared/guest-interviews";
import { guestQueryMatch } from "../shared/guest-search";
import { buildGuestStructuredData } from "../shared/guest-structured-data";
import { columns, DESCRIPTION_COLUMNS } from "../shared/search-text";

const profiles = guestDirectory();
const lookup = (slug: string) => profiles.find(g => g.slug === slug)!;
describe("interview notes", () => {
  it.each(Object.keys(interviews))(
    "%s is traceable to its own published chapters",
    slug => {
      const g = lookup(slug);
      const notes = interviews[slug]!;
      const ids = new Set<string>();
      expect(getGuestPageMeta(g).description).toBe(notes.description);
      expect(columns(notes.description)).toBeLessThanOrEqual(
        DESCRIPTION_COLUMNS
      );
      expect(
        buildGuestStructuredData(g, notes.description).mainEntity.sameAs
      ).toContain(notes.profile[1]);
      for (const passage of notes.passages) {
        expect(passage.id).toMatch(/^[a-z0-9-]+$/);
        expect(ids.has(passage.id)).toBe(false);
        ids.add(passage.id);
        const source = passageSource(g, passage);
        expect(source, passage.title).toBeDefined();
        expect(source?.episode.publishedAt).toBeTruthy();
        expect(source?.episode.url).toContain("watch?v=" + passage.video);
        expect(source?.chapter.seconds).toBe(passage.at);
      }
    }
  );
  it.each([
    ["reynold-xin", "辛湜 销售配额", "video-GIv0I-34aaI-at-2380s"],
    ["reynold-xin", "Reynold Xin 首席架构师", "guest-profile"],
    ["marco-casalaina", "微软 VP", "guest-profile"],
    ["marco-casalaina", "Marco Casalaina 退回", "note-rubric"],
    ["ethan-evans", "Ethan Evans 站不住", "note-ambassador"],
    ["ethan-evans", "Ethan elegant algorithm", "note-promotion"],
    ["tian-yuandong", "Yuandong Tian 反向传播", "note-grokking"],
    ["tian-yuandong", "田渊栋 RSI", "guest-profile"],
    ["tian-yuandong", "田渊栋 顿悟", "video-dymM40bVIhQ-at-494s"],
  ])(
    "%s resolves %s to the most specific existing source",
    (slug, q, target) => {
      expect(guestQueryMatch(lookup(slug), q)?.target).toBe(target);
    }
  );
  it("does not mix separate discussions to invent a match", () => {
    expect(
      guestQueryMatch(lookup("tian-yuandong"), "GPT-5 数学归纳法")
    ).toBeUndefined();
    expect(
      guestQueryMatch(lookup("ethan-evans"), "Prime Gaming")
    ).toBeDefined();
    expect(
      buildGuestStructuredData(lookup("reynold-xin"), "").mainEntity
        .alternateName
    ).toContain("辛湜");
  });
});
