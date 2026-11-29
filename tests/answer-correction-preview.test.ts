import { describe, expect, it } from "vitest";
import { correctionPreview } from "../scripts/preview-answer-correction.js";
import { renderDayPage, renderIndexPage, renderQuestionPage } from "../shared/ask-public-page.js";

const id = "00000000-0000-4000-8000-000000000001";
const question = "一个合成的课程学习问题？";
const original = { status: "answered", summary: "旧的合成摘要", limitations: "", followups: ["旧的合成追问？"], clarifying_questions: [],
  sections: [{ heading: "合成课程", body: "合成的原始回答。", kind: "source", source_ids: ["S1"] }],
  sources: [{ id: "S1", title: "合成历史来源", url: "https://example.org/historical" }] };
const before = { v: 1, public_id: id, revision: 4, topic_key: "a".repeat(32), topic_label: "合成课程主题", question,
  answer: original, published_at: "2026-11-01T00:00:00Z", updated_at: "2026-11-01T00:00:00Z", share_url: "https://ask.lizheng.ai/s/2026-11-01/synthetic" };
const replacement = { ...original, summary: "修正后的合成摘要", followups: ["修正后的合成追问？"],
  sections: [{ heading: "合成修正", body: "合成的修正回答。", kind: "source", source_ids: ["S1"] }] };

describe("one-answer local correction preview", () => {
  it("uses the same corrected answer for page, day/archive lists and homepage cards", async () => {
    const value = correctionPreview(before, replacement, "2026-11-28T00:00:00Z");
    expect(value.detail).toMatchObject({ public_id: id, revision: 5, question, published_at: before.published_at,
      answer: { summary: replacement.summary, sections: replacement.sections, followups: replacement.followups } });
    expect(value.card!.summary).toBe(replacement.summary);
    const day = value.values.day as Parameters<typeof renderDayPage>[0];
    const days = value.values.days as Parameters<typeof renderIndexPage>[0];
    for (const html of [renderQuestionPage(value.detail!, { related: [], similar: 1, indexable: true }),
      renderDayPage(day, days), renderIndexPage(days, [value.card!])]) {
      expect(html).toContain(replacement.summary); expect(html).not.toContain(original.summary);
    }
    const html = renderQuestionPage(value.detail!, { related: [], similar: 1, indexable: true });
    expect(html).toContain(replacement.followups[0]); expect(html).not.toContain(original.followups[0]);
    expect((await value.read(new URL(`https://fixture.invalid/api/discovery?action=detail&public_id=${id}`)).json()).answer.summary).toBe(replacement.summary);
    expect(value.read(new URL("https://fixture.invalid/api/discovery?action=page&day=2026-10-01&slug=other")).status).toBe(404);
    expect(before.answer).toEqual(original);
  });
  it("rejects a malformed replacement before it can be previewed", () => {
    expect(() => correctionPreview(before, { ...replacement, extra_private_context: "never publish" })).toThrow();
    expect(() => correctionPreview({ ...before, share_url: "https://outside.example/private" }, replacement)).toThrow();
  });
});
