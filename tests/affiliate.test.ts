import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  AFFILIATE_CNY_PRICES,
  AFFILIATE_LEDE,
  AFFILIATE_LINKS,
  AFFILIATE_STEPS,
  AFFILIATE_TERMS,
  AUDIENCE_GETS,
  CODE_BLANK,
  PARTNER_GETS,
  RULES_SHORT,
  TRIAL_HOST,
  WHY_A_CODE,
  WHY_A_CODE_SHORT,
  aboutYuan,
  kitFriendNote,
  kitGuestEpisode,
  kitLink,
  kitMention,
  kitMidRoll,
  kitPlainText,
  kitShowNotes,
  linesToHtml,
  linesToText,
  membersSpoken,
  normalizeCode,
  normalizeTrial,
  percent,
  readKitHash,
  roundYuan,
  shareOfOrder,
  spokenSeconds,
} from "../shared/affiliate";
import { AFFILIATE_PAGE_META } from "../shared/collab-meta";

const root = path.resolve(import.meta.dirname, "..");
const read = (file: string) => fs.readFileSync(path.join(root, file), "utf-8");

// Made-up partners. Never a real partner's code or page here: this file is public.
const NONE = { code: "", trial: "", hosted: false };
const TEATIME = {
  code: "TEATIME",
  trial: `https://${TRIAL_HOST}/teatime`,
  hosted: true,
};

const allPassages = (kit: typeof NONE) => {
  const guest = kitGuestEpisode(kit);
  return [
    linesToText(kitShowNotes(kit)),
    kitMention(kit),
    kitMidRoll(kit).join("\n\n"),
    guest.opening,
    guest.closing,
    linesToText(kitPlainText(kit)),
  ];
};

describe("the terms and the amounts worked from them", () => {
  it("states the partner programme's standing terms", () => {
    expect(percent(AFFILIATE_TERMS.audienceDiscount)).toBe("10%");
    expect(percent(AFFILIATE_TERMS.partnerShare)).toBe("20%");
    expect(percent(AFFILIATE_TERMS.alumniShare)).toBe("5%");
    expect(AFFILIATE_TERMS.pendingDays).toBe(15);
  });

  it("pays a share of what the buyer paid after the discount", () => {
    expect(shareOfOrder("course")).toBeCloseTo(6999 * 0.9 * 0.2, 6);
    expect(shareOfOrder("membership")).toBeCloseTo(999 * 0.9 * 0.2, 6);
    expect(shareOfOrder("course", AFFILIATE_TERMS.alumniShare)).toBeCloseTo(
      6999 * 0.9 * 0.05,
      6
    );
  });

  it("rounds to a figure that can follow 大约", () => {
    expect(roundYuan(1259.82)).toBe("1,260");
    expect(roundYuan(179.82)).toBe("180");
    expect(roundYuan(314.96)).toBe("310");
    expect(roundYuan(44.96)).toBe("45");
    expect(aboutYuan("course")).toBe("1,260");
    expect(aboutYuan("membership")).toBe("180");
    expect(aboutYuan("course", AFFILIATE_TERMS.alumniShare)).toBe("310");
  });

  it("never rounds an example up past what an order really pays by more than 1%", () => {
    for (const product of ["course", "membership"] as const) {
      for (const share of [
        AFFILIATE_TERMS.partnerShare,
        AFFILIATE_TERMS.alumniShare,
      ]) {
        const exact = shareOfOrder(product, share);
        const shown = Number(aboutYuan(product, share).replace(/,/g, ""));
        expect(shown / exact, `${product} at ${share}`).toBeLessThan(1.01);
        expect(shown / exact, `${product} at ${share}`).toBeGreaterThan(0.98);
      }
    }
  });

  it("says the size of the community the way the spoken lines do", () => {
    expect(membersSpoken(30_000)).toBe("三万多");
    expect(membersSpoken(39_999)).toBe("三万多");
    expect(membersSpoken(41_200)).toBe("四万多");
    expect(membersSpoken(128_000)).toBe("12万多");
    expect(membersSpoken()).toMatch(/万多$/);
  });
});

describe("a partner's code", () => {
  it("is letters and digits, in capitals", () => {
    expect(normalizeCode("teatime")).toBe("TEATIME");
    expect(normalizeCode("  Tea2027 ")).toBe("TEA2027");
  });

  it("is refused when it could not be a code", () => {
    for (const bad of [
      "",
      " ",
      "a",
      "tea time",
      "tea-time",
      "<script>",
      "茶",
      "A".repeat(25),
      null,
      undefined,
    ]) {
      expect(normalizeCode(bad), String(bad)).toBe("");
    }
  });
});

