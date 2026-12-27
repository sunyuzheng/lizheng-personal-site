import type { GuestProfile } from "@shared/guest-data";
import { chapterUrl } from "@shared/guest-episode-notes";
import { features, highlights } from "@shared/guest-discovery";
import { topicLink, type Topic } from "@shared/reading";
import { ext, extNew } from "@/lib/outbound";
import { CopySource } from "./GuestChapters";
import { GuestGuide } from "./GuestReading";
import { interviews, passageSource } from "@shared/guest-interviews";
import { InterviewNotes } from "./InterviewNotes";

const hiring =
  "https://www.superlinear.academy/c/recording/davin-dong-how-ai-companies-hire";
const workspaces = "https://www.superlinear.academy/c/recording/orca";
const cv = "https://www.youtube.com/watch?v=4eYzTGxZazw";
const interview = "https://www.youtube.com/watch?v=CD3V4Z5hCgM";
const orca = "https://www.youtube.com/watch?v=LZlbXApG60E";

export function GuestOpening({ guest }: { guest: GuestProfile }) {
  const feature = features[guest.slug];
  const interviewNotes = interviews[guest.slug];
  const first =
    interviewNotes && passageSource(guest, interviewNotes.passages[0]);
  const highlight = highlights[guest.slug];
  const episode =
    highlight && guest.episodes.find(e => e.videoId === highlight.video);
  const chapter = episode?.notes?.chapters.find(
    c => c.seconds === highlight.seconds
  );
  if (!feature && !chapter) return <GuestGuide guest={guest} />;
  return (
    <div className="lz-opening-question">
      {feature ? (
        <>
          <small>{feature.label}</small>
          <h2>{feature.title}</h2>
          {interviewNotes && <p>{interviewNotes.intro}</p>}
          {guest.slug === "davin-dong" && (
            <p>
              2022年，董有超讲怎样让面试官一眼看出你的长处。四年后，他给自己的公司招人，让AI先写出至少两条拒绝理由。
            </p>
          )}
          <a className="lz-read-case" href="#guest-feature">
            {feature.action} ↓
          </a>
          {first && (
            <a {...ext(chapterUrl(first.episode.url, first.chapter.seconds))}>
              {first.chapter.time}　听原声 ↗
            </a>
          )}
          {guest.slug === "davin-dong" && (
            <a {...ext(chapterUrl(cv, 1380))}>23:00　听他拆简历 ↗</a>
          )}
          {guest.slug === "jinjing-liang" && (
            <a {...ext(chapterUrl(orca, 1277))}>21:17　听原声 ↗</a>
          )}
          {guest.slug === "liu-ruoxi" && (
            <a {...ext(chapterUrl(interview, 272))}>04:32　听英文原题 ↗</a>
          )}
        </>
      ) : (
        episode &&
        chapter && (
          <>
            <h2>{highlight.question}</h2>
            <a {...ext(chapterUrl(episode.url, chapter.seconds))}>
              {chapter.time}　{chapter.title} ↗
            </a>
          </>
        )
      )}
    </div>
  );
}

function NextTopic({ id }: { id: Topic }) {
  const link = topicLink(id);
  return (
    <a className="lz-next-topic" href={link.href}>
      {link.title} →
    </a>
  );
}

function Resume({ permalink }: { permalink: string }) {
  const original = chapterUrl(cv, 261);
  return (
    <>
      <h2>你说这个项目是你做的，面试官凭什么信？</h2>
      <div className="lz-then-now">
        <article>
          <small>2022.02.01　立正访谈</small>
          <h3>先让人看到最有说服力的经历</h3>
          <p>
            三年前的实习最能证明你适合这份工作，就把它排在最近的一段实习前面。用一行交代项目背景，接着写你做了什么、带来了什么结果。
          </p>
          <a {...ext(original)}>04:21　听董有超讲怎么排经历 ↗</a>
          <div className="lz-source-line">
            <a href="#video-4eYzTGxZazw">看这期的章节 ↓</a>
            <CopySource
              lang="zh"
              text={[
                "董有超与课代表立正，2022年2月1日，《看了才知道，简历竟然应该这么改？》04:21，怎样安排简历里的经历。",
                permalink,
                original,
              ].join("\n")}
            />
          </div>
        </article>
        <article>
          <small>2026.11.06　超线性学院大师课</small>
          <h3>同一句“做过”，证据有多强？</h3>
          <p>
            Cookiy
            AI的第一版招聘Agent挑出38个“必聊”，一场面试都没约成。董有超后来改了规则。AI先写出至少两条拒绝理由，再谈优点。一项成果也要分清楚，是上线过的产品、候选人的自述，还是课程作业。
          </p>
          <a {...ext(hiring)}>读招聘Agent改版的经过 ↗</a>
          <div className="lz-source-line">
            <span>鸭哥主持，立正整理</span>
            <CopySource
              lang="zh"
              text={[
                "董有超谈Cookiy AI的招聘Agent，2026年11月6日，Stay Superlinear大师课第4期。鸭哥主持，立正整理。",
                permalink,
                hiring,
              ].join("\n")}
            />
          </div>
        </article>
      </div>
      <p className="lz-try-it">
        把简历里的“熟练使用Claude
        Code”遮住。剩下的文字里，能看出你交付了什么吗？试着补上一处AI做错、你亲手纠正的细节。
      </p>
      <small>
        以上为两次谈话的整理。<a href="/about">立正投资了Cookiy AI。</a>
      </small>
    </>
  );
}

