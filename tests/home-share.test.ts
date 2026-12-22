import fs from "node:fs";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { HOME_COPY } from "../client/src/components/home/content";
import { HOME_OG_IMAGE } from "../shared/home-og";
import { HOME_PAGE_META } from "../shared/page-meta";

/**
 * What a forwarded homepage link shows. Until 2026-12-21 the title and the picture still said
 * 「学点真本事，做点真东西」 and 「150多位嘉宾」 while the page opened on Florence and 160.
 */
describe("the homepage, forwarded", () => {
  it("is titled with the sentence its first screen opens on", () => {
    const zh = HOME_COPY.zh.hero.thesis.join("").replace(/。$/, "");
    expect(HOME_PAGE_META.zh.title).toContain(zh);
    const en = HOME_COPY.en.hero.thesis[0].replace(/\.$/, "");
    expect(HOME_PAGE_META.en.title).toContain(en);
  });

  it.each(["zh", "en"] as const)(
    "has its %s picture at the size apps ask for",
    async lang => {
      const { pathname, searchParams } = new URL(HOME_OG_IMAGE[lang]);
      expect(searchParams.get("v")).toMatch(/^\d+$/);
      const file = `client/public${pathname}`;
      const { width, height } = await sharp(file).metadata();
      expect([width, height]).toEqual([1200, 630]);
      // WhatsApp and WeChat skip a heavy picture.
      expect(fs.statSync(file).size).toBeLessThan(300_000);
    }
  );
});
