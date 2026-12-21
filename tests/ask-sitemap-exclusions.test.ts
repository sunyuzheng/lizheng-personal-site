import type { IncomingMessage, ServerResponse } from "node:http";
import { describe, expect, it, vi } from "vitest";
import handler from "../api/ask-lizheng-public.js";
import { sitemapExclusions } from "../scripts/build-ask-sitemap-exclusions.js";
import { indexable, renderDaySitemap, renderQuestionPage, type PublicCard } from "../shared/ask-public-page.js";

const day = "2026-10-14", path = `/ask/${day}/synthetic`, updated = "2026-10-14T18:00:00.045Z";
const card: PublicCard = {
  public_id: "00000000-0000-4000-8000-000000000001", revision: 1, topic_key: "a".repeat(32), topic_label: "Topic",
  question: "Synthetic question?", summary: "Summary", published_at: updated, updated_at: updated,
  share_url: `https://ask.lizheng.ai/s/${day}/synthetic`,
};
vi.mock("../shared/ask-sitemap-exclusions.generated.js", () => ({ noindexRevisions: { [path]: updated } }));
const { read } = vi.hoisted(() => ({ read: vi.fn() }));
vi.mock("../shared/ask-public-files.js", () => ({ publicJson: read }));

describe("Ask sitemap exclusions", () => {
  it("keeps a noindex question readable in the archive and filters its exact revision without detail reads", async () => {
    const detail = { ...card, answer: { status: "answered", summary: "Summary", sections: [], sources: [], followups: [], limitations: "" } };
    const html = renderQuestionPage(detail, { indexable: indexable(detail), related: [], similar: 0 });
    expect(html).toContain('content="noindex, follow"');
    expect(html).toContain(`"dateModified":"${updated}"`);
    const other = { ...card, public_id: "00000000-0000-4000-8000-000000000002", share_url: card.share_url + "-other" };
    read.mockImplementation(async (query: string) => query.endsWith("action=days")
      ? { days: [{ day, count: 2 }], total: 2 } : { day, cards: [card, other] });
    async function request(route: string) {
      const req = { method: "GET", url: `/?__route=${route}&day=${day}`, headers: { host: "www.lizheng.ai" } };
      const res = { setHeader: vi.fn(), end: vi.fn(), statusCode: 0 };
      await handler(req as IncomingMessage, res as unknown as ServerResponse);
      expect(res.statusCode).toBe(200);
      return res.end.mock.calls[0][0] as string;
    }
    const xml = await request("daysitemap");
    expect(read.mock.calls.map(([query]) => query)).toEqual([`/api/discovery?action=day&day=${day}`, "/api/discovery?action=days"]);
    expect(xml).not.toContain(`${path}</loc>`);
    expect(xml).toContain(`${path}-other</loc>`);
    expect(xml).toContain("<loc>https://www.lizheng.ai/ask</loc>");
    const archive = await request("day");
    expect(archive).toContain('content="noindex, follow"');
    expect(archive).toContain(`href="${path}"`);
  });

  it("reconsiders corrected answers even on the same day and keeps the normal duplicate filter", () => {
    const corrected = { ...card, updated_at: "2026-10-14T18:00:00.046Z" };
    const duplicate = { ...card, share_url: card.share_url + "-copy", duplicate_of: card.public_id };
    const xml = renderDaySitemap({ day, cards: [corrected, duplicate] }, false, { [path]: updated });
    expect(xml.match(/<loc>.*?<\/loc>/g)).toEqual([`<loc>https://www.lizheng.ai${path}</loc>`]);
    expect(renderDaySitemap({ day, cards: [card] }, false, {})).toContain(`${path}</loc>`);
  });

  it("accepts empty audits and public question paths only, with full revision timestamps", () => {
    expect(sitemapExclusions({})).toContain("= {};");
    expect(sitemapExclusions({ [path]: updated })).toContain(`"${path}": "${updated}"`);
    for (const invalid of [null, [], { [path]: day }, { [path]: {} }, { [`/ask/${day}`]: updated }, { [path + "?x"]: updated }]) {
      expect(() => sitemapExclusions(invalid)).toThrow();
    }
  });
});
