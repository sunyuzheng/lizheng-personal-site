import type { IncomingMessage, ServerResponse } from "node:http";
import { afterEach, describe, expect, it, vi } from "vitest";
import { archivedAnswer } from "../shared/ask-archive-answer";
import { opsEvent } from "../shared/ask-ops-storage";
import { publicDetail, renderQuestionPage, sourceKind } from "../shared/ask-public-page";
import { renderSharePage } from "../shared/ask-share-page";
import { saveShareCopy, readShareCopy } from "../shared/ask-public-files";
import { followUp } from "../shared/ask-conversation";
import discovery from "../api/ask-lizheng-discovery";

const publicJson = vi.hoisted(() => vi.fn());
vi.mock("../shared/ask-public-files.js", async importOriginal => ({
  ...await importOriginal<typeof import("../shared/ask-public-files")>(), publicJson,
}));
const id = "01234567-89ab-4cde-8f01-23456789abcd";
const created = "2026-12-01T00:00:00Z";
const lesson = {
  id: "S1", title: "AI Builders · 合成课节", date: "2026-12-01", author: "AI Builders 课程团队",
  reason: "查看本节教材中的完整讲解。", excerpt: "合成节选🧪", url: "https://www.superlinear.academy/c/ai/sections/123/lessons/456",
  source_type: "course-lesson", source_visibility: "members-only", text_access: "excerpt-only",
  membership_platform: "circle", evidence_role: "published-source",
};
const answer = (source: Record<string, string> = lesson) => ({
  status: "answered" as const, summary: "合成摘要[S1]。", limitations: "", followups: [], clarifying_questions: [],
  sections: [{ heading: "合成", body: "合成正文[S1]。", source_ids: ["S1"], kind: "source" as const }], sources: [source],
});
const detail = (source = lesson) => ({ public_id: id, revision: 1, topic_key: "a".repeat(32), topic_label: "合成",
  question: "合成问题", published_at: created, updated_at: created, answer: answer(source) });
const record = (source: Record<string, string>) => Buffer.from(JSON.stringify({
  v: 3, event: "finish", status: "answered", record_id: id, duration_ms: 1, error_code: null, answer: answer(source),
}));
const share = (source = lesson) => ({ day: "2026-12-01", slug: "test", question: "合成问题",
  intent: "understand", created_at: created, turns: [], answer: answer(source) });
const options = { related: [], similar: 0, indexable: false };
async function detailApi(source = lesson) {
  publicJson.mockResolvedValueOnce(detail(source));
  const req = { method: "GET", url: `/api/ask-lizheng/discovery/detail?public_id=${id}`, headers: { host: "www.lizheng.ai" } };
  let raw = "";
  const res = { statusCode: 0, setHeader() {}, removeHeader() {}, end(text: string) { raw = text; } };
  await discovery(req as IncomingMessage, res as unknown as ServerResponse);
  return { status: res.statusCode, raw };
}
afterEach(() => publicJson.mockReset());
describe("paid lesson snapshots and reader surfaces", () => {
  it("accepts the exact archive including a 180-code-point excerpt and exposes only the approved snapshot", async () => {
    const source = { ...lesson, excerpt: "🧪".repeat(180) };
    expect(opsEvent(record(source))).toMatchObject({ answer: answer(source) });
    const out = await detailApi(source);
    expect(out.status).toBe(200);
    expect(JSON.parse(out.raw).answer.sources).toEqual([source]);
    expect(followUp(share(source)).answer.sources).toEqual([source]);
  });
  it("renders the right label and lesson on first questions, follow-ups and shares without transcript excerpts in HTML", () => {
    const parsed = publicDetail(detail())!;
    const page = renderQuestionPage(parsed, { ...options, followUps: [followUp(share())] });
    const shared = renderSharePage({ ...share(), turns: [share()] });
    for (const html of [page, shared]) {
      // Two turns, each naming the lesson under its conclusion and again among its sources.
      expect(html.match(/AI Builders · 付费课程/g)).toHaveLength(4);
      expect(html.split(`href="${lesson.url}"`)).toHaveLength(5);
      expect(html).not.toContain(lesson.excerpt);
      expect(html).not.toContain("会员课程");
      expect(html).not.toContain("公开的文章和视频");
    }
  });
  it("requires complete snapshots at ingestion but accepts reader copies where no excerpt was kept", async () => {
    for (const key of Object.keys(lesson)) {
      const partial = Object.fromEntries(Object.entries(lesson).filter(([name]) => key !== name));
      expect(() => opsEvent(record(partial)), key).toThrow();
    }
    const { excerpt, ...rest } = lesson;
    const stored = { ...share(), v: 1, answer: answer(rest) };
    expect((await readShareCopy(stored.day, stored.slug, async () => JSON.stringify(stored)))?.answer.sources).toEqual([rest]);
    expect(renderSharePage(stored)).toContain(lesson.url);
  });
  it("refuses invalid or unapproved fields before archival, rendering, publishing JSON or saving a fallback copy", async () => {
    const write = vi.fn();
    const changes: Record<string, string>[] = [
      { excerpt: "🧪".repeat(181) }, { excerpt: "" }, { excerpt: "https://private.invalid/never" },
      { title: "其他课程" }, { title: "AI Builders · http://private.invalid/" }, { date: "2026-02-31" },
      { author: "wrong" }, { reason: "wrong" }, { evidence_role: "wrong" }, { membership_platform: "other" },
      { source_visibility: "public" }, { text_access: "public" }, { url: lesson.url + "?download=1" },
      { url: lesson.url.replace("www.", "other@www.") }, { source_path: "never" }, { public_copy_url: "https://private.invalid/" },
      { fragment_id: "never" }, { attribution_note: "never" }, { membership_url: "https://private.invalid/" },
    ];
    for (const change of changes) {
      const source = { ...lesson, ...change };
      expect(() => opsEvent(record(source))).toThrow();
      expect(publicDetail(detail(source))).toBeNull();
      expect(() => renderSharePage({ ...share(), turns: [share(source)] })).toThrow();
      expect(() => followUp(share(source))).toThrow();
      expect(await saveShareCopy(share(source), write)).toBe(false);
      const out = await detailApi(source);
      expect(out.status).not.toBe(200);
      expect(out.raw).not.toMatch(/never|private\.invalid|sources/);
    }
    expect(write).not.toHaveBeenCalled();
  });
  it("still preserves old open transcripts and their labels", () => {
    const old = { id: "S1", title: "合成公开文字稿", url: "https://example.test/old", source_visibility: "members-only",
      text_access: "public", source_type: "course-lesson", public_copy_url: "https://example.test/transcript", excerpt: "长".repeat(181) };
    expect(archivedAnswer(answer(old), true)).toEqual(answer(old));
    expect(sourceKind(old)).toBe("会员课程");
    expect(sourceKind({ ...old, source_type: "video", url: "https://www.youtube.com/watch?v=fixture" })).toBe("会员视频");
  });
});
