import ProfileDetails from "./ProfileDetails";
import type { Lang } from "@/contexts/LanguageContext";
import { withLanguage } from "@/lib/language-url";
import { ext } from "@/lib/outbound";
import { scrollToSection } from "@/lib/scroll";
import { membersFigure } from "@shared/community-facts";
import { guestsFigure } from "@shared/guest-facts";
import { track } from "@vercel/analytics";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Link } from "wouter";
import { LINKS, SECTION } from "./content";
import { Arrow, Phrases } from "./parts";

/**
 * One thing he does, one proof of it (立正, 2026-12-21: 「一件事 一个证据这样的排布」). The proof is a
 * name or a figure a stranger can check; a role already said on the first screen (创始人) is not
 * repeated. The trainings come last, because the photograph under them on a phone is their proof;
 * only companies whose sessions may be named stand here (docs/enterprise-training-offer.md).
 */
type Row = [thing: string, what: string, proof?: string];
const NOW: Record<Lang, () => Row[]> = {
  zh: () => [
    ["办学院", "超线性学院", `${membersFigure()}成员`],
    ["教课程", "AI Builders", "3,000+付费学员"],
    ["做访谈", "课代表立正", "40万+粉丝"],
    ["办大会", "AI Engineer首次来中国", "联合主办"],
    ["讲内训", "腾讯、美团、小红书、|LinkedIn、Amazon、|DoorDash、Pinterest"],
  ],
  en: () => [
    ["Community", "Superlinear Academy", `${membersFigure()} members`],
    ["Courses", "AI Builders", "3,000+ paying students"],
    ["Interviews", `${guestsFigure()} guests`, "400K+ followers"],
    ["Conference", "AI Engineer Shanghai", "Co-organizer"],
    [
      "Training",
      "Tencent, Meituan, Xiaohongshu, LinkedIn, Amazon, DoorDash, Pinterest",
    ],
  ],
};
const BEFORE: Record<Lang, Row[]> = {
  zh: [
    ["Statsig", "早期成员", "公司后被OpenAI收购"],
    ["腾讯", "数据与AI副总监", "带领30人团队"],
    ["Meta", "数据科学家", "Tech Lead"],
    ["Amazon", "经济学家"],
  ],
  en: [
    ["Statsig", "Principal Data Scientist", "Company later acquired by OpenAI"],
    ["Tencent", "Vice Director, Data & AI", "Led a team of 30"],
    ["Meta", "Data Scientist", "Tech Lead"],
    ["Amazon", "Economist"],
  ],
};

function Facts({
  id,
  title,
  rows,
}: {
  id: string;
  title: string;
  rows: Row[];
}) {
  return (
    <div className={`bio-facts bio-${id}`}>
      <h2 id={id === "now" ? "intro-title" : undefined}>{title}</h2>
      <dl>
        {rows.map(([thing, what, proof]) => (
          <div key={thing}>
            <dt>{thing}</dt>
            <dd>
              <span>
                <Phrases text={what} />
              </span>{" "}
              {proof && <span className="bio-proof">{proof}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export default function Introduction({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const toggle = useRef<HTMLButtonElement>(null);
  const originalTop = useRef<number | null>(null);
  const [open, setOpen] = useState(false);

  // RouteScroll restores a pixel position on Back. Keep that position in the
  // same chapter without adding a history entry for a disclosure.
  useEffect(() => {
    setOpen(history.state?.introOpen === true);
  }, []);

  function expand(next: boolean) {
    const button = toggle.current;
    if (!button) return;
    if (next) originalTop.current = button.getBoundingClientRect().top;
    flushSync(() => setOpen(next));
    try {
      history.replaceState({ ...history.state, introOpen: next }, "");
    } catch {
      // The disclosure also works when history changes are unavailable.
    }
    if (next) {
      try {
        track("Home Fold", { part: "intro", lang });
      } catch {}
      scrollToSection("intro-reading");
    } else {
      // Both close controls return to the same line of the short biography.
      const top = originalTop.current;
      button.focus({ preventScroll: true });
      if (
        top !== null &&
        top >= 74 &&
        top + button.offsetHeight <= innerHeight
      ) {
        window.scrollBy({
          top: button.getBoundingClientRect().top - top,
          behavior: "instant",
        });
      } else {
        button
          .closest("section")
          ?.scrollIntoView({ block: "center", behavior: "instant" });
        button.scrollIntoView({ block: "nearest", behavior: "instant" });
      }
    }
  }

  return (
    <section
      className="home-intro"
      id={SECTION.introduction}
      aria-labelledby="intro-title"
    >
      <Facts
        id="now"
        title={en ? "What I do now" : "现在做的事"}
        rows={NOW[lang]()}
      />
      <figure className="bio-lead">
        <div className="bio-photo">
          <img
            src="/home/doordash-seattle.jpg"
            alt={
              en
                ? "Yuzheng Sun teaching the DoorDash Analytics team in Seattle"
                : "孙煜征在西雅图给DoorDash数据分析团队讲AI"
            }
            width={1702}
            height={1276}
            loading="lazy"
            {...({ fetchpriority: "low" } as Record<string, string>)}
            decoding="async"
          />
        </div>
        <figcaption>
          <span>
            {en
              ? "DoorDash Analytics, Seattle"
              : "DoorDash数据分析团队 · 西雅图"}
          </span>
          <Link href={withLanguage("/collab/enterprise", lang)}>
            {en ? "For your team" : "企业合作"} <Arrow />
          </Link>
        </figcaption>
      </figure>
      <Facts
        id="before"
        title={en ? "Previously" : "此前"}
        rows={BEFORE[lang]}
      />
      <div
        id="intro-reading"
        className={open ? "bio-switch reading" : "bio-switch"}
      >
        {open && (
          <p id="intro-preface">
            <strong>{en ? "Yuzheng Sun" : "孙煜征"}</strong>
            <span>{en ? "Seattle" : "课代表立正"}</span>
          </p>
        )}
        <button
          type="button"
          id="intro-toggle"
          className="bio-toggle"
          ref={toggle}
          aria-expanded={open}
          aria-describedby={open ? "intro-preface" : undefined}
          aria-controls="intro-details"
          onClick={() => expand(!open)}
        >
          {open
            ? en
              ? "Show less"
              : "收起介绍"
            : en
              ? "More about me"
              : "展开个人介绍"}
          <ChevronDown aria-hidden="true" size={20} />
        </button>
        {!open && (
          <span className="bio-preview">
            {en ? "Guests, courses & reviews" : "访谈嘉宾、课程与评价"}
          </span>
        )}
      </div>
      <div id="intro-details" hidden={!open}>
        <ProfileDetails lang={lang} open={open} />
        <div className="bio-sources">
          <Link href={withLanguage("/about", lang)}>
            {en ? "Profile" : "完整履历"} <Arrow />
          </Link>
          {!en && (
            <a href="/ideas">
              立正的八个问题 <Arrow />
            </a>
          )}
          <Link href={withLanguage("/decks", lang)}>
            {en ? "Slides" : "演讲资料"} <Arrow />
          </Link>
          <a {...ext(LINKS.openTrainings)}>
            {en ? "Workshops" : "免费内训录像"} <Arrow />
          </a>
          <button type="button" onClick={() => expand(false)}>
            {en ? "Show less" : "收起介绍"}
            <ChevronUp size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
