import { endorsements } from "@/components/PeerEndorsements";
import type { Lang } from "@/contexts/LanguageContext";
import { withLanguage } from "@/lib/language-url";
import { ext } from "@/lib/outbound";
import {
  membersFigure,
  membersWan,
  PROJECTS_FIGURE,
  PROJECTS_ZH,
} from "@shared/community-facts";
import { guestsFigure, guestsZh } from "@shared/guest-facts";
import { Fragment } from "react";
import { Link } from "wouter";
import { HOME_COPY, LINKS, ROSTER } from "./content";
import { Arrow } from "./parts";

// Homepage selections and public review portraits from ai-builders.com/reviews.
// Keep this list independent of the other pages' selections. Affiliations
// identify the individual learners who wrote the reviews. Shuyang (OpenAI) stood here until the
// quotation moved up beside the photograph (Introduction, 2026-12-21); EZ's words are the excerpt
// the course page already carries (CourseReviews).
const learners = [
  {
    name: "EZ",
    company: "Anthropic",
    role: "Engineer",
    avatar: "/avatars/ez-anthropic.webp",
    en: "I love how the course is being structured, it not only use live demo, but also include lots of principles to help build mental models how we can best leverage AI to build!",
    zh: "我很喜欢这门课的设计：既有现场演示，也讲了很多原理，帮助我们建立如何更好地用AI做东西的思维模型。",
  },
  {
    name: "Chairy",
    company: "Google",
    role: "UX Manager",
    avatar: "/avatars/maven-chairy.webp",
    en: "Despite I was working on AI tools day-to-day, I find myself learning something new and in a deeper level, and be able to more effectively leverage AI to build solutions to solve my problems.",
    zh: "即使我的日常工作就是做AI工具，我仍然学到了新的、更深一层的东西，也能更有效地用AI解决自己的问题。",
  },
  {
    name: "Nana",
    avatar: "/avatars/maven-nana.webp",
    company: "DIRECTV",
    role: "Principal Data Scientist",
    en: "Yuzheng is very good at challenging your default thinking and offers good insights on the genAI as a technology itself.",
    zh: "立正特别善于挑战你想当然的看法。他对生成式AI这项技术本身也有很深的见解。",
  },
];

type Props = { lang: Lang; open: boolean };

function Conversations({ lang, open }: Props) {
  const en = lang === "en";
  const event = HOME_COPY[lang].scenes[2];

  return (
    <div className="bio-network">
      <article>
        <div className="bio-kicker">
          {en
            ? "Interviews in English and Chinese since 2020"
            : "中英文长访谈 · 2020年至今"}
        </div>
        <div className="bio-roster-head">
          <h3>
            {en
              ? `Conversations with ${guestsFigure()} guests`
              : `对话${guestsZh()}嘉宾`}
          </h3>
          {/* No number here: beside the rounded one in the heading, the exact one reads as a slip. */}
          <Link className="bio-roster-all" href={withLanguage("/guests", lang)}>
            {en ? "All guests" : "全部嘉宾"} <Arrow />
          </Link>
        </div>
        {/* A name and what a stranger would know them by, a line each: see ROSTER. The whole
            line opens that guest's page, where the videos are, or the video itself where there
            is no page; the arrow says it goes somewhere. */}
        <ul className="bio-roster">
          {ROSTER[lang].map(([name, known, to]) => {
            const line = (
              <>
                <b>{name}</b>
                <span>
                  {known.split("|").map((part, i) => (
                    <Fragment key={part}>
                      {en && i > 0 ? " " : null}
                      <span>
                        {part.includes("¦")
                          ? part
                              .split("¦")
                              .map(piece => <span key={piece}>{piece}</span>)
                          : part}
                      </span>
                    </Fragment>
                  ))}
                </span>
                <Arrow />
              </>
            );
            return (
              <li key={name}>
                {to.startsWith("https://") ? (
                  <a {...ext(to)}>{line}</a>
                ) : (
                  <Link href={withLanguage(`/guests/${to}`, lang)}>{line}</Link>
                )}
              </li>
            );
          })}
        </ul>
      </article>
      <article>
        <div className="bio-kicker">
          {en ? "Co-organizer · November 2026" : "联合主办人 · 2026年11月"}
        </div>
        <h3>{en ? "AI Engineer Shanghai" : "AI Engineer 上海站"}</h3>
        <figure className="bio-conference">
          {open && (
            <img
              src={event.image}
              alt={event.alt}
              width="1280"
              height="720"
              decoding="async"
            />
          )}
          <figcaption>
            {en
              ? "AI Engineer’s first conference in China · 50+ speakers"
              : "AI Engineer首次来到中国 · 50多位讲者"}
          </figcaption>
        </figure>
        <p>
          {en
            ? "I co-organized the conference with Mengying Li, helped shape the program and invited speakers to bring developers from China and the US together."
            : "我和李孟颖联合主办了上海站。我参与策划议程、邀请讲者，给中美两地的开发者牵线。"}
        </p>
      </article>
    </div>
  );
}

