import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  outbound,
  outboundRel,
  pageKey,
  revealsSource,
  tagAnchors,
  tagged,
} from "../shared/outbound";

const UTM = "utm_source=lizheng.ai&utm_medium=website&utm_campaign=lizheng_";

describe("who is told where a visitor came from", () => {
  it.each([
    "https://ai-builders.com",
    "https://www.ai-builders.com/courses",
    "https://www.superlinear.academy/c/public",
    "https://stay.superlinear.academy/",
    "https://auth.superlinear.academy/sign-in",
    "https://staysuperlinear.com",
    "https://coffee.staysuperlinear.com/books",
    "https://makewhatlasts.com",
    "https://ask.lizheng.ai/",
    "https://city.lizheng.ai/en",
    "https://shop.lizheng.ai",
    "https://acemode-deck.ai-builders.space/",
    "https://www.youtube.com/watch?v=abc",
    "https://youtu.be/abc",
    "https://yuzheng.substack.com/p/x",
    "https://maven.com/superlinear/aibuilders",
  ])("%s is", href => {
    expect(revealsSource(href)).toBe(true);
    expect(outboundRel(href)).toBe("noopener");
  });

  it.each([
    "https://www.linkedin.com/in/someone",
    "https://github.com/sunyuzheng/yuzheng-profile",
    "https://www.amazon.com/dp/123",
    "https://www.xiaoyuzhoufm.com/episode/1",
    "https://someoneelse.substack.com/p/x",
    "https://notlizheng.ai/",
    "https://lizheng.ai.example.com/",
    "https://deck-pi-three.vercel.app/",
  ])("%s is not", href => {
    expect(revealsSource(href)).toBe(false);
    expect(outboundRel(href)).toBe("noopener noreferrer");
  });

  it("gives a link that stays on the site no rel at all", () => {
    for (const href of ["/about", "#ask", "mailto:someone@example.com", "/collab/kit.pdf#page=2", ""]) {
      expect(outboundRel(href)).toBeUndefined();
      expect(outbound(href, "home")).toEqual({ href });
    }
  });
});

describe("which links carry utm parameters", () => {
  it("tags the sites whose backends read them, with the page the link is on", () => {
    expect(tagged("https://ai-builders.com", "home")).toBe(`https://ai-builders.com?${UTM}home`);
    expect(tagged("https://www.superlinear.academy/c/public", "guests")).toBe(`https://www.superlinear.academy/c/public?${UTM}guests`);
    expect(tagged("https://stay.superlinear.academy/", "about_en")).toBe(`https://stay.superlinear.academy/?${UTM}about_en`);
    expect(tagged("https://shop.lizheng.ai", "home")).toBe(`https://shop.lizheng.ai?${UTM}home`);
  });

  it("keeps the rest of the address exactly as written", () => {
    expect(tagged("https://maven.com/superlinear/aibuilders#reviews", "courses")).toBe(`https://maven.com/superlinear/aibuilders?${UTM}courses#reviews`);
    expect(tagged("https://stay.superlinear.academy/?currency=cny&code=a%20b+c", "home")).toBe(`https://stay.superlinear.academy/?currency=cny&code=a%20b+c&${UTM}home`);
    expect(tagged("https://www.superlinear.academy/c/活动?x=1#top", "home")).toBe(`https://www.superlinear.academy/c/活动?x=1&${UTM}home#top`);
  });

  it("leaves an address that already carries utm parameters alone", () => {
    const href = "https://www.superlinear.academy/?utm_source=offline&utm_medium=qr";
    expect(tagged(href, "home")).toBe(href);
  });

  it.each([
    "https://auth.superlinear.academy/sign-in",
    "https://ask.lizheng.ai/",
    "https://city.lizheng.ai/",
    "https://www.youtube.com/watch?v=abc",
    "https://yuzheng.substack.com/p/x",
    "https://coffee.staysuperlinear.com/books",
    "https://www.linkedin.com/in/someone",
    "/about",
    "mailto:someone@example.com",
  ])("does not tag %s", href => {
    expect(tagged(href, "home")).toBe(href);
  });

  it("tags anchors in a page written as HTML and nothing else in it", () => {
    const html =
      '<link rel="canonical" href="https://www.superlinear.academy/c/x">' +
      '<script type="application/ld+json">{"url":"https://ai-builders.com"}</script>' +
      '<a class="a" href="https://www.superlinear.academy/c/x?a=1&amp;b=2" rel="noopener">x</a>' +
      '<a href="https://www.youtube.com/watch?v=1">y</a><a href="/about">z</a>';
    expect(tagAnchors(html, "writing")).toBe(
      '<link rel="canonical" href="https://www.superlinear.academy/c/x">' +
        '<script type="application/ld+json">{"url":"https://ai-builders.com"}</script>' +
        `<a class="a" href="https://www.superlinear.academy/c/x?a=1&amp;b=2&amp;${UTM.replace(/&/g, "&amp;")}writing" rel="noopener">x</a>` +
        '<a href="https://www.youtube.com/watch?v=1">y</a><a href="/about">z</a>'
    );
    expect(tagAnchors(tagAnchors(html, "writing"), "decks")).toBe(tagAnchors(html, "writing"));
  });
});

