import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { essaySitemapUrls, loadEssays, writeEssayPages } from "../scripts/essay-pages.ts";
import { buildLlmsTxt } from "../scripts/llms-txt.ts";
import { writeWritingPages } from "../scripts/writing-pages.ts";

const PUBLIC = path.resolve("client", "public");
const essays = loadEssays();
const pages = new Map<string, string>();

beforeAll(() => {
  const dist = fs.mkdtempSync(path.join(os.tmpdir(), "essays-"));
  const written = writeEssayPages(dist) + writeWritingPages(dist);
  for (const file of fs.readdirSync(dist, { recursive: true }) as string[])
    if (file.endsWith("index.html")) pages.set(`/${path.dirname(file)}`, fs.readFileSync(path.join(dist, file), "utf-8"));
  fs.rmSync(dist, { recursive: true });
  expect(pages.size).toBe(written);
});

const page = (slug: string) => pages.get(`/writing/${slug}`)!;
const jsonLd = (html: string) => JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)![1]);

describe("Yuzheng's essays at /writing", () => {
  it("gives each essay one page with its title, address, author and first date", () => {
    expect(new Set(essays.map(essay => essay.slug)).size).toBe(essays.length);
    for (const essay of essays) {
      const html = page(essay.slug);
      const url = `https://www.lizheng.ai/writing/${essay.slug}`;
      expect(html.match(/<h1[ >]/g), essay.slug).toHaveLength(1);
      expect(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)![1].replace(/<[^>]+>/g, "").replaceAll("&quot;", '"').replaceAll("&#39;", "'")).toBe(essay.title);
      expect(html).toContain(`<link rel="canonical" href="${url}"`);
      const graph = jsonLd(html);
      const article = (graph["@graph"] ?? [graph]).find((node: { "@type": string }) => node["@type"] === "Article");
      expect(article).toMatchObject({ headline: essay.title, url, datePublished: essay.date, discussionUrl: essay.post });
      expect(JSON.stringify(article.author)).toContain("https://www.lizheng.ai/#person");
    }
  });

  it("links back to the post people can answer, and keeps the community's own files out", () => {
    for (const essay of essays) {
      const html = page(essay.slug);
      expect(html, essay.slug).toContain(`href="${essay.post}?`);
      expect(html, essay.slug).not.toMatch(/circle\.so|circleusercontent|signed_id/);
      // Lines that only make sense inside the community.
      expect(html, essay.slug).not.toMatch(/评论区(见|留言|告诉)|下期预告/);
    }
  });

  it("serves every picture and clip it shows, with words for people who cannot see them", () => {
    for (const essay of essays) {
      const html = page(essay.slug);
      for (const [, src] of html.matchAll(/\ssrc(?:set)?="(\/writing\/essays\/[^"\s]+)/g))
        expect(fs.existsSync(path.join(PUBLIC, src)), src).toBe(true);
      for (const [img] of html.matchAll(/<img\b[^>]*>/g)) expect(img, essay.slug).toMatch(/\salt="[^"]+"/);
      expect(fs.existsSync(path.join(PUBLIC, "writing", "essays", essay.slug, "og.jpg")), essay.slug).toBe(true);
    }
  });

  it("lists every essay on /writing, in the sitemap and in llms.txt", () => {
    const list = pages.get("/writing")!;
    const llms = buildLlmsTxt();
    const sitemap = essaySitemapUrls().map(entry => entry.loc);
    expect(list).toContain('href="/writing/statsig"');
    // The links at the top reach a group each, and every group they name has something in it.
    const jumps = [...list.matchAll(/href="#([a-z]+)"/g)].map(match => match[1]).filter(key => key !== "main");
    expect(jumps.length).toBeGreaterThan(1);
    for (const key of jumps) expect(list, key).toMatch(new RegExp(`id="${key}">[^<]+</h2>\\n<ol class="posts">\\n<li>`));
    expect(sitemap).toContain("https://www.lizheng.ai/writing");
    for (const { slug } of essays) {
      expect(list).toContain(`href="/writing/${slug}"`);
      expect(sitemap).toContain(`https://www.lizheng.ai/writing/${slug}`);
      expect(llms).toContain(`(https://www.lizheng.ai/writing/${slug})`);
    }
    expect(sitemap).toHaveLength(essays.length + 1);
  });

  it("points only to essay pages that exist", () => {
    for (const [from, html] of pages)
      for (const [, to] of html.matchAll(/href="(\/writing(?:\/[a-z0-9-]+)*)"/g)) expect(pages.has(to), `${from} → ${to}`).toBe(true);
  });
});
