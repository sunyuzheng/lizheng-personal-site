import { COMMUNITY_MEMBERS } from "./community-facts.ts";

/*
 * Recommending Superlinear Academy with a discount code: the terms, the worked amounts, and the
 * words a partner can use. The page (/collab/affiliate), the one-page PDF
 * (scripts/affiliate-one-pager.ts) and the tests all read this file, so a figure is typed once.
 *
 * The terms are the partner programme's standing ones (course-marketing-system,
 * 03_channels/superlinear-partner-program): the audience pays 10% less, the partner is paid 20%
 * of what the audience actually paid, an order counts once it is 15 days old and not refunded.
 * The alumni figures are Yuzheng's of 2026-11-14 (「10% 5%」).
 */

export const AFFILIATE_TERMS = {
  /** What the audience saves with a code, on the course and on the annual membership. */
  audienceDiscount: 0.1,
  /** A partner's share of what the buyer paid. */
  partnerShare: 0.2,
  /** A course alumnus's share of what a friend paid. */
  alumniShare: 0.05,
  /** Days an order waits before it is counted; the course's refund window is 14. */
  pendingDays: 15,
  /** The membership trial a partner's audience can claim. */
  trialDays: 30,
  trialSeats: 100,
  /** Membership payments that count: the first year and the first renewal. */
  membershipPayments: 2,
  /** Alumni whose friends have bought this many times are offered more. */
  alumniStep: 3,
} as const;

/**
 * The yuan prices the examples are worked from: AI Builders 2027 and the Stay annual membership,
 * as the checkout shows them (read from Circle on 2026-12-08). The page states what a partner is
 * paid, never these prices themselves. tests/affiliate.test.ts fails when a figure on the page no
 * longer follows from them.
 */
export const AFFILIATE_CNY_PRICES = { course: 6999, membership: 999 } as const;

export type AffiliateProduct = keyof typeof AFFILIATE_CNY_PRICES;

/** What one order pays out, in yuan, before rounding. */
export function shareOfOrder(
  product: AffiliateProduct,
  share: number = AFFILIATE_TERMS.partnerShare
): number {
  return (
    AFFILIATE_CNY_PRICES[product] *
    (1 - AFFILIATE_TERMS.audienceDiscount) *
    share
  );
}

/** 1259.82 → "1,260"; 179.82 → "180"; 44.96 → "45": a figure to say after 「大约」. */
export function roundYuan(amount: number): string {
  const rounded =
    amount >= 100 ? Math.round(amount / 10) * 10 : Math.round(amount);
  return rounded.toLocaleString("en-US");
}

export function aboutYuan(
  product: AffiliateProduct,
  share: number = AFFILIATE_TERMS.partnerShare
): string {
  return roundYuan(shareOfOrder(product, share));
}

/** 0.2 → "20%". */
export function percent(share: number): string {
  return `${Math.round(share * 100)}%`;
}

const ZH_DIGITS = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九"];

/** 30,000 → 「三万多」: how the spoken lines say the size of the community. */
export function membersSpoken(count: number = COMMUNITY_MEMBERS): string {
  const wan = Math.floor(count / 10_000);
  return wan >= 1 && wan <= 9 ? `${ZH_DIGITS[wan]}万多` : `${wan}万多`;
}

/* ---------- A partner's code and link ---------- */

