import { Fold, Phrases, SectionLink } from "@/components/home/parts";
import SiteFooter from "@/components/site/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import { useOpenRows } from "@/components/site/rows";
import { ext } from "@/lib/outbound";
import { applyPageSeo } from "@/lib/seo";
import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Link } from "wouter";
import {
  AFFILIATE_LEDE,
  AFFILIATE_LINKS,
  AFFILIATE_STEPS,
  AFFILIATE_TERMS,
  AUDIENCE_GETS,
  BRAND_LINE,
  PARTNER_GETS,
  WHY_A_CODE,
  aboutYuan,
  kitFriendNote,
  kitGuestEpisode,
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
  spokenSeconds,
  TRIAL_HOST,
  type KitInput,
  type Line,
} from "../../../shared/affiliate";
import { AFFILIATE_PAGE_META } from "../../../shared/collab-meta";
import { buildPersonWebPageStructuredData } from "../../../shared/structured-data";

/*
 * Recommending Superlinear Academy with a discount code: the page a partner is sent with their
 * code, and the place they come back to for the words and the rules. Written in Chinese only;
 * the partners it is for publish in Chinese.
 *
 * It is in layers, so that the first screen is the whole arrangement and nothing further down
 * has to be read to start: the offer and the code; three steps; what each side gets; why a code;
 * then the reference a partner returns to (words to use, facts they can state, the fine print),
 * each closed until asked for.
 *
 * A link to this page can carry a partner's code after the # (shared/affiliate.ts, kitLink): the
 * code then stands in the head and in every passage, ready to copy.
 */

const ONE_PAGER = "/collab/affiliate-one-pager-zh.pdf";
const EMAIL = "yz@superlinear.academy";
const COMMUNITY_DM = "https://www.superlinear.academy/u/452cd000";
const PUBLIC_TRAININGS = "https://www.superlinear.academy/c/public";
const ALUMNA_POST =
  "https://www.superlinear.academy/c/share-your-projects/30-000-ai";

/** Where each step's link leads: an email, or a chapter of this page. */
const STEP_LINKS = [
  { label: "发邮件要码", href: "mail" },
  { label: "去拿文案", section: "words" },
  { label: "看细则", section: "rules" },
] as const;

const share = percent(AFFILIATE_TERMS.partnerShare);
const alumniShare = percent(AFFILIATE_TERMS.alumniShare);

