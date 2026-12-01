import { describe, expect, it } from "vitest";
import { isWallFile, projectsInWords } from "../shared/project-wall";
import { candidates, fingerprint, score } from "../scripts/wall/pictures";
import { cleanTitle, toWallPost } from "../scripts/wall/posts";

describe("how the wall says how many projects there are", () => {
  it("says 上千 from about a thousand (立正, 2026-11-30), and the hundreds before that", () => {
    expect(projectsInWords(640)).toBe("600多");
    expect(projectsInWords(949)).toBe("900多");
    expect(projectsInWords(993)).toBe("上千");
    expect(projectsInWords(1640)).toBe("上千");
    expect(projectsInWords(2300)).toBe("2千多");
    expect(projectsInWords(12000)).toBe("1万多");
  });
});

describe("reading a project post", () => {
  const raw = {
    id: 7,
    status: "published",
    name: "# 做了个\n小工具 ",
    slug: "tool",
    published_at: "2026-11-30T09:28:34.595Z",
    user_id: 3,
    user_name: "Coral Chen",
    comments_count: 6,
    topics: [542997, 566927, 543001],
    cover_image_url: "https://cdn.example/cover",
    tiptap_body: {
      inline_attachments: [
        {
          content_type: "image/png",
          url: "https://cdn.example/a",
          metadata: { width: 1456 },
        },
        {
          content_type: "image/gif",
          url: "https://cdn.example/b",
          metadata: { width: 900 },
        },
        { content_type: "video/mp4", url: "https://cdn.example/c" },
        {
          content_type: "image/jpeg",
          url: "https://cdn.example/d",
          metadata: { width: 320 },
        },
      ],
    },
  };

  it("keeps the title, the author\u2019s display name, named topics and still pictures", () => {
    const post = toWallPost(raw)!;
    expect(post.title).toBe("做了个 小工具");
    expect(post.author).toBe("Coral Chen");
    // 学员项目 (566927) marks course work and is not shown as a topic.
    expect(post.topics).toEqual(["作品与实验", "已有付费"]);
    expect(post.pictures.map(picture => picture.url)).toEqual([
      "https://cdn.example/cover",
      "https://cdn.example/a",
      "https://cdn.example/d",
    ]);
  });

  it("drops a name that looks like contact details, drafts and untitled posts", () => {
    expect(
      toWallPost({ ...raw, user_name: "someone@example.com" })!.author
    ).toBe("");
    expect(toWallPost({ ...raw, status: "draft" })).toBeNull();
    expect(toWallPost({ ...raw, name: null })).toBeNull();
    expect(cleanTitle("  ##  标题\u200b ")).toBe("标题");
  });

  it("considers the cover and wide pictures only, and notices when they change", () => {
    const post = toWallPost(raw)!;
    expect(candidates(post.pictures).map(picture => picture.url)).toEqual([
      "https://cdn.example/cover",
      "https://cdn.example/a",
    ]);
    const before = fingerprint(post.pictures);
    expect(fingerprint(post.pictures)).toBe(before);
    expect(fingerprint(post.pictures, 1)).not.toBe(before);
    expect(fingerprint(post.pictures.slice(1))).not.toBe(before);
  });
});

describe("which picture stands for a project", () => {
  const picture = {
    width: 1600,
    height: 1000,
    colour: 60,
    flat: 0.2,
    black: 0,
    hues: 4,
    texty: 0.03,
    lum: 0.6,
  };

  it("prefers a colourful picture to a page of text, and a cover to an equal picture", () => {
    const text = { ...picture, colour: 4, flat: 0.8, hues: 0, texty: 0.2 };
    expect(score(picture, false)).toBeGreaterThan(score(text, false));
    expect(score(text, false)).toBeLessThan(-0.15);
    expect(score(picture, true)).toBeGreaterThan(score(picture, false));
  });

  it("marks down small pictures and extreme shapes", () => {
    expect(score({ ...picture, width: 640, height: 400 }, false)).toBeLessThan(
      score(picture, false)
    );
    expect(
      score({ ...picture, width: 1600, height: 5000 }, false)
    ).toBeLessThan(score(picture, false));
  });
});

describe("the data file", () => {
  it("is recognised by its shape", () => {
    expect(isWallFile({ v: 1, total: 3, hero: [], items: [] })).toBe(true);
    expect(isWallFile({ v: 2, total: 3, hero: [], items: [] })).toBe(false);
    expect(isWallFile(null)).toBe(false);
  });
});
