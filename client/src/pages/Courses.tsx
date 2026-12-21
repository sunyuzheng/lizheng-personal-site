import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import { Phrases, SectionLink } from "@/components/home/parts";
import { useLanguage } from "@/contexts/LanguageContext";
import { withLanguage } from "@/lib/language-url";
import { applyPageSeo } from "@/lib/seo";
import { languageAlternates } from "@shared/page-meta";
import {
  COURSE_COPY,
  COURSE_SITE,
  COURSES_PAGE_META,
  MAVEN_COURSE,
  buildCoursesStructuredData,
} from "@shared/courses";
import { Fragment, useEffect } from "react";
import { track } from "@vercel/analytics";
import { Link } from "wouter";
import { ext } from "@/lib/outbound";

/*
 * The courses, on this site: what the three are, who they are for, who teaches, and the way to
 * the course's own site, where the syllabus, the reviews and the prices live (no price here).
 *
 * Until 2026-12-03 the page had a style system of its own (small labels in green capitals, white
 * cards on a sand band, taglines in bold green, icons on links). It now wears the site's language
 * (components/site/subpages.css): one sheet of paper, chapters under an ink rule, the three
 * courses as columns between hairlines, green only on what can be clicked. The words are the same
 * (shared/courses.ts); pages/courses.css holds the two rules that are this page's own.
 */

function Arrow() {
  return <i aria-hidden="true">→</i>;
}

export default function Courses() {
  const { lang } = useLanguage();
  const text = COURSE_COPY[lang];
  useEffect(
    () =>
      applyPageSeo({
        ...COURSES_PAGE_META[lang],
        locale: lang === "en" ? "en_US" : "zh_CN",
        alternates: languageAlternates(
          COURSES_PAGE_META.en.canonical,
          COURSES_PAGE_META.zh.canonical
        ),
        jsonLd: buildCoursesStructuredData(lang),
      }),
    [lang]
  );

  const toCourseSite = (placement: string) => () =>
    track("Course Link", {
      destination: "ai-builders.com",
      placement,
      language: lang,
    });

  return (
    <div
      className={
        lang === "en"
          ? "lz-site lz-home lz-sub lv5 courses l-en"
          : "lz-site lz-home lz-sub lv5 courses"
      }
      lang={lang === "en" ? "en" : "zh-CN"}
    >
      <SiteHeader current="courses" />

      <main>
        <section className="page-head facing">
          <div className="wrap">
            <div>
              <h1>
                {text.title.map((line, index) => (
                  <Fragment key={line}>
                    {index > 0 && <br />}
                    {line}
                  </Fragment>
                ))}
              </h1>
            </div>
            <div>
              <p className="lede">{text.intro}</p>
              <div className="cta-row">
                <a
                  className="btn btn-green"
                  {...ext(COURSE_SITE)}
                  onClick={toCourseSite("hero")}
                >
                  {text.primary}
                </a>
                <SectionLink to="learning-path" className="lz-link">
                  {text.secondary} <Arrow />
                </SectionLink>
              </div>
            </div>
          </div>
        </section>

        {/* ── The three courses, in the order they are taken ── */}
        <section id="learning-path" className="sec ruled">
          <div className="wrap">
            <div className="head">
              <div>
                <h2>
                  <Phrases text={text.pathTitle} />
                </h2>
              </div>
              <p>{text.pathIntro}</p>
            </div>
            <div className="cols">
              {text.courses.map((course, index) => (
                <article key={course.id} id={course.id}>
                  <p className="t">
                    0{index + 1} · {course.language}
                  </p>
                  <h3 lang="en">{course.name}</h3>
                  <p className="role">{course.role}</p>
                  <p>{course.body}</p>
                  {lang==="zh" && <p data-evidence="course" style={{marginTop:16,textDecoration:"underline",textUnderlineOffset:4}}>
                    {course.id==="ai-coding" ? <a href="/wall/p/5-voice-to-ai-workflow-ios-app-testflight">从每天重复的动作开始，看看 Robin 怎样把语音输入做成了自己的工具 →</a>
                      : course.id==="ai-builders" ? <a href="/ideas#builder">同样是资源不够，为什么一次换实现，一次删功能？ →</a>
                      : <a href="/decks/what-ai-cant-give#slide-13">同一批 1,556 次检索，怎样检查改完的应用还能给出原来的结果？ →</a>}
                  </p>}
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ── Who it is for ── */}
        <section className="sec ruled">
          <div className="wrap">
            <div className="head lone">
              <div>
                <h2>
                  <Phrases text={text.fitTitle} />
                </h2>
              </div>
              <p>{text.fit}</p>
            </div>
          </div>
        </section>

        {/* ── Who teaches ── */}
        <section className="sec ruled">
          <div className="wrap">
            <div className="head solo">
              <div>
                <h2>{text.teachersTitle}</h2>
              </div>
            </div>
            <div className="cols pair">
              {text.teachers.map(teacher => (
                <article key={teacher.name}>
                  <p className="t">{teacher.role}</p>
                  <h3>{teacher.name}</h3>
                  <p>{teacher.body}</p>
                  <div className="links">
                    {teacher.href.startsWith("/") ? (
                      <Link
                        className="lz-link"
                        href={withLanguage(teacher.href, lang)}
                      >
                        {teacher.link} <Arrow />
                      </Link>
                    ) : (
                      <a className="lz-link" {...ext(teacher.href)}>
                        {teacher.link} <Arrow />
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ── Before enrolling ── */}
        <section className="sec ruled">
          <div className="wrap">
            <div className="split">
              <div>
                <h2>{text.faqTitle}</h2>
              </div>
              <div>
                <ul className="points">
                  {text.faqs.map(faq => (
                    <li key={faq.q}>
                      <h3>
                        <Phrases text={faq.q} />
                      </h3>
                      <p>{faq.a}</p>
                    </li>
                  ))}
                </ul>
                <div className="cta-row">
                  <Link
                    className="lz-link"
                    href={withLanguage("/for-agents", lang)}
                  >
                    {text.guide} <Arrow />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── The way to the course's own site ── */}
        <section className="sec band closing grain">
          <div className="wrap">
            <div className="split">
              <h2>{text.enrollTitle}</h2>
              <div>
                <p className="say first">{text.enrollIntro}</p>
                <div className="cta-row">
                  <a
                    className="btn btn-ivory"
                    {...ext(COURSE_SITE)}
                    onClick={toCourseSite("enrollment")}
                  >
                    {text.primary}
                  </a>
                  <a
                    className="lz-link"
                    {...ext(MAVEN_COURSE)}
                    onClick={() =>
                      track("Course Link", {
                        destination: "maven.com",
                        placement: "enrollment",
                        language: lang,
                      })
                    }
                  >
                    {text.maven} <Arrow />
                  </a>
                  <a
                    className="lz-link"
                    {...ext("https://www.superlinear.academy/c/ai-resources")}
                  >
                    {text.free} <Arrow />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