describe("the page a link is on", () => {
  it.each([
    ["/", "", "home"],
    ["/en", "", "home_en"],
    ["/en/", "", "home_en"],
    ["/about", "", "about"],
    ["/en/about", "", "about_en"],
    ["/guests/some-guest", "", "guests"],
    ["/for-agents", "", "for_agents"],
    ["/book", "", "books"],
    ["/decks/zimeiti/slides", "", "decks"],
    ["/en/collab/creators", "", "collab_en"],
    ["/wall/p/some-project", "", "projects"],
    ["/", "speaker.lizheng.ai", "speaker"],
    ["/", "podcast.lizheng.ai", "podcast"],
    ["/guests", "podcast.lizheng.ai", "guests"],
    ["/window", "city.lizheng.ai", "city"],
    ["/en", "city.lizheng.ai", "city_en"],
    ["/s/2026-12-01/some-answer", "ask.lizheng.ai", "ask"],
  ])("%s on %s is %s", (pathname, hostname, key) => {
    expect(pageKey(pathname, hostname)).toBe(key);
  });

  it("never passes on what a visitor typed, or a token in a private address", () => {
    expect(pageKey("/someone@example.com")).toBe("other");
    expect(pageKey("/guest-intake/9f8e7d6c5b4a")).toBe("guest_intake");
    expect(pageKey("/q/123e4567-e89b-12d3-a456-426614174000")).toBe("other");
  });

  it("knows every page the app routes to", () => {
    const app = readFileSync(path.resolve(__dirname, "../client/src/App.tsx"), "utf8");
    const routes = [...app.matchAll(/path=\{?"(\/[^":]*)/g)].map(match => match[1]);
    expect(routes.length).toBeGreaterThan(20);
    for (const route of routes) {
      if (route === "/404") continue;
      expect(pageKey(route), route).not.toMatch(/^other/);
    }
  });
});

describe("the app's source", () => {
  // The decision lives in shared/outbound.ts. A link written with its own rel would skip it.
  const roots = ["client/src", "client/community-app", "client/wall-app"].map(dir => path.resolve(__dirname, "..", dir));
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const file = path.join(dir, name);
      if (statSync(file).isDirectory()) walk(file);
      else if (/\.(tsx?|html)$/.test(name)) files.push(file);
    }
  };
  roots.forEach(walk);

  it("writes no rel by hand on a link that leaves the site", () => {
    const allowed = new Set([
      // A painting's page at a museum, in a template that is not React.
      "client/src/components/book-gallery/layout.html",
    ]);
    const offenders = files
      .filter(file => !allowed.has(path.relative(path.resolve(__dirname, ".."), file)))
      .filter(file => /noreferrer/.test(readFileSync(file, "utf8")))
      .map(file => path.relative(path.resolve(__dirname, ".."), file));
    expect(offenders).toEqual([]);
  });
});