function mailto(subject: string, body: string) {
  return `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

const PARTNER_MAIL = mailto(
  "想要一个超线性学院的折扣码",
  "节目或账号（附链接）：\n\n听众大概是谁、有多少：\n\n想用的折扣码（英文或拼音，比如节目名）：\n\n打算放在哪（节目口播、简介、视频、社群……）：\n"
);

const ALUMNI_MAIL = mailto(
  "学员推荐：想要一个我的折扣码",
  "我在超线性学院用的邮箱：\n\n想用的折扣码（英文或拼音）：\n"
);

interface Fact {
  label: string;
  text: string;
  links?: Array<{ label: string; href: string }>;
}

const FACTS: Fact[] = [
  {
    label: "学院",
    text: `超线性学院是立正和鸭哥办的AI社区，${membersSpoken()}人，免费加入。成员里有OpenAI、Anthropic、Google的工程师，也有很多刚开始学的人。`,
    links: [{ label: "superlinear.academy", href: AFFILIATE_LINKS.community }],
  },
  {
    label: "立正",
    text: "康奈尔大学经济学博士，在腾讯做过总监，早期加入的创业公司后来被OpenAI收购。腾讯、小红书、美团都请他讲过AI，内训的完整录像在免费社区里能看。",
    links: [
      { label: "关于立正", href: "/about" },
      { label: "公开的内训录像", href: PUBLIC_TRAININGS },
    ],
  },
  {
    label: "鸭哥",
    text: "哥伦比亚大学电气工程博士，论文近40篇，覆盖AI全顶会。课程是他和立正一起教的。",
  },
  {
    label: "课程",
    text: "AI Builders是三门课：AI Coding、AI Builders、AI Architect。立正和鸭哥教了三年、改了14期。不用会写代码。买一次，三门课一直能看，后面的更新也包含，还带一年会员；买完14天内可以无理由退款。在Maven上的评分是5.0。",
    links: [{ label: "ai-builders.com", href: AFFILIATE_LINKS.course }],
  },
  {
    label: "会员",
    text: "Stay Superlinear年度会员：每天有人把AI热点拆到底，每月直播答疑，每月一场闭门大师课，能当场提问。",
    links: [
      { label: "stay.superlinear.academy", href: AFFILIATE_LINKS.membership },
    ],
  },
  {
    label: "学员的故事",
    text: "一位自称编程门外汉的文科生，从第一堂课学起，自己做项目练了一年半，后来接下第一个付费的AI项目：帮一家中小企业改造业务流程，三万美元。经过是本人写在社区里的。",
    links: [{ label: "读原帖", href: ALUMNA_POST }],
  },
  {
    label: "一句话",
    text: `${BRAND_LINE}。`,
  },
];

const NOT_TO_SAY = [
  "不承诺收入、涨薪，或者找到工作。",
  "不说「终身答疑」。",
  "不把今天的价格说成永久的，价格以听众付款时页面上的为准。",
  "别人的故事，不说成自己的经历。",
];

const RULES = [
  {
    q: "分成怎么算？",
    a: [
      `听众用你的码买课程或年度会员，按他实际付的钱（打完折、不含税）的${share}算。按现在的人民币价格，课程一单大约${aboutYuan("course")}元，年度会员一单大约${aboutYuan("membership")}元。美元订单按同样的比例算。`,
      "课程里已经包含一年会员，这一年不重复算。",
    ],
  },
  {
    q: "什么时候结，怎么给？",
    a: [
      `每月结一次。订单满${AFFILIATE_TERMS.pendingDays}天、没有退款，才计入当月的结算单。结算单上有几单、各付了多少、你的分成是多少，你确认后打款。收款方式在开码时约好。`,
    ],
  },
  {
    q: "一笔订单怎么认是谁带来的？",
    a: [
      "看听众结账时填的码。一笔订单只算给一个码。听众没填码，这一单就对不上了，所以每次提到，都把码带上。",
    ],
  },
  {
    q: "退款的订单呢？",
    a: ["不算。已经结过又退款的，在下一次结算里扣回。"],
  },
  {
    q: "年度会员续费算不算？",
    a: ["首年和第一次续费都算，一共两笔。再往后的续费不算。"],
  },
  {
    q: "码会过期吗？",
    a: ["合作在，码就一直能用。旧节目里留着的码，听众什么时候用都算你的。"],
  },
  {
    q: "我自己用这个码买，算吗？",
    a: ["不算。自己买的、测试用的订单不计分成。"],
  },
  {
    q: "要告诉听众这是合作吗？",
    a: [
      "要。按你所在平台的规矩，说明这是合作、你会拿到分成。我自己做内容也这样：有商业关系，会写明。",
    ],
  },
  {
    q: "平时想查，去哪查？",
    a: [
      "规则和文案都在这一页，随时回来看。订单的数字在每月的结算单里；等不及月底，回邮件问一句，我们查给你。",
    ],
  },
  {
    q: "条件会变吗？",
    a: ["有变化会提前告诉你。已经成交的订单，按成交时的条件结。"],
  },
  {
    q: "想做别的合作？",
    a: [
      "一起做一期节目、给听众办一场活动、别的分成方式，都可以单独聊，写邮件给我。",
    ],
  },
];

/** A passage's words: a link is shown as underlined words, a slot to fill in is set quieter. */
function Words({ lines }: { lines: readonly Line[] }) {
  return (
    <div className="aff-words">
      {lines.map((line, index) =>
        line.length === 0 ? (
          <p key={index} className="gap" aria-hidden="true" />
        ) : (
          <p key={index}>
            {line.map((seg, at) =>
              typeof seg === "string" ? (
                <Fragment key={at}>{slots(seg)}</Fragment>
              ) : (
                <span key={at} className="ln" title={seg.href}>
                  {seg.text}
                </span>
              )
            )}
          </p>
        )
      )}
    </div>
  );
}

/**
 * ［…］ in a passage is a place for the partner's own words. 「折扣码」 keeps to the line of the
 * code it names: on a phone the line otherwise turned between them (折扣／码TEATIME). An address
 * written out keeps to one line as well: Safari turned it after 「https://」.
 */
function slots(text: string): ReactNode {
  const parts = text.split(
    /(折扣码(?:［[^］]*］|[A-Z0-9]{2,24})|［[^］]*］|https?:\/\/[^\s，。；：]+)/
  );
  if (parts.length === 1) return text;
  return parts.map((part, index) => {
    if (part.startsWith("http")) {
      return (
        <span key={index} className="phrase">
          {part}
        </span>
      );
    }
    if (part.startsWith("折扣码")) {
      const code = part.slice(3);
      return (
        <span key={index} className="phrase">
          折扣码
          {code.startsWith("［") ? <span className="slot">{code}</span> : code}
        </span>
      );
    }
    return part.startsWith("［") ? (
      <span key={index} className="slot">
        {part}
      </span>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    );
  });
}

/**
 * Copies a passage and says so for two seconds. Where the browser allows it the passage goes as
 * rich text too, so an editor that keeps links (a podcast's show notes) gets them as links.
 */
function CopyButton({
  text,
  html,
  label = "复制这一段",
}: {
  text: string;
  html?: string;
  label?: string;
}) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  const copy = async () => {
    let done = false;
    try {
      if (
        html &&
        typeof ClipboardItem !== "undefined" &&
        navigator.clipboard?.write
      ) {
        await navigator.clipboard.write([
          new ClipboardItem({
            "text/html": new Blob([html], { type: "text/html" }),
            "text/plain": new Blob([text], { type: "text/plain" }),
          }),
        ]);
        done = true;
      }
    } catch {
      // Some browsers refuse rich text; the plain text below still goes.
    }
    if (!done) {
      try {
        await navigator.clipboard.writeText(text);
        done = true;
      } catch {
        done = false;
      }
    }
    setState(done ? "copied" : "failed");
    window.setTimeout(() => setState("idle"), done ? 2000 : 4000);
  };

  return (
    <button type="button" className="btn btn-line" onClick={copy}>
      <span aria-live="polite">
        {state === "copied"
          ? "已复制"
          : state === "failed"
            ? "没复制上，请选中文字复制"
            : label}
      </span>
    </button>
  );
}

/** Paragraphs of a spoken passage, with a blank line between them. */
const asLines = (paragraphs: readonly string[]): Line[] =>
  paragraphs.flatMap((paragraph, index) =>
    index === 0 ? [[paragraph]] : [[], [paragraph]]
  );

// The page as written out at build time has no layout; measuring only makes sense in the browser.
const useBrowserLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Keeps the code at the top of the page on one line. The style sheet sizes it from its length,
 * which is right for most codes; one made of wide letters (W, M) would still run over, so the
 * browser measures it and sets it as large as fits. Under 12px it is let onto a second line.
 */
function useOneLine(text: string) {
  const ref = useRef<HTMLDivElement>(null);
  useBrowserLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let fittedAt = -1;
    const fit = () => {
      el.style.fontSize = "";
      el.style.whiteSpace = "nowrap";
      for (
        let round = 0;
        round < 6 && el.scrollWidth > el.clientWidth + 0.5;
        round += 1
      ) {
        const size = parseFloat(getComputedStyle(el).fontSize);
        const next = (size * el.clientWidth) / el.scrollWidth - 0.25;
        if (next < 12) {
          el.style.fontSize = "12px";
          el.style.whiteSpace = "";
          break;
        }
        el.style.fontSize = `${next}px`;
      }
      fittedAt = el.clientWidth;
    };
    fit();
    // The face arrives after the first paint, and its letters are not the fallback's width.
    void document.fonts?.ready.then(fit);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth !== fittedAt) fit();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [text]);
  return ref;
}

export default function Affiliate() {
  // What the partner typed, as typed; the passages use what passes the checks.
  const [codeTyped, setCodeTyped] = useState("");
  const [trialTyped, setTrialTyped] = useState("");
  const [hosted, setHosted] = useState(false);
  const [openWords, toggleWords] = useOpenRows();
  const [openRules, toggleRule] = useOpenRows();
  // The passage most partners need stands open; the visitor can close it like any other.
  const [firstClosed, setFirstClosed] = useState(false);

  useEffect(
    () =>
      applyPageSeo({
        ...AFFILIATE_PAGE_META,
        locale: "zh_CN",
        jsonLd: buildPersonWebPageStructuredData({
          canonical: AFFILIATE_PAGE_META.canonical,
          name: AFFILIATE_PAGE_META.title,
          description: AFFILIATE_PAGE_META.description,
          lang: "zh",
          lastModified: AFFILIATE_PAGE_META.lastModified,
        }),
      }),
    []
  );

  // A link to this page can carry the partner's code. It is read after the page is in the
  // browser, so the page as written out at build time is the same for everyone.
  useEffect(() => {
    const read = () => {
      const fromLink = readKitHash(window.location.hash);
      if (!fromLink.code && !fromLink.trial) return;
      setCodeTyped(fromLink.code);
      setTrialTyped(fromLink.trial);
      setHosted(fromLink.hosted);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const kit: KitInput = {
    code: normalizeCode(codeTyped),
    trial: normalizeTrial(trialTyped),
    hosted,
  };
  const trialRefused = trialTyped.trim() !== "" && kit.trial === "";
  const codeRef = useOneLine(kit.code || "MYSHOW");

  const showNotes = kitShowNotes(kit);
  const mention = kitMention(kit);
  const midRoll = kitMidRoll(kit);
  const guest = kitGuestEpisode(kit);
  const plain = kitPlainText(kit);
  const friendNote = kitFriendNote(kit.code);

  const passages: Array<{
    title: string;
    note: string;
    body: ReactNode;
  }> = [
    {
      title: "贴在节目简介里的一段",
      note: "手机上一屏",
      body: (
        <>
          <Words lines={showNotes} />
          <div className="aff-row-acts">
            <CopyButton
              text={linesToText(showNotes)}
              html={linesToHtml(showNotes)}
            />
            <div className="aff-note">
              {/* What copying does is known; what each editor keeps on pasting is not, so say how to check. */}
              <Phrases text="带下划线的字是链接，复制时会一起带上。贴进简介后点一下试试；链接没跟过去，就用最下面的文字版。" />
            </div>
          </div>
        </>
      ),
    },
    {
      title: "每期都能说的一句",
      note: `约${spokenSeconds(mention)}秒`,
      body: (
        <>
          <Words lines={[[mention]]} />
          <div className="aff-row-acts">
            <CopyButton text={mention} />
            <div className="aff-note">放片头或片尾，每期都可以说。</div>
          </div>
        </>
      ),
    },
    {
      title: "节目中间插一段",
      note: `约${spokenSeconds(midRoll.join(""))}秒`,
      body: (
        <>
          <Words lines={asLines(midRoll)} />
          <div className="aff-row-acts">
            <CopyButton text={midRoll.join("\n\n")} />
            <div className="aff-note">放在前一段聊完、下一段开始之前。</div>
          </div>
        </>
      ),
    },
    {
      title: "立正来做客的那一期：开场和结尾",
      note: `约${spokenSeconds(guest.opening)}秒、${spokenSeconds(guest.closing)}秒`,
      body: (
        <>
          <Words lines={asLines([guest.opening, guest.closing])} />
          <div className="aff-row-acts">
            <CopyButton text={`${guest.opening}\n\n${guest.closing}`} />
            <div className="aff-note">
              第一段开场介绍他，第二段放在节目结尾。
            </div>
          </div>
        </>
      ),
    },
    {
      title: "视频简介、评论区、社群里用的文字版",
      note: "网址写全",
      body: (
        <>
          <Words lines={plain} />
          <div className="aff-row-acts">
            <CopyButton text={linesToText(plain)} />
            <div className="aff-note">放不了链接的地方用这一版。</div>
          </div>
        </>
      ),
    },
  ];

  const isOpen = (index: number) =>
    index === 0 ? !firstClosed : openWords.has(index);
  const toggle = (index: number) =>
    index === 0 ? setFirstClosed(closed => !closed) : toggleWords(index);

  return (
    <div className="lz-site lz-home lz-sub lv5" lang="zh-CN">
      {/* The page is in Chinese only: the language switch leads to the English ways to work together. */}
      <SiteHeader current="collab" languageHref="/en/collab" />

      <main>
        {/* On the forest: the whole arrangement in a title and a paragraph, and beside it the one
            thing a partner holds, the code, with what it does for each side. */}
        <section className="forest-head grain">
          <div className="wrap">
            <nav className="crumb" aria-label="位置">
              <Link href="/collab">合作</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">推荐超线性学院</span>
            </nav>
            <div className="aff-top">
              <div>
                <h1>
                  <span className="line">一个折扣码：</span>
                  <span className="line">听众九折，你拿{share}</span>
                </h1>
                {/* Phrase by phrase: on a phone the line otherwise broke inside 「超线性学院」. The
                    last phrase is longer than the narrowest phones' line, so it is told where to
                    turn (before 「结给你」) rather than left to split 「金额」. */}
                <p className="lede aff-lede">
                  <Phrases
                    text={AFFILIATE_LEDE.replace("结给你。", "|结给你。")}
                  />
                </p>
                <div className="cta-row">
                  {kit.code ? (
                    <SectionLink to="words" className="btn btn-ivory">
                      拿我的文案
                    </SectionLink>
                  ) : (
                    <a className="btn btn-ivory" href={PARTNER_MAIL}>
                      要一个折扣码
                    </a>
                  )}
                  <a className="lz-link" href={ONE_PAGER}>
                    下载一页说明（PDF） <i aria-hidden="true">→</i>
                  </a>
                </div>
              </div>
              <figure className="aff-code">
                <div className="t">
                  {kit.code ? "你的折扣码" : "折扣码长这样"}
                </div>
                {/* --n is the code's length: the style sheet sets a long code smaller, on one line. */}
                <div
                  ref={codeRef}
                  className={kit.code.length > 10 ? "code long" : "code"}
                  style={
                    { "--n": (kit.code || "MYSHOW").length } as CSSProperties
                  }
                >
                  {kit.code || "MYSHOW"}
                </div>
                <dl>
                  <div>
                    <dt>听众结账时填它</dt>
                    <dd>九折</dd>
                  </div>
                  <div>
                    <dt>我们按它每月结算</dt>
                    <dd>你拿{share}</dd>
                  </div>
                </dl>
                <figcaption>
                  {kit.code
                    ? "下面的文案已经填上了它，可以直接复制。"
                    : "一般就用节目或账号的名字。"}
                </figcaption>
              </figure>
            </div>
          </div>
        </section>

        {/* Three steps side by side: all a partner has to do. */}
        <section id="steps" className="sec">
          <div className="wrap">
            <div className="head solo">
              <div>
                <div className="eyebrow">怎么开始</div>
                <h2>你要做的只有三步。</h2>
              </div>
            </div>
            <div className="cols">
              {AFFILIATE_STEPS.map((item, index) => {
                const link = STEP_LINKS[index];
                return (
                  <article key={item.title}>
                    <div className="t">{item.step}</div>
                    <h3>{item.title}</h3>
                    <p>
                      <Phrases text={item.detail} />
                    </p>
                    <div className="links">
                      {"href" in link ? (
                        <a className="lz-link" href={PARTNER_MAIL}>
                          {link.label} <i aria-hidden="true">→</i>
                        </a>
                      ) : (
                        <SectionLink to={link.section} className="lz-link">
                          {link.label} <i aria-hidden="true">→</i>
                        </SectionLink>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* What each side gets, as two lists under one line. */}
        <section id="terms" className="sec ruled">
          <div className="wrap">
            <div className="head solo">
              <div>
                <div className="eyebrow">两边的好处</div>
                <h2>
                  <Phrases text="听众拿到什么，|你拿到什么。" />
                </h2>
              </div>
            </div>
            <div className="aff-sides">
              <div className="t">你的听众</div>
              {AUDIENCE_GETS.map(item => (
                <div key={item.name} className="it">
                  <h3>{item.name}</h3>
                  <p>
                    <Phrases text={item.detail} />
                  </p>
                </div>
              ))}
              <div className="t">你</div>
              {PARTNER_GETS.map(item => (
                <div key={item.name} className="it">
                  <h3>{item.name}</h3>
                  <p>
                    <Phrases text={item.detail} />
                  </p>
                </div>
              ))}
            </div>
            <p className="fine">
              <Phrases text="课程里已经包含一年会员，这一年不重复算。以后价格有调整，分成跟着听众实际付的钱走。" />
            </p>
          </div>
        </section>

        {/* Why a code and not a tracking link: what we learned, then the reasons. */}
        <section id="why" className="sec ruled">
          <div className="wrap">
            <div className="split">
              <div>
                <div className="eyebrow">为什么是折扣码</div>
                <h2>
                  <Phrases text="为什么用折扣码，|不用追踪链接。" />
                </h2>
                <p className="say">
                  <Phrases text="两种我们都用过。早期有几档合作的节目没有专属码，它们带来了多少人，到今天也算不出来。后来每家一个码，用了码的订单，都对得上是谁带来的。" />
                </p>
              </div>
              <ul className="points">
                {WHY_A_CODE.map(reason => (
                  <li key={reason.title}>
                    <h3>{reason.title}</h3>
                    <p>
                      <Phrases text={reason.detail} />
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* The words: a partner fills in their code once, and every passage carries it. Each
            passage is a row that opens; the one for a show's notes stands open. */}
        <section id="words" className="sec ruled">
          <div className="wrap">
            <div className="head">
              <div>
                <div className="eyebrow">现成的话</div>
                <h2>
                  <Phrases text="填上你的码，|复制就能用。" />
                </h2>
              </div>
              <p>
                <Phrases text="用你自己的话说就行，句子随便改。三样别改：「超线性学院」这个名字，给听众的福利，还有你的码。能加一句你自己的真事最好，比如你在里面看到的、用上的东西；没有就照着念，别编。" />
              </p>
            </div>

            <div className="aff-fill">
              <label>
                <span>你的折扣码</span>
                <input
                  type="text"
                  inputMode="text"
                  autoCapitalize="characters"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder="MYSHOW"
                  maxLength={24}
                  value={codeTyped}
                  onChange={event =>
                    setCodeTyped(
                      event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "")
                    )
                  }
                />
              </label>
              <label>
                <span>听众的30天体验链接（没有就空着）</span>
                <input
                  type="text"
                  inputMode="url"
                  autoCapitalize="none"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder={`${TRIAL_HOST}/…`}
                  value={trialTyped}
                  aria-describedby={trialRefused ? "aff-trial-note" : undefined}
                  onChange={event => setTrialTyped(event.target.value)}
                />
              </label>
              <label className="aff-check">
                <input
                  type="checkbox"
                  checked={hosted}
                  onChange={event => setHosted(event.target.checked)}
                />
                <span>立正上过我的节目</span>
              </label>
              {trialRefused && (
                <p id="aff-trial-note" className="aff-fill-note">
                  <Phrases
                    text={`这不像我们发给你的那条链接（${TRIAL_HOST}/…），先没放进文案。`}
                  />
                </p>
              )}
            </div>

            <ul className="points rows aff-passages">
              {passages.map((passage, index) => (
                <li key={passage.title}>
                  <div className="row-head">
                    <h3>
                      <button
                        type="button"
                        className="row-toggle"
                        aria-expanded={isOpen(index)}
                        aria-controls={`aff-words-${index + 1}`}
                        onClick={() => toggle(index)}
                      >
                        {passage.title}
                      </button>
                    </h3>
                    <div className="aff-len">{passage.note}</div>
                  </div>
                  <Fold id={`aff-words-${index + 1}`} open={isOpen(index)}>
                    {passage.body}
                  </Fold>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* What a partner can say: each line checks out, with where to check it. */}
        <section id="facts" className="sec ruled">
          <div className="wrap">
            <div className="head">
              <div>
                <div className="eyebrow">可以说的事实</div>
                <h2>
                  <Phrases text="想多讲两句，|从这里拿。" />
                </h2>
              </div>
              <p>
                <Phrases text="每一条都对得上出处，可以直接说。超出这些的说法，先问我们一声。" />
              </p>
            </div>
            <dl className="aff-facts">
              {FACTS.map(fact => (
                <div key={fact.label}>
                  <dt>{fact.label}</dt>
                  <dd>
                    <p>
                      <Phrases text={fact.text} />
                    </p>
                    {fact.links && (
                      <div className="links">
                        {fact.links.map(link => (
                          <a
                            key={link.href}
                            className="lz-link"
                            {...ext(link.href)}
                          >
                            {link.label} <i aria-hidden="true">→</i>
                          </a>
                        ))}
                      </div>
                    )}
                  </dd>
                </div>
              ))}
              <div>
                <dt>别这么说</dt>
                <dd>
                  <ul className="aff-nots">
                    {NOT_TO_SAY.map(line => (
                      <li key={line}>
                        <Phrases text={line} />
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
            </dl>
          </div>
        </section>

        {/* The fine print, as questions that open. */}
        <section id="rules" className="sec ruled">
          <div className="wrap">
            <div className="split">
              <div>
                <div className="eyebrow">细则</div>
                <h2>
                  <Phrases text="钱怎么算，|去哪查。" />
                </h2>
                <p className="say">没写到的，发邮件问我们。</p>
              </div>
              <ul className="points rows">
                {RULES.map((rule, index) => (
                  <li key={rule.q}>
                    <div className="row-head">
                      <h3>
                        <button
                          type="button"
                          className="row-toggle"
                          aria-expanded={openRules.has(index)}
                          aria-controls={`aff-rule-${index + 1}`}
                          onClick={() => toggleRule(index)}
                        >
                          {rule.q}
                        </button>
                      </h3>
                    </div>
                    <Fold
                      id={`aff-rule-${index + 1}`}
                      open={openRules.has(index)}
                    >
                      {rule.a.map(paragraph => (
                        <p key={paragraph}>
                          <Phrases text={paragraph} />
                        </p>
                      ))}
                    </Fold>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* The other programme: someone who took the course recommending it to friends. */}
        <section id="alumni" className="sec ruled">
          <div className="wrap">
            <div className="split">
              <div>
                <div className="eyebrow">上过课的同学</div>
                <h2>
                  <Phrases text="上过课，|想推荐给朋友。" />
                </h2>
                <p className="say">
                  <Phrases
                    text={`上过AI Builders的同学，也可以要一个自己的码。朋友结账时填它，课程和年度会员打九折；你拿朋友实付金额的${alumniShare}，同样每月结算。`}
                  />
                </p>
                <div className="cta-row">
                  <a className="btn btn-green" href={ALUMNI_MAIL}>
                    发邮件要码
                  </a>
                  <a className="lz-link" {...ext(COMMUNITY_DM)}>
                    或在社区里私信我 <i aria-hidden="true">→</i>
                  </a>
                </div>
              </div>
              <div>
                <ul className="points">
                  <li>
                    <h3>朋友：课程和年度会员九折。</h3>
                    <p>
                      <Phrases text="结账时填你的码就行，刷卡、微信、支付宝都能填。" />
                    </p>
                  </li>
                  <li>
                    <h3>你：朋友实付金额的{alumniShare}。</h3>
                    <p>
                      <Phrases
                        text={`按现在的人民币价格，课程一单大约${aboutYuan("course", AFFILIATE_TERMS.alumniShare)}元。怎么认订单、什么时候结，和上面的细则一样。`}
                      />
                    </p>
                  </li>
                  <li>
                    <h3>推荐成了三位以上，我们会主动找你。</h3>
                    <p>到那时候聊更高的比例。</p>
                  </li>
                </ul>
                <div className="aff-friend">
                  <div className="t">发给朋友的话，中间那句写你自己的</div>
                  <Words lines={[[friendNote]]} />
                  <div className="aff-row-acts">
                    <CopyButton text={friendNote} label="复制这段话" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* The way in, on the forest: the page's one loud stop. */}
        <section id="contact" className="sec band grain closing">
          <div className="wrap">
            <div className="split">
              <div>
                <div className="eyebrow">开始</div>
                <h2>要一个折扣码</h2>
              </div>
              <div>
                <p className="say first">
                  <Phrases text="发邮件告诉我们三件事：你的节目或账号，听众大概是谁，想用什么码。想先自己看看值不值得推荐，免费社区直接进。" />
                </p>
                <div className="cta-row">
                  <a className="btn btn-ivory" href={PARTNER_MAIL}>
                    发邮件要码
                  </a>
                  <a className="lz-link" href={ONE_PAGER}>
                    下载一页说明（PDF） <i aria-hidden="true">→</i>
                  </a>
                  <a className="lz-link" {...ext(AFFILIATE_LINKS.community)}>
                    先逛逛免费社区 <i aria-hidden="true">→</i>
                  </a>
                </div>
                <p className="mail">{EMAIL}</p>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
