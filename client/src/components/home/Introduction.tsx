import ProfileDetails from "./ProfileDetails";
import type { Lang } from "@/contexts/LanguageContext";
import { withLanguage } from "@/lib/language-url";
import { ext } from "@/lib/outbound";
import { scrollToSection } from "@/lib/scroll";
import { membersFigure } from "@shared/community-facts";
import { guestsFigure, guestsZh } from "@shared/guest-facts";
import { track } from "@vercel/analytics";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Link } from "wouter";
import { LINKS, SECTION } from "./content";
import { Arrow } from "./parts";

export default function Introduction({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const current = en
    ? [
        ["Superlinear Academy", "Founder", `${membersFigure()} members`],
        [
          "Interviews",
          `${guestsFigure()} guests`,
          "400K+ followers across platforms",
        ],
        ["AI Engineer", "Shanghai co-organizer"],
        ["AI Builders", "Co-instructor", "3,000+ paying students"],
      ]
    : [
        // The first screen calls him the academy's founder; the list of what he does now says so too.
        ["超线性学院", "创始人", `${membersFigure()}成员`],
        ["课代表立正", `对话${guestsZh()}嘉宾`, "40万+粉丝"],
        ["AI Engineer", "上海站联合主办人", "中国首届"],
        ["AI Builders", "联合主讲", "3,000+付费学员"],
      ];
  const career = en
    ? [
        [
          "Statsig",
          "Principal Data Scientist",
          "Company later acquired by OpenAI",
        ],
        ["Tencent", "Vice Director, Data & AI", "Led a team of 30"],
        ["Meta", "Data Scientist"],
        ["Amazon", "Economist"],
      ]
    : [
        ["Statsig", "早期成员", "公司后被OpenAI收购"],
        ["腾讯", "数据与AI副总监", "带领30人团队"],
        ["Meta", "数据科学家"],
        ["Amazon", "经济学家"],
      ];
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
      <div className="bio-summary">
        {[
          { heading: en ? "What I do now" : "现在做的事", rows: current },
          { heading: en ? "Previously" : "此前", rows: career },
        ].map(({ heading, rows }, i) => (
          <Fragment key={heading}>
            <h2 id={i === 0 ? "intro-title" : undefined}>{heading}</h2>
            <dl className="bio-highlights">
              {rows.map(([title, role, detail]) => (
                <div key={title}>
                  <dt>{title}</dt>
                  <dd>
                    {role}
                    {detail && <span>{detail}</span>}
                  </dd>
                </div>
              ))}
            </dl>
          </Fragment>
        ))}
      </div>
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
            <b>DoorDash</b>
            {en ? " · Analytics AI workshop" : " 数据分析团队AI培训"}
          </span>
          <span>{en ? "Seattle" : "西雅图"}</span>
          {/* Two sentences, his wording (2026-12-19). The words that make each claim are its
              link: the reviews are on the course site, the trainings on his page for companies. */}
          <span className="bio-training">
            {en ? (
              <>
                <span>
                  Our courses have earned{" "}
                  <a {...ext(LINKS.aiBuilders)}>praise under real names</a> from
                  engineers at OpenAI, Anthropic, Google and elsewhere, and from
                  people in many other lines of work.
                </span>
                <span>
                  I’ve also{" "}
                  <Link href={withLanguage("/collab/enterprise", lang)}>
                    run AI training
                  </Link>{" "}
                  for R&D leaders at Tencent, engineering and business teams at
                  Meituan, non-engineers at Xiaohongshu, data scientists at
                  Pinterest, and other companies in China and the US.
                </span>
              </>
            ) : (
              // One span a phrase: on a wide line a sentence breaks between them, not in a word.
              <>
                <span>
                  {/* The first sentence breaks at its comma. */}
                  <span>
                    我们的课程受到OpenAI、Anthropic、Google等公司工程师，
                  </span>
                  <span>
                    以及各行各业人士的
                    <a {...ext(LINKS.aiBuilders)}>具名好评</a>。
                  </span>
                </span>
                <span>
                  <span>我还给腾讯的研发负责人、</span>
                  <span>美团的技术和业务团队、</span>
                  <span>小红书非技术岗位的员工、</span>
                  <span>Pinterest数据科学家等</span>
                  <span>
                    中美公司
                    <Link href={withLanguage("/collab/enterprise", lang)}>
                      培训过AI
                    </Link>
                    。
                  </span>
                </span>
              </>
            )}
          </span>
        </figcaption>
      </figure>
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
          {!en && <a href="/ideas">立正的八个问题 <Arrow /></a>}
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