/** Where a partner's 30-day trial page lives: invite.superlinear.academy/<their code in lower case>. */
export const TRIAL_HOST = "invite.superlinear.academy";
/** The same pages at their earlier address, still standing in show notes written before the short one. */
const TRIAL_EARLIER = "stay.superlinear.academy/invite";
const TRIAL_PAGE = /^[a-z0-9][a-z0-9-]{0,39}$/;
const TRIAL_ADDRESS =
  /^(?:https?:\/\/)?(invite\.superlinear\.academy|stay\.superlinear\.academy\/invite)\/([a-z0-9-]+)\/?(?:[?#].*)?$/i;

/** A code as the checkout takes it: letters and digits, upper case. Anything else gives "". */
export function normalizeCode(raw: string | null | undefined): string {
  const code = (raw ?? "").trim().toUpperCase();
  return /^[A-Z0-9]{2,24}$/.test(code) ? code : "";
}

/**
 * The 30-day trial link a partner was sent, from what they typed or what their link to this page
 * carried: a page name (「myshow」) or the whole address, in either of the two forms these pages
 * have had. Only our own invitation addresses are accepted, so a link to this page can never put
 * someone else's address into the copy. The form the partner holds is the form they get back.
 */
export function normalizeTrial(raw: string | null | undefined): string {
  const value = (raw ?? "").trim();
  if (!value) return "";
  const name = value.toLowerCase();
  if (TRIAL_PAGE.test(name)) return `https://${TRIAL_HOST}/${name}`;
  const match = value.match(TRIAL_ADDRESS);
  if (!match) return "";
  const page = match[2].toLowerCase();
  if (!TRIAL_PAGE.test(page)) return "";
  return match[1].toLowerCase() === TRIAL_HOST
    ? `https://${TRIAL_HOST}/${page}`
    : `https://${TRIAL_EARLIER}/${page}/`;
}

/** What the link to this page carries after the #: `code=MYSHOW&trial=myshow&guest=1`. */
export function readKitHash(hash: string): {
  code: string;
  trial: string;
  hosted: boolean;
} {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  return {
    code: normalizeCode(params.get("code")),
    trial: normalizeTrial(params.get("trial")),
    hosted: params.get("guest") === "1",
  };
}

/** The address of this page with a partner's code filled in: what the team sends with a code. */
export function kitLink(
  base: string,
  input: { code: string; trial?: string; hosted?: boolean }
): string {
  const code = normalizeCode(input.code);
  if (!code) return base;
  const params = [`code=${code}`];
  // The short address travels as its page name; the earlier one whole.
  const trial = normalizeTrial(input.trial);
  const short = `https://${TRIAL_HOST}/`;
  if (trial)
    params.push(
      `trial=${trial.startsWith(short) ? trial.slice(short.length) : trial}`
    );
  if (input.hosted) params.push("guest=1");
  return `${base}#${params.join("&")}`;
}

/* ---------- The words ---------- */

export const AFFILIATE_LINKS = {
  community: "https://www.superlinear.academy/",
  course: "https://ai-builders.com/",
  membership: "https://stay.superlinear.academy/",
} as const;

export const BRAND_LINE = "不怕AI天天变，就来超线性学院";

export interface KitInput {
  /** The partner's code; empty shows a blank to fill in. */
  code: string;
  /** Their audience's 30-day trial link; empty leaves the trial out. */
  trial: string;
  /** Yuzheng has been a guest on their show. */
  hosted: boolean;
}

export const CODE_BLANK = "［你的折扣码］";

/** A piece of a line: plain words, or words that are a link. */
export type Seg = string | { text: string; href: string };
/** A line of copy; an empty line is a blank line between paragraphs. */
export type Line = readonly Seg[];

const shown = (code: string) => code || CODE_BLANK;

const WHO_HE_IS =
  "立正是康奈尔大学的经济学博士，在腾讯做过总监，早期加入的创业公司后来被OpenAI收购了。";

/**
 * For a show's notes: one phone screen. Yuzheng's direction of 2026-11-24: a title, one line
 * saying what this is, then the free community, the course and the membership, each one sentence
 * and a way in. The listener has already heard about it in the episode and is looking for the door.
 */
export function kitShowNotes(input: KitInput): Line[] {
  const code = shown(input.code);
  const lines: Line[] = [
    [`【${BRAND_LINE}】`],
    ["节目中提到的加入方式和听友专属福利："],
    [],
    [
      `1️⃣ 免费社区：${membersSpoken()}人的AI社区，有OpenAI、Anthropic、Google的工程师。`,
    ],
    [
      "创始人立正给腾讯、小红书、美团讲的AI内训，完整录像免费看。👉 ",
      { text: "免费加入", href: AFFILIATE_LINKS.community },
    ],
    [],
    [
      "2️⃣ 课程：学完，任何AI工具到你手里都好用。不用会写代码，一个晚上就能上手。",
    ],
    [
      `AI Builders 2027，听友专属9折，折扣码${code}。👉 `,
      { text: "了解详情", href: AFFILIATE_LINKS.course },
    ],
    [],
    [
      "3️⃣ 会员：每天有人把AI热点拆到底，每月直播答疑。闭门大师课：一年看了三千多份简历的AI公司CEO讲他现在怎么挑人，投了Anthropic C轮的投资人讲2027年怎么把AI判断变成仓位。",
    ],
    [
      `Stay Superlinear年度会员，听友专属9折，折扣码${code}。👉 `,
      { text: "了解详情", href: AFFILIATE_LINKS.membership },
    ],
  ];
  if (input.trial) {
    lines.push([
      "👉 ",
      {
        text: `前${AFFILIATE_TERMS.trialSeats}位听友领取${AFFILIATE_TERMS.trialDays}天免费体验`,
        href: input.trial,
      },
      "，不用绑卡",
    ]);
  }
  return lines;
}

/** For a video description, a pinned comment or a group chat: no links to dress, addresses in full. */
export function kitPlainText(input: KitInput): Line[] {
  const code = shown(input.code);
  // Each way in is a line of its own that ends with its address, so no comma trails an address.
  const lines: Line[] = [
    [
      `${BRAND_LINE}。${membersSpoken()}人在这里分享自己怎么用AI、做成了什么，两位创始人立正和鸭哥平时就在里面答问题。`,
    ],
    [`👉 免费加入：${AFFILIATE_LINKS.community}`],
    [
      `👉 AI Builders 2027课程，专属9折，折扣码${code}：${AFFILIATE_LINKS.course}`,
    ],
    [
      `👉 Stay Superlinear年度会员，专属9折，折扣码${code}：${AFFILIATE_LINKS.membership}`,
    ],
  ];
  if (input.trial) {
    lines.push([
      `👉 会员还可以先免费体验${AFFILIATE_TERMS.trialDays}天，不用绑卡：${input.trial}`,
    ]);
  }
  return lines;
}

/** Every episode can carry this one: a breath at the top or the tail of a show. */
export function kitMention(input: KitInput): string {
  const who = input.hosted
    ? "它是来过我们节目的立正做的AI社区"
    : "它是课代表立正做的AI社区";
  return [
    "顺便提一句超线性学院。",
    `${who}，${membersSpoken()}人，免费加入。`,
    input.hosted ? "" : WHO_HE_IS,
    "他给腾讯、小红书、美团讲的AI内训，在里面能看完整录像。",
    "给咱们听友的链接，还有课程和会员的九折码，都在shownotes里。",
  ].join("");
}

/** The slot a host adds a sentence of their own to. */
export const OWN_WORDS = "［选填：一句你自己的感受］";

/** A break in the middle of an episode, in its paragraphs. */
export function kitMidRoll(input: KitInput): string[] {
  const who = input.hosted ? "来过我们节目的立正" : "课代表立正";
  const trial = input.trial ? `，前一百位还能免费领三十天会员` : "";
  return [
    `这里插一句。AI现在天天出新东西，很多人越追，心里越没底。${who}有句话，叫不追最新，只问到底。${input.hosted ? "" : WHO_HE_IS}${OWN_WORDS}`,
    `他和搭档鸭哥做了一个地方，叫超线性学院。它是一个${membersSpoken()}人的AI社区，免费加入，里面有OpenAI、Google的工程师，也有很多刚开始学的人。立正给腾讯、小红书、美团讲的AI内训，在里面能免费看完整录像。`,
    `想系统学的话，他们有一门课，不用会写代码，学完以后，任何AI工具到你手里都好用。想长期跟着学，还有年度会员，每天有人把AI热点拆到底，每个月有一场闭门大师课。这两样，咱们节目的听友都有九折${trial}。链接和折扣码都在shownotes里。`,
    `${BRAND_LINE}。好，我们继续。`,
  ];
}

/** The episode he is a guest on: how to introduce him, and how to close. */
export function kitGuestEpisode(input: KitInput): {
  opening: string;
  closing: string;
} {
  const trial = input.trial ? "，前一百位还能免费领三十天会员，不用绑卡" : "";
  return {
    opening: `今天的嘉宾是课代表立正。他是康奈尔大学的经济学博士，在腾讯做过总监，早期加入的一家创业公司，后来被OpenAI收购了。现在他和搭档鸭哥在做超线性学院，一个${membersSpoken()}人的AI社区，腾讯、小红书、美团都请他去讲过AI。［一句你为什么请他，或者今天聊什么］`,
    closing: `今天聊到的超线性学院，是免费加入的。立正也给咱们节目的听友留了福利。他们的AI课程和年度会员都打九折${trial}。链接和折扣码我都放在shownotes里了。${BRAND_LINE}。`,
  };
}

/** What a course alumnus sends a friend; the middle is theirs to write. */
export const FRIEND_OWN_WORDS = "［用一句话说你自己学到了什么、做出了什么］";

export function kitFriendNote(code: string): string {
  return `我上过超线性学院的AI Builders。${FRIEND_OWN_WORDS}你要是也想学，结账时填我的码${shown(code)}，课程和年度会员都打九折。课程介绍：${AFFILIATE_LINKS.course}`;
}

/* ---------- What the page and the one-page PDF both say ---------- */

/** The whole arrangement in a paragraph: under the page's title and at the top of the PDF. */
export const AFFILIATE_LEDE = `你有自己的听众、读者或社群，也觉得超线性学院值得推荐，我们就给你一个专属折扣码。听众结账时填它，课程和年度会员都打九折；我们靠它知道是谁推荐的，每个月把听众实付金额的${percent(AFFILIATE_TERMS.partnerShare)}结给你。`;

export const AFFILIATE_STEPS = [
  {
    step: "第一步",
    title: "要一个码",
    detail:
      "发邮件告诉我们三件事：你的节目或账号，听众大概是谁，想用什么码。我们建好码，连同给你听众的30天会员体验链接，一起发给你。",
    brief: "发邮件说说你的节目和听众。码和听众的30天体验链接，我们开好发给你。",
  },
  {
    step: "第二步",
    title: "放出去",
    detail:
      "节目里提一句，简介里贴一段。两样的文案都是现成的，填上你的码就能用。",
    brief: "节目里提一句，简介里贴一段。文案是现成的，填上码就能用。",
  },
  {
    step: "第三步",
    title: "每月结算",
    detail:
      "我们按码对订单，每月发你一份结算单：几单、各付了多少、你的分成是多少。你确认后打款。",
    brief: "每月按码对订单、发你结算单，你确认后打款。",
  },
] as const;

export const AUDIENCE_GETS = [
  {
    name: "课程九折",
    detail: "AI Builders 2027：三门课，买一次，一直能看，后面的更新也包含。",
    brief: "AI Builders 2027：三门课，买一次，一直能看。",
  },
  {
    name: "年度会员九折",
    detail: "Stay Superlinear：每天的AI热点解读、每月直播答疑和闭门大师课。",
    brief: "Stay Superlinear：每天解读AI热点，每月大师课。",
  },
  {
    name: `${AFFILIATE_TERMS.trialDays}天会员体验`,
    detail: `从你的专属链接领，前${AFFILIATE_TERMS.trialSeats}位，不用绑卡，到期自动结束，不会扣款。`,
    brief: `你的专属链接，前${AFFILIATE_TERMS.trialSeats}位，不用绑卡，不会扣款。`,
  },
] as const;

export const PARTNER_GETS = [
  {
    name: `听众实付金额的${percent(AFFILIATE_TERMS.partnerShare)}`,
    detail: "课程和年度会员都算，人民币订单和美元订单都算。",
    brief: "课程和年度会员都算，人民币、美元订单都算。",
  },
  {
    name: `课程一单，大约${aboutYuan("course")}元`,
    detail: "按现在的人民币价格、听众用了九折之后算。",
    brief: "按现在的人民币价格、九折之后算。",
  },
  {
    name: `年度会员一单，大约${aboutYuan("membership")}元`,
    detail: "首年和第一次续费都算。",
    brief: "首年和第一次续费都算。",
  },
] as const;

export const WHY_A_CODE = [
  {
    title: "码能说出口。",
    detail:
      "播客是听的，链接点不了。「结账时填我们节目的码」，一句话就说完，听众记得住。",
  },
  {
    title: "过几天、换台设备再买，也对得上。",
    detail:
      "追踪链接靠浏览器记着听众从哪来，换个设备、清一次记录就断了。码是听众自己填的，什么时候买都算你的。",
  },
  {
    title: "刷卡、微信、支付宝都认。",
    detail: "美元刷卡，人民币走微信或支付宝，结账时都能填码。",
  },
  {
    title: "它是给听众的一份好处。",
    detail: "码本身就是九折。你提它，是给听众带福利；听众也有理由用它。",
  },
  {
    title: "你什么都不用装。",
    detail: "不用注册账号，不用记后台，也不用在链接后面带一串参数。",
  },
] as const;

/* `detail` is what the page says; `brief` is the same thing at the length one sheet allows. */

/** The same reasons and the rules asked about most, each in a sentence: for the one page. */
export const WHY_A_CODE_SHORT =
  "播客里说得出口；听众过几天、换台设备再买也对得上；刷卡、微信、支付宝都能填。";

export const RULES_SHORT = `订单满${AFFILIATE_TERMS.pendingDays}天、没有退款才计入；一笔订单只算一个码；自己买的不算；请向听众说明这是合作。`;

/* ---------- Copying ---------- */

/**
 * A block as plain text: a link becomes its words and its address. The address closes the line,
 * after any words that follow the link, so a comma is never left standing behind a space
 * (「…免费体验，不用绑卡 https://…」, not 「…免费体验 https://… ，不用绑卡」).
 */
export function linesToText(lines: readonly Line[]): string {
  return lines
    .map(line => {
      const words = line
        .map(seg => (typeof seg === "string" ? seg : seg.text))
        .join("");
      const addresses = line.flatMap(seg =>
        typeof seg === "string" ? [] : [seg.href]
      );
      return [words, ...addresses].join(" ").trimEnd();
    })
    .join("\n");
}

const escapeHtml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** A block as rich text: pasted into an editor that keeps links, the links stay links. */
export function linesToHtml(lines: readonly Line[]): string {
  return lines
    .map(line =>
      line.length === 0
        ? "<p><br></p>"
        : `<p>${line
            .map(seg =>
              typeof seg === "string"
                ? escapeHtml(seg)
                : `<a href="${escapeHtml(seg.href)}">${escapeHtml(seg.text)}</a>`
            )
            .join("")}</p>`
    )
    .join("");
}

/**
 * About how long a passage takes to say: syllables at 300 a minute, to the nearest five seconds.
 * Punctuation, spaces and the slots a host fills in are not counted.
 */
export function spokenSeconds(text: string): number {
  const said = text
    .replace(/［[^］]*］/g, "")
    .replace(/[\s，。、：；？！「」『』（）【】,.!?:;"'()\-]/g, "");
  return Math.max(5, Math.round(((said.length / 300) * 60) / 5) * 5);
}