describe("the audience's 30-day trial link", () => {
  it("takes a page name, or the address in either form these pages have had", () => {
    expect(normalizeTrial("teatime")).toBe(`https://${TRIAL_HOST}/teatime`);
    expect(normalizeTrial("TeaTime")).toBe(`https://${TRIAL_HOST}/teatime`);
    expect(normalizeTrial(`${TRIAL_HOST}/teatime`)).toBe(
      `https://${TRIAL_HOST}/teatime`
    );
    expect(normalizeTrial(`https://${TRIAL_HOST}/teatime/?from=x`)).toBe(
      `https://${TRIAL_HOST}/teatime`
    );
    // The earlier address stays the earlier address: it is what the partner's old show notes carry.
    expect(
      normalizeTrial("https://stay.superlinear.academy/invite/teatime/")
    ).toBe("https://stay.superlinear.academy/invite/teatime/");
    expect(normalizeTrial("stay.superlinear.academy/invite/teatime")).toBe(
      "https://stay.superlinear.academy/invite/teatime/"
    );
  });

  it("refuses every other address, so a link to the page cannot plant one in the copy", () => {
    for (const bad of [
      "https://evil.example/teatime",
      "https://evil.example/invite/teatime",
      `https://${TRIAL_HOST}.evil.example/teatime`,
      `https://evil.example/?https://${TRIAL_HOST}/teatime`,
      `https://${TRIAL_HOST}/a/b`,
      "https://stay.superlinear.academy/teatime",
      "javascript:alert(1)",
      "tea time",
      " ",
      null,
      undefined,
    ]) {
      expect(normalizeTrial(bad), String(bad)).toBe("");
    }
  });
});

describe("the link to the page that carries a partner's code", () => {
  const base = AFFILIATE_PAGE_META.canonical;

  it("round-trips through the address", () => {
    const link = kitLink(base, {
      code: "teatime",
      trial: "teatime",
      hosted: true,
    });
    expect(link).toBe(`${base}#code=TEATIME&trial=teatime&guest=1`);
    expect(readKitHash(new URL(link).hash)).toEqual(TEATIME);

    const earlier = "https://stay.superlinear.academy/invite/teatime/";
    const second = kitLink(base, { code: "TEATIME", trial: earlier });
    expect(readKitHash(new URL(second).hash)).toEqual({
      code: "TEATIME",
      trial: earlier,
      hosted: false,
    });
  });

  it("is the plain address when there is no usable code", () => {
    expect(kitLink(base, { code: "" })).toBe(base);
    expect(kitLink(base, { code: "tea time", trial: "teatime" })).toBe(base);
  });

  it("reads nothing from a chapter link or a tampered one", () => {
    expect(readKitHash("#words")).toEqual(NONE);
    expect(readKitHash("")).toEqual(NONE);
    expect(
      readKitHash("#code=%3Cscript%3E&trial=https://evil.example/a")
    ).toEqual(NONE);
    expect(readKitHash("#code=TEATIME&trial=https://evil.example/a")).toEqual({
      code: "TEATIME",
      trial: "",
      hosted: false,
    });
  });
});

