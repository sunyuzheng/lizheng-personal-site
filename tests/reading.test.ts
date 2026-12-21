import { describe, expect, it } from "vitest";
import { guides } from "../content/reading";
import { readingSitemap, renderReading } from "../scripts/reading-pages";
import { paths, questions, readingForAsk, relatedTopics, topicIds, topicLink, topics } from "../shared/reading";
import { wallReading, scopeOf } from "../shared/wall-reading";
import { renderProjectPage } from "../shared/wall-pages";
import type { WallPage, WallPagesFile } from "../shared/project-wall";
import { guestCatalog } from "../shared/guest-catalog-snapshot";
import { interviewsByVideo } from "../shared/ask-reading.generated";

describe("public reading paths", () => {
  it("keeps the index, canonical pages and visible sources in sync", () => {
    const root = renderReading();
    expect(readingSitemap.map(s => new URL(s.loc).pathname)).toEqual(["/topics", ...topicIds.map(k => topicLink(k).href)]);
    for (const id of topicIds) {
      const {href, title} = topicLink(id);
      expect(root).toContain(`href="${href}"`);
      expect(root).toContain(title);
      const html = renderReading(id);
      expect(html.match(/<h1>/g)).toHaveLength(1);
      expect(html).toContain(`<h1>${topics[id][1]}</h1>`);
      expect(html).toContain(`rel="canonical" href="https://www.lizheng.ai${href}"`);
      const data = JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)![1]);
      expect(data.url).toBe("https://www.lizheng.ai"+href);
      const sources = guides[id].sections.flatMap(s => s.sources);
      expect(data.mainEntity.itemListElement.map((s: {name:string}) => s.name)).toEqual(sources.map(s => s[1]));
      for (const path of paths[id]) {
        expect(sources.map(s => s[0].split("#")[0])).toContain(path);
        expect(relatedTopics(path)).toContainEqual(topicLink(id));
      }
      for (const [path] of sources) {
        if (/^\/(guests|decks|wall)\//.test(path)) expect(paths[id]).toContain(path.split("#")[0]);
      }
      for (const q of questions[id]) {
        expect(html).toContain(`href="${q.href}"`);
        expect(readingForAsk(q.href)).toContainEqual(topicLink(id));
      }
    }
    expect(readingForAsk("/ask/2000-01-01/fake-work")).toEqual([]);
  });

  it("only indexes videos on the selected guest's actual episode list", () => {
    const slugs = new Map(guestCatalog.entities.map(e => [e.entity_id, e.slug]));
    const videos = new Map(guestCatalog.sources.map(s => [s.source_id, s.video_id]));
    const occurrences = guestCatalog.appearances.map(a => [slugs.get(a.entity_id), videos.get(a.source_id)]);
    const keys = new Set(occurrences.map(([slug,id]) => slug + "/" + id));
    expect(new Set(interviewsByVideo.keys())).toEqual(new Set(occurrences.map(a => a[1]).filter(Boolean)));
    for (const [video,[slug]] of interviewsByVideo) expect(keys.has(slug+"/"+video)).toBe(true);
  });
});

const post = (id: number, u?: string): WallPage => ({
  id, u, n: "一个作品", a: "同名", s: "post-"+id, d: "2026-10-23",
  t: [], c: 0, p: "", ar: 1, col: "", x: "这里是原帖开头", k: [], h: [],
});
const file = (...pages: WallPage[]): WallPagesFile => ({v:1, generatedAt:"2026-12-21", asOf:"2026-12-21",pages});

describe("project histories", () => {
  it("distinguishes reviewed updates from other works and ignores namesakes", () => {
    const origin = post(30159182);
    const update = post(32394710);
    expect(wallReading(file(origin,update,post(99)),origin)).toEqual({follow:[update],others:[]});
    expect(wallReading(file(origin),origin).follow).toEqual([]);
    const author = post(30159182,"abcd");
    const other = post(56,"abcd");
    const mismatch = post(32394710,"eeee");
    expect(wallReading(file(author,other,mismatch,post(23)),author)).toEqual({follow:[],others:[other]});
    expect(wallReading(file(post(21),post(32)),post(21))).toEqual({follow:[],others:[]});
  });

  it.each([[37702821,"月入$5K","累计交易额"], [32197184,"$1M ARR","尚未达到"]] as const)(
    "clarifies post %i in metadata and on the page without rewriting the excerpt", (id,n,qualifier) => {
      const page = {...post(id),n};
      const html = renderProjectPage(file(page),page);
      expect(html).toContain("<h1>"+scopeOf(page)!.title+"</h1>");
      expect(html).toContain(qualifier);
      expect(html).toContain(page.x);
      expect(html).not.toContain(n);
      expect(scopeOf({...page,n:"作者已修改"})).toBeUndefined();
    },
  );
});
