import type { GuestProfile } from "@shared/guest-data";
import {
  august,
  december,
  liangNotes,
  liangPath,
  orcaTopic,
  ycProfile,
} from "@shared/orca";
import { chapterUrl } from "@shared/guest-episode-notes";
import type { Lang } from "@/contexts/LanguageContext";
import { extNew } from "@/lib/outbound";
import { CopySource } from "./GuestChapters";

const url = (id: string, at: number) =>
  chapterUrl("https://www.youtube.com/watch?v=" + id, at);
const compare = [
  {
    date: ["8月访谈", "August interview"],
    n: "400+",
    what: ["个工作区", "workspaces"],
    zh: "她在Orca里攒下了400多个Git工作区。200多个已经按固定流程自动运行，剩下的进度各不相同。",
    en: "Liang had accumulated over 400 Git worktrees in Orca. More than 200 followed automated routines. The rest were at different stages.",
    video: august,
    at: 512,
    time: "08:32",
  },
  {
    date: ["9月的做法", "September workflow"],
    n: "400",
    what: ["个AI同时跑", "concurrent agents"],
    zh: "改一个功能要查五个地方，每个地方让三到五个模型独立做一遍。按每个功能用25个AI算，400个AI同时跑，手上其实只有16个功能。",
    en: "One feature could require five checks, each attempted by three to five models. At 25 agents per feature, 400 agents could be working on just 16 features.",
    video: december,
    at: 245,
    time: "04:05",
  },
  {
    date: ["12月现场演示", "December demo"],
    n: "≈100",
    what: ["个AI同时跑", "concurrent agents"],
    zh: "模型进步了，以前要互相评好几轮的活，现在一个模型就能做。遇到难的设计，或代码合并前最后一轮检查，她仍会请多个模型各看一遍。",
    en: "A single newer model could often match several rounds of cross-checks. Liang still asked multiple models to weigh in on difficult designs and review the final code before merging.",
    video: december,
    at: 384,
    time: "06:24",
  },
];

export function OrcaOpening({ lang }: { lang: Lang }) {
  const copy = orcaTopic[lang];
  return (
    <div className="lz-opening-question">
      <small>{copy.label}</small>
      <h2>{copy.title}</h2>
      <p>{copy.intro}</p>
      <a className="lz-read-case" href="#guest-feature">
        {copy.action} ↓
      </a>
      <a {...extNew(url(december, 245))}>
        04:05　{lang === "en" ? "Watch the whiteboard" : "看津晶画白板"} ↗
      </a>
    </div>
  );
}

function clock(time: number) {
  return [Math.floor(time / 3600), Math.floor(time / 60) % 60, time % 60]
    .slice(time >= 3600 ? 0 : 1)
    .map(v => String(v).padStart(2, "0"))
    .join(":");
}

