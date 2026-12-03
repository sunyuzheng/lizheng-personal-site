import { describe, expect, it } from "vitest";
import { HOME_COPY } from "../client/src/components/home/content.ts";
import { buildAskLlmsTxt, buildLlmsTxt, LLMS_REVIEWED_AT } from "../scripts/llms-txt.ts";
import { askCorpusLine } from "../shared/ask-corpus.ts";
import { membersFigure, PROJECTS_FIGURE } from "../shared/community-facts.ts";
import { guestsFigure } from "../shared/guest-facts.ts";
import { WALL_HUBS } from "../shared/wall-hubs.ts";

const text = buildLlmsTxt();

describe("llms.txt says what the pages say", () => {
  it("lists every essay the homepage features, in both languages", () => {
    for (const lang of ["zh", "en"] as const)
      for (const essay of HOME_COPY[lang].writing.essays) expect(text, essay.title).toContain(`(${essay.href})`);
  });

  it("states guests, members, projects and the Ask Lizheng material with the pages' own figures", () => {
    expect(text).toContain(`${guestsFigure()} guests`);
    expect(text).toContain(`${membersFigure()} members`);
    expect(text).toContain(`${PROJECTS_FIGURE} member projects`);
    expect(text).toContain(askCorpusLine("en"));
    expect(buildAskLlmsTxt()).toContain(askCorpusLine("en"));
  });

  it("states one member count and one project count", () => {
    const evidence = text.slice(text.indexOf("## Current Public Evidence"), text.indexOf("## Books"));
    expect(evidence.match(/members in the free/g)).toHaveLength(1);
    expect(evidence).not.toMatch(/\b[79]00\+/);
  });

  it("names every topic of the project wall", () => {
    for (const hub of WALL_HUBS) expect(text).toContain(`/wall/t/${hub.key}`);
  });

  it("carries the review date and none of what went stale before", () => {
    expect(text).toContain(`last reviewed on ${LLMS_REVIEWED_AT}`);
    // Three courses since 2026-11; AI Engineer Shanghai was held on 2026-11-05 and 06.
    expect(text).not.toMatch(/four-course|four courses/i);
    expect(text).not.toMatch(/until the event has taken place/i);
    expect(text).toContain("three-course learning path");
    // Ask Lizheng is introduced, with where its public pages are.
    expect(text).toContain("https://www.lizheng.ai/ask/sitemap.xml");
    expect(text).toContain("https://ask.lizheng.ai/s/sitemap.xml");
  });

  it("leaves no template value unfilled", () => {
    for (const file of [text, buildAskLlmsTxt()]) {
      expect(file).not.toMatch(/undefined|NaN|\$\{/);
      expect(file.endsWith("\n")).toBe(true);
    }
  });
});