describe("the passages", () => {
  it("carry the partner's code wherever a code is named", () => {
    const [showNotes, , , , , plain] = allPassages(TEATIME);
    expect(showNotes.match(/折扣码TEATIME/g)).toHaveLength(2);
    expect(plain.match(/折扣码TEATIME/g)).toHaveLength(2);
    expect(kitFriendNote("TEATIME")).toContain("TEATIME");
    for (const passage of allPassages(TEATIME))
      expect(passage).not.toContain(CODE_BLANK);
  });

  it("show a place for the code when there is none yet", () => {
    expect(
      linesToText(kitShowNotes(NONE)).match(/折扣码［你的折扣码］/g)
    ).toHaveLength(2);
    expect(linesToText(kitPlainText(NONE))).toContain(CODE_BLANK);
    expect(kitFriendNote("")).toContain(CODE_BLANK);
  });

  it("mention the 30-day trial only for a partner who has a trial link", () => {
    for (const passage of allPassages(NONE)) {
      expect(passage).not.toMatch(/30天|三十天/);
      expect(passage).not.toContain(TRIAL_HOST);
    }
    const [showNotes, , midRoll, , closing, plain] = allPassages(TEATIME);
    expect(showNotes).toContain(TEATIME.trial);
    expect(plain).toContain(TEATIME.trial);
    expect(midRoll).toContain("三十天");
    expect(closing).toContain("三十天");
  });

  it("introduce Yuzheng by his record unless he has been on the show", () => {
    expect(kitMention(NONE)).toContain("课代表立正");
    expect(kitMention(NONE)).toContain("康奈尔大学的经济学博士");
    expect(kitMention(TEATIME)).toContain("来过我们节目的立正");
    expect(kitMention(TEATIME)).not.toContain("康奈尔");
    expect(kitMidRoll(NONE).join("")).toContain("课代表立正有句话");
    expect(kitMidRoll(TEATIME).join("")).toContain("来过我们节目的立正有句话");
  });

  it("keep what a partner must not change: the Academy's name and the audience's offer", () => {
    for (const kit of [NONE, TEATIME]) {
      for (const passage of allPassages(kit))
        expect(passage).toContain("超线性学院");
      // The opening of a guest episode introduces him; the offer comes in its closing.
      const opening = kitGuestEpisode(kit).opening;
      for (const passage of allPassages(kit).filter(text => text !== opening)) {
        expect(passage).toMatch(/九折|9折/);
      }
    }
  });

  it("run about as long as the page says", () => {
    expect(spokenSeconds(kitMention(NONE))).toBeGreaterThanOrEqual(20);
    expect(spokenSeconds(kitMention(NONE))).toBeLessThanOrEqual(30);
    expect(spokenSeconds(kitMidRoll(NONE).join(""))).toBeGreaterThanOrEqual(45);
    expect(spokenSeconds(kitMidRoll(TEATIME).join(""))).toBeLessThanOrEqual(65);
    // A place for the partner's own words is not counted as words.
    expect(spokenSeconds("［选填：一句你自己的感受］")).toBe(5);
  });
});

describe("copying a passage", () => {
  it("writes links out in full as plain text", () => {
    const text = linesToText(kitShowNotes(TEATIME));
    for (const href of [...Object.values(AFFILIATE_LINKS), TEATIME.trial]) {
      expect(text).toContain(href);
    }
    expect(text).not.toMatch(/[ \t]+$/m);
  });

  it("ends every line of the plain-text passage that has an address with that address", () => {
    const lines = linesToText(kitPlainText(TEATIME)).split("\n");
    const withAddress = lines.filter(line => line.includes("https://"));
    expect(withAddress).toHaveLength(4);
    for (const line of withAddress) expect(line).toMatch(/：https:\/\/\S+$/);
    expect(lines.join("\n")).not.toMatch(/ [，。；：]/);
  });

  it("closes a line with its address, after the words that follow the link", () => {
    const text = linesToText(kitShowNotes(TEATIME));
    expect(text).toContain(`领取30天免费体验，不用绑卡 ${TEATIME.trial}`);
    // No comma or full stop left standing behind a space.
    expect(text).not.toMatch(/ [，。；：]/);
    expect(
      linesToText([["a ", { text: "b", href: "https://x.test/" }, "，c"]])
    ).toBe("a b，c https://x.test/");
  });

  it("keeps them as links in rich text, and links only to our own addresses", () => {
    const html = linesToHtml(kitShowNotes(TEATIME));
    const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map(match => match[1]);
    expect(hrefs).toEqual([
      AFFILIATE_LINKS.community,
      AFFILIATE_LINKS.course,
      AFFILIATE_LINKS.membership,
      TEATIME.trial,
    ]);
    // Share links leave this page untagged: what a partner pastes is not a visit from lizheng.ai.
    expect(html).not.toContain("utm_");
  });

  it("escapes what it is given", () => {
    expect(
      linesToHtml([
        ["a<b & c", { text: '"x"', href: "https://example.com/?a=1&b=2" }],
      ])
    ).toBe(
      '<p>a&lt;b &amp; c<a href="https://example.com/?a=1&amp;b=2">&quot;x&quot;</a></p>'
    );
    expect(linesToHtml([[]])).toBe("<p><br></p>");
  });
});

