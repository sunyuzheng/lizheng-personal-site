import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { addStructuredData, addToSitemap, askNoscript, headOf } from "../scripts/discovery-heads.ts";
import { askCorpusLine } from "../shared/ask-corpus.ts";
import { buildAskHomeStructuredData, buildCityStructuredData } from "../shared/structured-data.ts";

const askPage = fs.readFileSync("client/public/ask-app/index.html", "utf8");
const cityPage = fs.readFileSync("client/community-app/index.html", "utf8");

const jsonLd = (html: string) =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(match => JSON.parse(match[1]));

describe("the heads of the pages on their own hosts", () => {
  it("reads what a page states about itself", () => {
    expect(headOf(askPage)).toMatchObject({ title: "问问立正", canonical: "https://ask.lizheng.ai/" });
    expect(headOf(askPage).description.length).toBeGreaterThan(20);
    // The city's head is written one attribute to a line.
    expect(headOf(cityPage)).toMatchObject({ canonical: "https://city.lizheng.ai/" });
    expect(headOf(cityPage).description).toContain("超线性学院");
    expect(headOf(cityPage).image).toMatch(/^https:\/\/city\.lizheng\.ai\//);
  });

  it("gives ask.lizheng.ai structured data, a heading and its material without scripts", () => {
    const head = headOf(askPage);
    const corpus = askCorpusLine("zh");
    const data = buildAskHomeStructuredData({ name: head.title, description: head.description, corpus });
    const html = askNoscript(addStructuredData(askPage, data), { heading: head.title, corpus });

    const [graph] = jsonLd(html);
    const types = graph["@graph"].map((node: { "@type": string }) => node["@type"]);
    expect(types).toEqual(["WebPage", "WebApplication", "WebSite", "Person"]);
    expect(graph["@graph"][1].description).toContain(corpus);

    const noscript = html.match(/<noscript>([\s\S]*?)<\/noscript>/)?.[1] ?? "";
    expect(noscript.match(/<h1>/g)).toHaveLength(1);
    expect(noscript).toContain("<h1>问问立正</h1>");
    expect(noscript).toContain(corpus);
    // The sentence the page already carried is still there, after the heading.
    const before = askPage.match(/<noscript>([\s\S]*?)<\/noscript>/)?.[1] ?? "";
    expect(before.length).toBeGreaterThan(0);
    expect(noscript.indexOf(before)).toBe("<h1>问问立正</h1>".length);
    // Nothing the page draws with changed.
    expect(html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\n\s*/, "").replace(noscript, before)).toBe(askPage);
    // A second run changes nothing.
    expect(askNoscript(addStructuredData(html, data), { heading: head.title, corpus })).toBe(html);
  });

  it("gives the city structured data about the academy in both languages", () => {
    for (const lang of ["zh", "en"] as const) {
      const head = headOf(cityPage);
      const html = addStructuredData(cityPage, buildCityStructuredData({ lang, canonical: head.canonical, name: head.title, description: head.description, image: head.image }));
      const [graph] = jsonLd(html);
      const page = graph["@graph"][0];
      expect(page.about).toEqual({ "@id": "https://www.superlinear.academy/#organization" });
      expect(graph["@graph"][1]["@type"]).toBe("EducationalOrganization");
      expect(page.primaryImageOfPage.url).toBe(head.image);
    }
  });

  it("adds the other hosts' pages to the sitemap once", () => {
    const xml = `<?xml version="1.0"?>\n<urlset>\n  <url>\n    <loc>https://www.lizheng.ai/</loc>\n  </url>\n</urlset>\n`;
    const urls = [{ loc: "https://podcast.lizheng.ai/", lastmod: "2026-11-10" }, { loc: "https://www.lizheng.ai/" }];
    const once = addToSitemap(xml, urls);
    expect(once.match(/<loc>/g)).toHaveLength(2);
    expect(once).toContain("<loc>https://podcast.lizheng.ai/</loc>\n    <lastmod>2026-11-10</lastmod>");
    expect(addToSitemap(once, urls)).toBe(once);
  });

  it("the hosts' robots.txt name the sitemap that lists them", () => {
    for (const file of ["client/public/robots.txt", "client/public/ask-app/robots.txt"])
      expect(fs.readFileSync(file, "utf8")).toContain("Sitemap: https://www.lizheng.ai/sitemap.xml");
  });
});
