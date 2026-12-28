import { describe, expect, it } from "vitest";
import {
  isWallFile,
  projectsInWords,
  type WallPage,
  type WallPagesFile,
} from "../shared/project-wall";
import { hubByKey, hubsOf, linkLabel, WALL_HUBS } from "../shared/wall-hubs";
import { projectLinks } from "../shared/wall-links";
import { STARS, WALL_TOPS } from "../shared/wall-picks";
import {
  renderHubPage,
  renderProjectPage,
  renderSitemap,
  renderYearPage,
  signedByAcademy,
  WALL_SLUG,
} from "../shared/wall-pages";
import { candidates, fingerprint, score } from "../scripts/wall/pictures";
import {
  cleanTitle,
  excerptOf,
  linksOf,
  toWallPost,
} from "../scripts/wall/posts";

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

describe("what is kept of a post's text", () => {
  const text = (value: string, href?: string) => ({
    type: "text",
    text: value,
    ...(href ? { marks: [{ type: "link", attrs: { href } }] } : {}),
  });
  const body = {
    type: "doc",
    content: [
      { type: "heading", content: [text("大家好")] },
      { type: "paragraph", content: [text("https://example.com/just-a-link")] },
      {
        type: "paragraph",
        content: [
          text("我做了一个帮孩子复盘国际象棋的工具。"),
          text("代码在这里", "https://github.com/someone/chess#readme"),
          text("，有问题发我 me@example.com。"),
        ],
      },
      {
        type: "bulletList",
        content: [
          {
            type: "listItem",
            content: [
              {
                type: "paragraph",
                content: [
                  text("试用地址 https://chess.example.dev/ ，"),
                  text("社区里的讨论", "https://www.superlinear.academy/c/x/y"),
                ],
              },
            ],
          },
        ],
      },
    ],
  };

  it("opens with the first real paragraphs, without bare links, greetings or e-mail addresses", () => {
    const excerpt = excerptOf(body);
    expect(excerpt.startsWith("我做了一个帮孩子复盘国际象棋的工具。")).toBe(
      true
    );
    expect(excerpt).not.toContain("大家好");
    expect(excerpt).not.toContain("just-a-link");
    expect(excerpt).not.toContain("@");
    expect(
      [
        ...excerptOf({
          type: "doc",
          content: [{ type: "paragraph", content: [text("长".repeat(600))] }],
        }),
      ].length
    ).toBeLessThanOrEqual(231);
  });

  it("keeps the links that leave the community, first mention first", () => {
    expect(linksOf(body)).toEqual([
      "https://example.com/just-a-link",
      "https://github.com/someone/chess",
      "https://chess.example.dev/",
    ]);
    expect(
      linksOf({
        type: "doc",
        content: [
          { type: "paragraph", content: [text("x", "javascript:alert(1)")] },
        ],
      })
    ).toEqual([]);
  });
});

describe("topic pages", () => {
  const on = (title: string, links: string[] = [], topics: string[] = []) =>
    hubsOf({ title, links, topics });

  it("reads the subject from the title", () => {
    expect(on("学英语总坚持不下来，所以我做了一个刷视频学英语的App")).toContain(
      "english"
    );
    expect(on("为了帮孩子学习国际象棋，我做了个解释失误的App")).toEqual(
      expect.arrayContaining(["kids", "learning"])
    );
    expect(on("用Muse 投113份简历收到11个面试")).toContain("jobs");
  });

  it("does not take every 英文版 or JRPG for a language tool or a game", () => {
    expect(
      on("Superlinear Press出版吕白畅销书《从零开始做内容》英文版")
    ).not.toContain("english");
    expect(on("我给自己做了一个 JRPG 风格的生活计划工具")).not.toContain(
      "games"
    );
  });

  it("reads the form from where a project links, and the stage from the member's own topics", () => {
    expect(on("上线了", ["https://apps.apple.com/us/app/x/id1"])).toContain(
      "apps"
    );
    expect(
      on("上线了", ["https://chromewebstore.google.com/detail/x"])
    ).toContain("extensions");
    expect(on("上线了", [], ["开源项目", "已有付费"])).toEqual([
      "open-source",
      "paid",
    ]);
    expect(linkLabel("https://github.com/a/b")).toBe("GitHub");
    expect(linkLabel("https://www.example.dev/x")).toBe("example.dev");
  });
});