describe("what the page and the one-page PDF say", () => {
  const stated = [
    AFFILIATE_LEDE,
    ...AFFILIATE_STEPS.flatMap(step => [step.title, step.detail, step.brief]),
    ...AUDIENCE_GETS.flatMap(item => [item.name, item.detail, item.brief]),
    ...PARTNER_GETS.flatMap(item => [item.name, item.detail, item.brief]),
    ...WHY_A_CODE.flatMap(item => [item.title, item.detail]),
    WHY_A_CODE_SHORT,
    RULES_SHORT,
    ...allPassages(NONE),
    ...allPassages(TEATIME),
    kitFriendNote("TEATIME"),
  ];

  it("names what a partner is paid, never the price of the course or the membership", () => {
    // The personal site states no course or membership price (立正, 2026-11). The examples are
    // amounts paid to the partner, worked from the yuan prices in one place.
    const prices = [
      ...Object.values(AFFILIATE_CNY_PRICES).flatMap(price => [
        String(price),
        price.toLocaleString("en-US"),
      ]),
      "1,048",
      "1048",
      "1,299",
      "1299",
      "$149",
      "¥",
      "￥",
    ];
    const source = read("client/src/pages/Affiliate.tsx");
    for (const price of prices) {
      for (const text of stated) expect(text, price).not.toContain(price);
      expect(source, `${price} in Affiliate.tsx`).not.toContain(price);
    }
  });

  it("states the amounts that follow from the terms", () => {
    expect(PARTNER_GETS[0].name).toBe("听众实付金额的20%");
    expect(PARTNER_GETS[1].name).toBe("课程一单，大约1,260元");
    expect(PARTNER_GETS[2].name).toBe("年度会员一单，大约180元");
    expect(AFFILIATE_LEDE).toContain("打九折");
    expect(AFFILIATE_LEDE).toContain("20%");
    expect(RULES_SHORT).toContain("订单满15天");
  });

  it("keeps to how the Academy is described in public", () => {
    const everything = [...stated, read("client/src/pages/Affiliate.tsx")].join(
      "\n"
    );
    expect(everything).not.toMatch(/主理人/);
    expect(everything).not.toMatch(/两年半|13期/);
    expect(everything).not.toMatch(/超线性学园|Superlinear学院/);
    // 「终身答疑」 appears once, in the list of things not to say.
    expect(everything.match(/终身答疑/g) ?? []).toHaveLength(1);
    // Chinese and Latin text are set without a space between them. An address written out in a
    // plain-text passage keeps the spaces around it, or it would not be read as an address.
    const mixed = /[一-鿿] [A-Za-z0-9]|[A-Za-z0-9] [一-鿿]/;
    for (const text of stated)
      expect(text.replace(/ ?https?:\/\/\S+ ?/g, "")).not.toMatch(mixed);
  });
});

describe("the page's files", () => {
  it("has the files it links to", () => {
    const page = read("client/src/pages/Affiliate.tsx");
    const pdf = page.match(/const ONE_PAGER = "([^"]+)"/)?.[1];
    expect(pdf).toBe("/collab/affiliate-one-pager-zh.pdf");
    expect(
      fs.statSync(path.join(root, "client/public", pdf!)).size
    ).toBeGreaterThan(20_000);
    const image = new URL(AFFILIATE_PAGE_META.ogImage!).pathname;
    expect(
      fs.statSync(path.join(root, "client/public", image)).size
    ).toBeGreaterThan(10_000);
  });

  it("is reachable at its short address and listed for search engines", () => {
    const vercel = JSON.parse(read("vercel.json")) as {
      routes: Array<{
        src?: string;
        status?: number;
        headers?: Record<string, string>;
      }>;
    };
    const short = vercel.routes.find(
      route => route.headers?.Location === "/collab/affiliate"
    );
    expect(short?.status).toBe(308);
    expect(new RegExp(short!.src!).test("/affiliate")).toBe(true);
    expect(new RegExp(short!.src!).test("/affiliates/")).toBe(true);
    expect(new RegExp(short!.src!).test("/affiliate/else")).toBe(false);
    expect(read("scripts/prerender-guests.ts")).toContain(
      'route: "/collab/affiliate"'
    );
    expect(AFFILIATE_PAGE_META.canonical).toBe(
      "https://www.lizheng.ai/collab/affiliate"
    );
  });

  it("gives every rule of its own a prefix, so none reaches another page", () => {
    const css = read("client/src/components/site/subpages.css");
    const block = css.slice(css.indexOf("/* ---------- Affiliate:"));
    const selectors = [...block.matchAll(/^([^@{}\n/][^{}\n]*)\{/gm)].map(
      match => match[1].trim()
    );
    expect(selectors.length).toBeGreaterThan(30);
    for (const selector of selectors) {
      for (const part of selector.split(",")) {
        expect(part, part).toMatch(/\.aff-/);
      }
    }
  });
});
