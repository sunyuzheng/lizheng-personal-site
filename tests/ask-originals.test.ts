import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { widgetQuestions } from "../shared/ask-discovery-gateway.js";

describe("the originals page", () => {
  const page = readFileSync("client/public/ask-originals/index.html", "utf8");
  it("leads to nothing an AI wrote and asks only for originals", () => {
    const addresses = [...page.matchAll(/(?:href|src|action)=["']([^"']+)["']/g)].map(m => m[1]).concat([...page.matchAll(/fetch\('([^']+)'/g)].map(m => m[1]));
    expect(new Set(addresses)).toEqual(new Set(["https://www.lizheng.ai/favicon.jpg", "/s/fonts.css", "/originals", "/api/originals",
      "https://www.lizheng.ai/ask/privacy", "https://www.lizheng.ai/ask/support"]));
  });
  it("puts what it is given on the page as text", () => expect(page).not.toMatch(/innerHTML|insertAdjacentHTML|document\.write/));
});

describe("the widget's list", () => {
  it("has the shape installed widgets read", () => {
    const lists = { frequent: [{ topic_label: "自媒体", question: "怎么做自媒体", summary: "先想清楚。", likes: 3 }, { question: "" }, { question: "只有问题" }], recent: [{ question: "别的" }] };
    expect(widgetQuestions(lists)).toEqual({ items: [{ topic_label: "自媒体", question: "怎么做自媒体", summary: "先想清楚。" }, { topic_label: null, question: "只有问题", summary: null }] });
    expect(widgetQuestions({ frequent: Array(40).fill({ question: "问" }) }).items).toHaveLength(20);
    expect(widgetQuestions(null)).toEqual({ items: [] });
  });
});
