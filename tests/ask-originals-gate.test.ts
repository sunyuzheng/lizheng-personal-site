import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

type Condition = { type: string; key?: string; value: string };
type Route = { src?: string; dest?: string; status?: number; has?: Condition[]; headers?: Record<string, string>; handle?: string };
const routes: Route[] = JSON.parse(readFileSync("vercel.json", "utf8")).routes;
const APP = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 AskLizhengApp/1.0.2";
const SAFARI = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1";

/** The first route a request to ask.lizheng.ai takes, as Vercel reads the table: top down, every condition met. */
function first(path: string, country: string, agent: string) {
  const header: Record<string, string> = { "x-vercel-ip-country": country, "user-agent": agent };
  return routes.find(route => route.src && new RegExp(`^${route.src.replace(/^\^|\$$/g, "")}$`).test(path) &&
    (route.has || []).every(c => new RegExp(`^${c.value}$`).test(c.type === "host" ? "ask.lizheng.ai" : header[c.key!] ?? "")));
}

describe("the iPhone app in mainland China", () => {
  it.each(["/", "/s/2026-12-01/ai-job", "/q/01234567-89ab-4cde-8f01-23456789abcd", "/s", "/llms.txt"])("opens the originals instead of %s", path => {
    expect(first(path, "CN", APP)).toMatchObject({ status: 307, headers: { Location: "/originals" } });
  });
  it.each(["/api/ask", "/api/search", "/api/meta", "/api/answer-map", "/api/ask-lizheng/share", "/api/ask-lizheng/discovery/lists", "/api/ask-lizheng/discovery/detail", "/api/ask-lizheng/auth/login"])("gets nothing from %s", path => {
    expect(first(path, "CN", APP)?.status).toBe(403);
  });
  it("gets the originals page, its type and its search", () => {
    expect(first("/originals", "CN", APP)?.dest).toBe("/ask-originals");
    expect(first("/api/originals", "CN", APP)?.dest).toContain("ask-lizheng.ai-builders.space/$1");
    expect(first("/s/fonts.css", "CN", APP)?.dest).toBe("/s/$1");
    expect(first("/ask-app/assets/900-B9_L0wIC.css", "CN", APP)?.dest).toBe("/ask-app/assets/$1");
  });
  it.each([["US", APP], ["HK", APP], ["CN", SAFARI], ["US", SAFARI]])("changes nothing elsewhere (%s)", (country, agent) => {
    expect(first("/", country, agent)?.dest).toBe("/ask-app");
    expect(first("/api/ask", country, agent)?.dest).toBe("/api/ask-lizheng");
    expect(first("/s/2026-12-01/ai-job", country, agent)?.dest).toContain("/api/ask-lizheng-share");
  });
});