function Teaching({ lang, open }: Props) {
  const en = lang === "en";
  const course = HOME_COPY[lang].join.paths.find(
    path => path.href === LINKS.aiBuilders
  );
  return (
    <article className="bio-teaching">
      <div className="bio-course-head">
        <div>
          <div className="bio-kicker">
            {en
              ? "Superlinear Academy · Co-instructor"
              : "超线性学院 · 课程联合主讲"}
          </div>
          <h3>AI Builders</h3>
        </div>
        <dl>
          {course?.stats.map(([value, label]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
          <div>
            <dt>{en ? "community projects" : "社区项目"}</dt>
            <dd>{PROJECTS_FIGURE}</dd>
          </div>
        </dl>
      </div>
      <div className="bio-teaching-copy">
        <p>
          {en ? (
            "I teach students how to decide what’s worth building and who would use it. Yage teaches them how to judge what AI can do and where it can go wrong."
          ) : (
            <>
              我教产品直觉，判断什么值得做、谁会用。
              <br />
              鸭哥教技术直觉，判断AI容易在哪儿出错。
            </>
          )}
        </p>
        <p>
          {en
            ? "AI Coding introduces programming with AI. AI Builders covers the principles and their applications. In AI Architect, students build a project of their own."
            : "AI Coding是AI编程入门课，AI Builders讲原理和应用，AI Architect带学员完成自己的项目。"}
        </p>
      </div>
      <div className="bio-byline">
        <h4>{en ? "From our students" : "学员怎么说"}</h4>
        <a {...ext("https://maven.com/superlinear/aibuilders#reviews")}>
          {en ? "Read the full reviews on Maven" : "Maven评价节选 · 中文译文"}{" "}
          <Arrow />
        </a>
      </div>
      <div className="bio-students">
        {learners.map(review => (
          <figure key={review.name}>
            <figcaption>
              {open && (
                <img
                  src={review.avatar}
                  width={48}
                  height={48}
                  alt=""
                  decoding="async"
                />
              )}
              <div>
                <b>{review.name}</b> · {review.company}
                <small>{review.role}</small>
              </div>
            </figcaption>
            <blockquote>“{review[lang]}”</blockquote>
          </figure>
        ))}
      </div>
    </article>
  );
}

export default function ProfileDetails({ lang, open }: Props) {
  const en = lang === "en";
  return (
    <>
      <Conversations lang={lang} open={open} />
      <Teaching lang={lang} open={open} />
      <dl className="bio-work">
        <div>
          <dt>{en ? "Community" : "创办社区"}</dt>
          <dd>
            {en
              ? `The free community I started at Superlinear Academy has ${membersFigure()} members. They’ve shared ${PROJECTS_FIGURE} projects.`
              : `超线性学院的免费社区已有${membersWan()}名成员，大家分享了${PROJECTS_ZH}个项目。`}
          </dd>
        </div>
        <div>
          <dt>{en ? "Invited talks" : "受邀演讲"}</dt>
          <dd>
            {en
              ? "Amazon, Microsoft, LinkedIn, Pinterest, Yale, Columbia, Cornell and the Chinese University of Hong Kong, among others."
              : "Amazon、Microsoft、LinkedIn、Pinterest，以及耶鲁大学、哥伦比亚大学、康奈尔大学、香港中文大学等。"}
          </dd>
        </div>
        <div>
          <dt>{en ? "Books" : "出版著作"}</dt>
          <dd>
            {en ? (
              <>
                Author of <em>Feels Like Progress</em> and{" "}
                <em lang="zh-CN">《真本事》</em>. Co-author of{" "}
                <em>Growth Data Analytics Playbook</em>.
              </>
            ) : (
              "著有《真本事》《Feels Like Progress》，合著《Growth Data Analytics Playbook》。"
            )}
          </dd>
        </div>
      </dl>
      <article className="bio-endorsements">
        <header>
          <h3>{en ? "In my friends’ words" : "朋友的评价"}</h3>
          <p>
            {en
              ? "All four have also been guests on my show."
              : "这四位朋友也都来过「课代表立正」做客。"}
          </p>
        </header>
        <div className="bio-voices">
          {endorsements.map(item => {
            const person = item[lang];
            return (
              <figure key={item.id}>
                <figcaption>
                  {open && (
                    <img
                      src={item.avatar}
                      alt=""
                      width={48}
                      height={48}
                      decoding="async"
                    />
                  )}
                  <div>
                    <b>{person.name}</b>
                    <small>{person.role}</small>
                  </div>
                </figcaption>
                <blockquote>“{person.quote}”</blockquote>
                <span>{person.subject}</span>
              </figure>
            );
          })}
        </div>
      </article>
    </>
  );
}