function Workspaces({ permalink }: { permalink: string }) {
  const original = chapterUrl(orca, 1277);
  return (
    <>
      <small>2026.08.19　梁津晶谈Orca · 访谈整理</small>
      <h2>400多个，数的是代码工作区</h2>
      <p>
        梁津晶当时在Orca里积累了400多个独立代码工作区（Git
        worktree），其中200多个已经变成定时运行的流程。比如负责发布的Agent每小时检查一次进度，遇到需要她做决定的事才来找她。
      </p>
      <p>
        所以，400多个数的是积累下来的工作区。单凭这个数字，算不出某一刻有多少个Agent在跑，更算不出她得同时处理多少件事。
      </p>
      <div className="lz-source-line">
        <a {...ext(original)}>21:17　听她讲怎样管理任务 ↗</a>
        <a {...ext(workspaces)}>核对文字整理 ↗</a>
        <CopySource
          lang="zh"
          text={[
            "梁津晶与课代表立正，2026年8月19日访谈，21:17。400多个指积累的代码工作区，其中200多个已成为定时流程。",
            permalink,
            original,
            workspaces,
          ].join("\n")}
        />
      </div>
      <small>
        立正在这次访谈后投资了Orca。<a href="/about">查看投资关系 →</a>
      </small>
      <NextTopic id="coding-agents" />
    </>
  );
}

function Practice({ permalink }: { permalink: string }) {
  const prompt = chapterUrl(interview, 272);
  return (
    <>
      <small>英文模拟面试 · 根据刘若曦和立正的对谈改编</small>
      <h2>如果只问面试官一句，你会先确认什么？</h2>
      <p>
        DoorDash想让商家自己出钱，给顾客限时折扣。面试官想知道商家有没有兴趣。你准备去查历史价格，还是先看看有多少商家真的设置过折扣？
      </p>
      <div className="lz-source-line">
        <a {...extNew(prompt)}>04:32　听立正出题 ↗</a>
        <CopySource
          lang="zh"
          text={[
            "刘若曦与课代表立正，数据科学Product Sense模拟面试，04:32，DoorDash商家限时折扣。",
            permalink,
            prompt,
          ].join("\n")}
        />
      </div>
      <details>
        <summary>想好再看，两个人在哪儿听岔了？</summary>
        <p>
          刘若曦起初以为团队正决定要不要开发这个功能，就想从历史降价记录里找促销需求。立正心里的前提是功能已经做好了，团队在考虑要不要让更多商家使用。
        </p>
        <p>
          换成后一个前提，你可以先问商家从哪里看到这个功能。拿到使用机会的商家里，多少家真的设置了折扣？用过一次的，多少家会再用？
        </p>
        <div className="lz-source-line">
          <a {...extNew(chapterUrl(interview, 2147))}>35:47　面试官的复盘 ↗</a>
          <a {...extNew(chapterUrl(interview, 2597))}>
            43:17　两人为什么听成两道题 ↗
          </a>
        </div>
        <NextTopic id="data-science-interview" />
      </details>
    </>
  );
}

export function GuestFeature({ guest }: { guest: GuestProfile }) {
  if (!features[guest.slug]) return null;
  const notes = interviews[guest.slug];
  if (notes) return <InterviewNotes guest={guest} notes={notes} />;
  const permalink = guest.share_url + "#guest-feature";
  return (
    <section id="guest-feature" className="lz-guest-feature">
      <div className="wrap">
        {guest.slug === "davin-dong" && <Resume permalink={permalink} />}
        {guest.slug === "jinjing-liang" && <Workspaces permalink={permalink} />}
        {guest.slug === "liu-ruoxi" && <Practice permalink={permalink} />}
      </div>
    </section>
  );
}