describe("the pages search engines read", () => {
  const page = (id: number, extra: Partial<WallPage> = {}): WallPage => ({
    id,
    s: `project-${id}`,
    n: `项目<${id}> & "名字"`,
    a: "作者",
    d: `2026-11-${String(10 + id).padStart(2, "0")}`,
    c: id,
    t: [],
    p: id % 2 ? `${id}-abc` : "",
    ar: 1.6,
    col: "#112233",
    x: "这是帖子的开头。第二句。",
    k: ["https://github.com/a/b"],
    h: ["english"],
    ...extra,
  });
  const file: WallPagesFile = {
    v: 1,
    generatedAt: "2026-11-30T00:00:00.000Z",
    asOf: "2026-11-30",
    pages: [page(3), page(2), page(1, { h: [] })],
  };

  it("give a project its own address, its maker, its opening lines and the way to the post", () => {
    const html = renderProjectPage(file, file.pages[0]);
    expect(html).toContain(
      '<link rel="canonical" href="https://www.lizheng.ai/wall/p/project-3">'
    );
    expect(html).toContain("项目&lt;3&gt; &amp; &quot;名字&quot;");
    expect(html).not.toContain("项目<3>");
    expect(html).toContain("作者在帖子开头写的");
    expect(html).toContain(
      'href="https://www.superlinear.academy/c/share-your-projects/project-3"'
    );
    expect(html).toContain('rel="ugc nofollow noopener"');
    expect(html).toContain('"@type":"CreativeWork"');
    expect(html).toContain("同类项目：英语与语言学习");
  });

  it("list a topic's projects and say how many there are", () => {
    const html = renderHubPage(file, hubByKey("english")!);
    expect(html).toContain("英语与语言学习：2篇AI项目记录");
    // The heading breaks only between words: never 「记／录」 on a narrow screen.
    expect(html).toContain(
      '<span class="keep">英语与语言学习：</span><span class="keep"><span>2篇</span><span>AI项目</span>'
    );
    expect(html).toContain('href="/wall/p/project-3"');
    expect(html).not.toContain('href="/wall/p/project-1"');
    expect(renderYearPage(file, "2026")).toContain('href="/wall/p/project-1"');
  });

  it("is signed by the community for a visitor who came from there, on every wall page they go on to", () => {
    const plain = renderHubPage(file, hubByKey("english")!);
    const html = signedByAcademy(plain);
    expect(plain).toContain('<a class="logo" href="/">立正</a>');
    expect(html).toContain(
      '<a class="logo" href="https://www.superlinear.academy/">超线性学院</a>'
    );
    expect(html).toContain('href="/wall/p/project-3?from=academy"');
    expect(html).not.toMatch(/<a [^>]*href="\/wall[^"?]*"/);
    expect(html).toContain(
      '<link rel="canonical" href="https://www.lizheng.ai/wall/t/english">'
    );
  });

  it("open a topic with the projects worth reading first, then the whole list", () => {
    const top = WALL_TOPS.english;
    const picked = top.picks.map((pick, index) =>
      page(pick.id, { d: `2026-10-${String(10 + index).padStart(2, "0")}` })
    );
    const full = { ...file, pages: [...file.pages, ...picked] };
    const html = renderHubPage(full, hubByKey("english")!);
    expect(html).toContain(`<title>${top.title}</title>`);
    expect(html).toContain(
      `<span class="keep">${top.heading}：</span><span class="keep">${top.ask}</span>`
    );
    expect(html).toContain(`下面${picked.length}个`);
    expect(html).toContain(`全部${picked.length + 2}篇，从新到旧`);
    expect(html).toContain("数字是作者发帖时写的，日期是发帖日期");
    expect(html).not.toMatch(/\{(n|total)\}/);
    // Structured data says what the page says, in the same order.
    const list = JSON.parse(
      html.match(/<script type="application\/ld\+json">(\{.*?\})<\/script>/)![1]
    );
    expect(list.name).toBe(`${top.heading}：${top.ask}`);
    expect(
      list.mainEntity.itemListElement.map((row: { name: string }) => row.name)
    ).toEqual(top.picks.map(pick => pick.name));
    expect(list.hasPart.numberOfItems).toBe(picked.length + 2);
    // A post that has left the wall leaves the opening too, and the count follows.
    const fewer = renderHubPage(
      { ...full, pages: full.pages.filter(p => p.id !== top.picks[0].id) },
      hubByKey("english")!
    );
    expect(fewer).toContain(`下面${picked.length - 1}个`);
    // The second page of a long topic is the plain list.
    expect(renderHubPage(full, hubByKey("english")!, 2)).not.toContain(
      '<ol class="picks'
    );
  });

  it("show GitHub stars from the daily file, and the last ones read by hand without it", () => {
    const top = WALL_TOPS["open-source"];
    const pages = top.picks.map(pick => page(pick.id, { h: ["open-source"] }));
    const hub = hubByKey("open-source")!;
    const repo = top.picks[0].repo!;
    expect(renderHubPage({ ...file, pages }, hub)).toContain(
      `${STARS[repo].n.toLocaleString("en-US")}<i>星</i>`
    );
    const html = renderHubPage(
      {
        ...file,
        pages,
        repos: { read: "2027-01-05", stars: { [repo]: { n: 3001, d: "2027-01-04" } } },
      },
      hub
    );
    expect(html).toContain("3,001<i>星</i>");
    expect(html).toContain("2027年1月更新");
    expect(html).toContain("星数和更新时间读自GitHub，2027年1月5日");
  });

  it("have an opening for every topic, each row with one fact", () => {
    for (const hub of WALL_HUBS) {
      const top = WALL_TOPS[hub.key];
      expect(top, hub.key).toBeTruthy();
      expect(top.lede).toContain("{n}");
      expect(top.lede).toContain("{total}");
      expect([...top.title].length).toBeLessThanOrEqual(36);
      expect(new Set(top.picks.map(pick => pick.id)).size).toBe(
        top.picks.length
      );
      for (const pick of top.picks) {
        expect(Boolean(pick.fact) !== Boolean(pick.repo), pick.name).toBe(true);
        if (pick.repo) expect(STARS[pick.repo], pick.repo).toBeTruthy();
      }
    }
  });

  it("leave out file names and private addresses Circle turned into links", () => {
    expect(
      projectLinks([
        "http://claude.md/",
        "http://build.py/",
        "http://localhost:3000/",
        "http://192.168.1.4/",
        "http://claude.ai/",
        "http://example.dev/",
        "https://example.dev/",
        "https://example.org/a)%EF%BC%8C%E6%9C%88",
        "https://supaseo.xn--dev),-kg1hnewh862ay65mbw1a/",
        "https://raw.example.com/docs/README.md",
      ])
    ).toEqual([
      "https://example.dev/",
      "https://example.org/a",
      "https://raw.example.com/docs/README.md",
    ]);
  });

  it("name every address in the sitemap", () => {
    const xml = renderSitemap(file);
    for (const path of [
      "/wall/t/english",
      "/wall/2026",
      "/wall/p/project-1",
      "/wall/p/project-3",
    ])
      expect(xml).toContain(`<loc>https://www.lizheng.ai${path}</loc>`);
    expect(WALL_SLUG.test("mts-iot_hackathon")).toBe(true);
    expect(WALL_SLUG.test("../etc")).toBe(false);
  });
});
