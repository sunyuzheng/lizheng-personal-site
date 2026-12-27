import { features, highlights } from "@shared/guest-discovery";
import { relatedTopics } from "@shared/reading";
import { extNew } from "@/lib/outbound";
import { context, readings } from "@shared/guest-reading";
import { guestNames } from "@shared/library/names.generated";
import { guestIndex } from "@shared/library/guests.generated";
import { questionLabel } from "@shared/library/reading";
import { chapterUrl } from "@shared/guest-episode-notes";
import { listen, listenAt, caseStudy, nextTalk } from "@shared/library/listen";
import type { GuestProfile } from "@shared/guest-data";

function Excerpt({
  passage: p,
}: {
  passage: (typeof readings)[string][number];
}) {
  const date = p.file.slice(0, 8).replace(/^(\d{4})(\d\d)(\d\d)$/, "$1.$2.$3");
  const seconds = p.when.split(":").reduce((v, n) => v * 60 + Number(n), 0);
  return (
    <div className="lz-passage" data-evidence="speaker">
      <small>
        {date}　{p.when}
        {p.member ? "　原视频需会员" : ""}
      </small>
      <p>{p.text}</p>
      <a
        {...extNew(
          context + "corpus/conversation-excerpts/" + p.file + "-yuzheng.md"
        )}
      >
        读这场对谈里立正的{p.count}段发言 ↗
      </a>
      {!p.member && (
        <a
          {...extNew(
            "https://www.youtube.com/watch?v=" +
              p.file.slice(9) +
              "&t=" +
              seconds +
              "s"
          )}
        >
          从{p.when}听 ↗
        </a>
      )}
    </div>
  );
}

export function GuestGuide({ guest }: { guest: GuestProfile }) {
  const { slug } = guest;
  const guide = listen[slug];
  if (!guide) return null;
  const times = listenAt[slug];
  const recorded =
    times &&
    guest.episodes.find(e => e.videoId === times[0] || e.url === times[0]);
  const start = recorded?.notes?.chapters.filter(c =>
    times[1].includes(c.seconds)
  );
  return (
    <div id="guest-guide" data-evidence="guide">
      <h2>可以从这里听起</h2>
      <p>{guide}</p>
      {recorded && start?.length === 2 && (
        <div data-evidence="passages">
          {start.map(c => (
            <a
              key={c.seconds}
              {...extNew(chapterUrl(recorded.url, c.seconds))}
            >
              {c.time}　{c.title} ↗
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

export function GuestReading({ guest }: { guest: GuestProfile }) {
  const { slug } = guest;
  const links = relatedTopics("/guests/" + slug);
  const passages = readings[slug];
  const entry = guestIndex[slug];
  const keepGuide = features[slug] || highlights[slug];
  const episode = (key: string) =>
    guest.episodes.find(e =>
      e.videoId ? "yt:" + e.videoId === key : e.url === "https://" + key
    );
  const peer = nextTalk[slug];
  const project = caseStudy[slug];
  const questions = (entry?.refs ?? []).flatMap(ref => {
    const e = episode(ref.key);
    if (!e) return [];
    const chapter = e.notes?.chapters.find(c => c.seconds === ref.at);
    return [{ ref, e, chapter }];
  });
  if (!keepGuide && !passages && !questions.length && !peer && !project && !links.length) return null;
  return (
    <section className="lz-guest-section guest-reading" aria-label="对谈导读">
      {keepGuide && <GuestGuide guest={guest} />}
      {passages && (
        <div>
          <h2>立正在对谈中说过什么</h2>
          {passages.slice(0, 2).map(p => (
            <Excerpt key={p.file} passage={p} />
          ))}
          {passages.length > 2 && (
            <details>
              <summary>继续读另外{passages.length - 2}场对谈</summary>
              {passages.slice(2).map(p => (
                <Excerpt key={p.file} passage={p} />
              ))}
            </details>
          )}
          <a {...extNew(context + "index/values-conversations.md")}>
            看影响立正价值观的12场对谈 ↗
          </a>
        </div>
      )}
      {questions.length > 0 && (
        <div data-evidence="questions">
          <h2>读者问了什么？</h2>
          <small>下面是题意摘要。AI 回答引用了本页节目，发言请核对原文。</small>
          {questions.map(({ ref, e, chapter }) => (
            <div className="lz-question" key={ref.q}>
              <a href={ref.q}>{questionLabel(ref.q, ref.tag)} →</a>
              <small>
                {ref.edition
                  ? "引用了同场对谈的另一版本"
                  : chapter
                    ? chapter.time + "　" + chapter.title
                    : e.title}
              </small>
            </div>
          ))}
        </div>
      )}
      {(peer || project || links.length > 0) && (
        <div>
          <h2>接着读</h2>
          {peer && (
            <div data-evidence="parallel">
              <small>另一场对谈 · {peer[0]}</small>
              <a href={"/guests/" + peer[1]}>
                {guestNames[peer[1]]} · {listen[peer[1]]} →
              </a>
            </div>
          )}
          {project && (
            <div className="lz-question" data-evidence="case">
              <small>社区作者的项目记录</small>
              <a href={"/wall/p/" + project[0]}>{project[1]} →</a>
              {project[0] === "matt-pocock-skill-orca" && (
                <p>
                  立正是Orca的投资人。<a href="/about">查看投资关系 →</a>
                </p>
              )}
            </div>
          )}
          {links.map(link => (
            <div key={link.href}>
              <a href={link.href}>{link.title} →</a>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