export function OrcaProfile({
  guest,
  lang,
}: {
  guest: GuestProfile;
  lang: Lang;
}) {
  const en = lang === "en";
  const i = en ? 1 : 0;
  const name = en ? "Jinjing Liang × Yuzheng Sun" : "梁津晶与课代表立正";
  const edition = (video: string) =>
    video === august
      ? en
        ? "Aug 19 interview"
        : "8月19日访谈"
      : en
        ? "Dec 18 demo · edited"
        : "12月18日直播精编";
  const heading = en
    ? "What did the two counts of 400 measure?"
    : "两次提到的400，数的到底是什么？";
  return (
    <section className="lz-guest-feature lz-orca" id="guest-feature">
      <div className="wrap">
        <small>{name}　/　2026</small>
        <h2>{heading}</h2>
        <div className="lz-counts">
          {compare.map(row => (
            <article key={row.at}>
              <small>{row.date[i]}</small>
              <h3>
                <strong>{row.n}</strong> {row.what[i]}
              </h3>
              <p>{row[lang]}</p>
              <div>
                <a {...extNew(url(row.video, row.at))}>
                  {row.time}{" "}
                  {row.video === august
                    ? en
                      ? "Worktrees"
                      : "工作区"
                    : en
                      ? "Whiteboard"
                      : "白板"}{" "}
                  ↗
                </a>
                {row.video === august && (
                  <a {...extNew(url(august, 1555))}>
                    25:55 {en ? "Automation" : "自动化"} ↗
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
        <div className="lz-source-line">
          <a {...extNew(url(august, 1277))}>
            21:17　{en ? "August workflow" : "8月的任务管理"} ↗
          </a>
          <a {...extNew("https://www.superlinear.academy/c/recording/orca")}>
            {en ? "August notes (中文)" : "8月文字整理"} ↗
          </a>
          <a
            {...extNew(
              "https://www.superlinear.academy/c/recording/orca-jinjing-live-20261218"
            )}
          >
            {en
              ? "December whiteboard and transcript (中文)"
              : "12月白板、截图和全文"}{" "}
            ↗
          </a>
          <CopySource
            lang={lang}
            text={[
              name + " · 2026",
              heading,
              guest.share_url + "#guest-feature",
              ...compare.map(
                r => edition(r.video) + " " + r.time + " " + url(r.video, r.at)
              ),
            ].join("\n")}
          />
        </div>
        <small>
          {en
            ? "Yuzheng Sun invested in Orca after the August interview."
            : "立正在8月访谈后投资了Orca。"}{" "}
          <a href={en ? "/en/about" : "/about"}>
            {en ? "Disclosure" : "查看投资关系"} →
          </a>
        </small>
        <div className="lz-orca-story">
          <nav aria-label={en ? "Interview sections" : "访谈选读"}>
            <small>{en ? "In the interviews" : "对谈选读"}</small>
            {liangNotes.map((note, index) => (
              <a key={note.id} href={"#note-" + note.id}>
                {
                  (en
                    ? [
                        "Why Orca?",
                        "Team priorities",
                        "Design review",
                        "Testing and judgment",
                      ]
                    : [
                        "从婚礼直播到Orca",
                        "谁排优先级",
                        "一个按钮怎么改",
                        "验收交给谁",
                      ])[index]
                }{" "}
                ↓
              </a>
            ))}
          </nav>
          <div>
            {liangNotes.map(note => {
              const [title, ...text] = note[lang];
              const id = "note-" + note.id;
              return (
                <article id={id} tabIndex={-1} key={id}>
                  <small>{edition(note.video)}</small>
                  <h3>{title}</h3>
                  {text.map(p => (
                    <p key={p}>{p}</p>
                  ))}
                  <blockquote>
                    {en ? `“${note.quote.en}”` : `「${note.quote.zh}」`}
                    <a {...extNew(url(note.video, note.quote.at))}>
                      {clock(note.quote.at)}
                      {en ? " · Translated from Mandarin" : ""} ↗
                    </a>
                  </blockquote>
                  {note.id === "founder" && (
                    <ol className="lz-orca-path" aria-label={en ? "Career path" : "经历"}>
                      {liangPath.map(([when, zh, english]) => (
                        <li key={when}>
                          <b>{when}</b>
                          <span>{en ? english : zh}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                  {note.id === "testing" && !en && (
                    <p>
                      <a href="/guests/marco-casalaina#note-rubric">
                        一张房租表填满了，价格却定错了。微软的Marco
                        Casalaina会怎么验收？ →
                      </a>
                    </p>
                  )}
                  <div className="lz-source-line">
                    <a {...extNew(url(note.video, note.at))}>
                      {clock(note.at)}　{en ? "Play in Mandarin" : "听原声"} ↗
                    </a>
                    {note.id === "founder" && (
                      <a {...extNew(ycProfile)}>
                        {en ? "Y Combinator profile" : "YC创始人资料"} ↗
                      </a>
                    )}
                    {note.id === "triage" && (
                      <a {...extNew(url(august, 1593))}>
                        26:33　{en ? "August release routine" : "8月谈发版"} ↗
                      </a>
                    )}
                    {note.id === "review" && (
                      <a {...extNew(url(december, 689))}>
                        11:29　{en ? "The button" : "现场改按钮"} ↗
                      </a>
                    )}
                    {note.id === "testing" && (
                      <a {...extNew(url(december, 4035))}>
                        1:07:15　{en ? "Sun’s follow-up" : "立正的追问"} ↗
                      </a>
                    )}
                    <CopySource
                      lang={lang}
                      text={[
                        name + " · 2026 · " + edition(note.video),
                        title,
                        guest.share_url + "#" + id,
                        clock(note.at) + " " + url(note.video, note.at),
                      ].join("\n")}
                    />
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
