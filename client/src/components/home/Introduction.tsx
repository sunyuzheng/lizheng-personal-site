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
        ["AI Engineer", "Shanghai co‑organizer"],
        ["AI Builders", "Co-instructor", "3,000+ paying students"],
      ]
    : [
        // The first screen calls him the academy's founder; the list of what he does now says so too.
        ["超线性学院", "创始人", `${membersFigure()}成员`],
        ["课代表立正", `对话${guestsZh()}嘉宾`, "40万+粉丝"],
        ["AI Engineer大会", "上海站联合主办人", "第一次来中国"],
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
                  <dt>
                    {/* Where the column is narrow, what kind of thing it is goes under its name. */}
                    {title.replace(/大会$/, "")}
                    {title.endsWith("大会") && <span>大会</span>}
                  </dt>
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
          {/* A student's own words, then the trainings in his (2026-12-19). Until 2026-12-21 the
              first was a sentence of ours saying the courses were well reviewed. The way to the
              other reviews, all under real names, stands beside the student's name; the three
              under 「展开个人介绍」 are by other students. */}
          <span className="bio-training">
            <span className="bio-quote">
              <q>
                {en ? (
                  "There are many courses teaching you specific tricks but this course helps you build the right mindset and empower you to teach yourself more effectively."
                ) : (
                  <>
                    <span>很多课程教具体技巧；</span>
                    <span>这门课帮你建立正确的思维方式，</span>
                    <span>也让你更有效地继续自学。</span>
                  </>
                )}
              </q>
              <cite>
                <span>
                  Shuyang · OpenAI · AI Builders{en ? " student" : "学员"}
                </span>
                <a {...ext(LINKS.aiBuilders)}>
                  {en ? "More reviews of our courses" : "更多具名评价"}
                </a>
              </cite>
            </span>
            {en ? (
              <>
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
