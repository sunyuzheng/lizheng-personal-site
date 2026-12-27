import { useState } from "react";
import type { GuestProfile } from "@shared/guest-data";
import { chapterUrl } from "@shared/guest-episode-notes";
import { chapterId } from "@shared/guest-chapters";
import { interviews, passageSource } from "@shared/guest-interviews";
import { ext, extNew } from "@/lib/outbound";
import { CopySource } from "./GuestChapters";

type Story = NonNullable<(typeof interviews)[string]>;

function OddSquares() {
  const [side, setSide] = useState(4);
  const previous = side - 1;
  const extra = 2 * side - 1;
  return (
    <figure className="lz-squares lz-exhibit">
      <figcaption>换个画法，下一项还用背吗？</figcaption>
      <div>
        <svg
          viewBox="0 0 160 160"
          role="img"
          aria-label={`给边长为${previous}的正方形补上${extra}格，拼成边长为${side}的正方形`}
        >
          {Array.from({ length: side * side }, (_, i) => {
            const row = Math.floor(i / side),
              col = i % side;
            const width = 160 / side;
            return (
              <rect
                key={i}
                x={col * width + 1}
                y={row * width + 1}
                width={width - 2}
                height={width - 2}
                rx={3}
                fill={
                  row === previous || col === previous ? "#f2b967" : "#9bd5ad"
                }
              />
            );
          })}
        </svg>
        <div>
          <output aria-live="polite">
            <strong>
              {Array.from({ length: side }, (_, i) => 2 * i + 1).join(" + ")} ={" "}
              {side * side}
            </strong>
            <span>
              原来有{previous}×{previous}格。右边添{previous}格，底下添{side}
              格，刚好凑成{side}×{side}。
            </span>
          </output>
          <div className="lz-note-buttons">
            <button
              type="button"
              disabled={side === 2}
              onClick={() => setSide(side - 1)}
            >
              少加一项
            </button>
            <button
              type="button"
              disabled={side === 8}
              onClick={() => setSide(side + 1)}
            >
              再加一项
            </button>
          </div>
        </div>
      </div>
      <p>
        从1开始，每多加一个连续的奇数，就能拼出大一号的正方形。加到第100项，正方形的边长就是100，里面有一万格。
      </p>
      <small>
        页面举例，用来说明表征的变化。论文研究的是神经网络怎样学到特征。
      </small>
    </figure>
  );
}

const roles = [
  [
    "Azure",
    "客户选了Databricks，原来跑在别处的计算任务会搬到Azure上吗？哪些数据也会存过来？",
  ],
  [
    "一线销售",
    "这单做成了，算进我这个季度的销售额吗？和卖自家产品相比，我要多花多少时间？",
  ],
  [
    "客户的安全团队",
    "如果财务部把这张表开放给销售部，我能限制对方看哪几列、事后查清谁读过吗？",
  ],
] as const;
function SalesMeeting() {
  const [role, setRole] = useState(1);
  return (
    <figure className="lz-exhibit">
      <figcaption>下次谈合作，换个座位再想一次</figcaption>
      <small>根据访谈设计的会前练习</small>
      <div className="lz-note-buttons" role="group" aria-label="换一个谈判角色">
        {roles.map(([name], i) => (
          <button
            key={name}
            type="button"
            aria-pressed={role === i}
            onClick={() => setRole(i)}
          >
            {name}
          </button>
        ))}
      </div>
      <p aria-live="polite">{roles[role][1]}</p>
    </figure>
  );
}

function ChangeOfMind() {
  const [reply, setReply] = useState<number>();
  return (
    <figure className="lz-exhibit">
      <figcaption>回到办公室，你先说哪一句？</figcaption>
      <small>模拟情境 · 两个团队在争论要不要重写一个接口</small>
      <div className="lz-answers" role="group" aria-label="选择汇报的开头">
        {[
          "他们的首席工程师不同意重写。我跟他谈了一个小时，还是没谈下来。",
          "我建议先不重写。对方给我看了慢请求的记录，时间都花在等数据库上。",
        ].map((s, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={reply === i}
            onClick={() => setReply(i)}
          >
            <span>{i === 0 ? "A" : "B"}</span>
            {s}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {reply === 0 && (
          <p>
            老板只知道谁不同意，还不知道该不该坚持。去掉对方的头衔和开会时长，剩下什么证据能帮老板做决定？
          </p>
        )}
        {reply === 1 && (
          <p>
            你交代了哪条新证据改变了判断。还可以再往前走一步，先用同一批慢请求试一处数据库改动，约好看什么结果再决定要不要重写。
          </p>
        )}
      </div>
    </figure>
  );
}

const rents = [
  ["一居", 1800, 1810],
  ["两居", 2400, 2390],
  ["三居", 3000, 2100],
] as const;
function ReviewSheet() {
  const [review, setReview] = useState(false);
  return (
    <figure className="lz-exhibit lz-rent">
      <figcaption>一张表，两种验收方法</figcaption>
      <small>演示用虚构月租，单位为美元。假设同类房源已经选好。</small>
      <table>
        <thead>
          <tr>
            <th scope="col">户型</th>
            <th scope="col">Agent报价</th>
            <th scope="col">同类参考价</th>
            <th scope="col">{review ? "偏差" : "有报价"}</th>
          </tr>
        </thead>
        <tbody>
          {rents.map(([name, price, bid]) => {
            const error = (bid - price) / price;
            return (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td>{bid}</td>
                <td>{review ? price : "—"}</td>
                <td
                  className={
                    review && Math.abs(error) > 0.1 ? "lz-mismatch" : ""
                  }
                >
                  {review
                    ? (error > 0 ? "+" : "") + (100 * error).toFixed(1) + "%"
                    : "有"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="lz-note-buttons">
        <button
          type="button"
          aria-pressed={review}
          onClick={() => setReview(!review)}
        >
          {review ? "只看有没有填完" : "拿同类房源比一比"}
        </button>
      </div>
      <p aria-live="polite">
        {review
          ? "三居室低了30%。如果事先约好偏差超过10%就请经理复核，这一行会被挑出来。10%是这道练习设的门槛。"
          : "三套房，三个报价。按有没有填完来验收，三行全过。"}
      </p>
    </figure>
  );
}

function Illustration({ id }: { id: string }) {
  switch (id) {
    case "representation":
      return <OddSquares />;
    case "pricing":
      return <ReviewSheet />;
    case "azure":
      return <SalesMeeting />;
    case "ambassador":
      return <ChangeOfMind />;
    case "grokking":
      return (
        <div className="lz-note-reference">
          <p>
            想核对这个解释能用到哪里，可以从论文里的群运算任务读起。田渊栋在这个限定条件下研究样本量怎样影响记忆和泛化。
          </p>
          <a {...extNew("https://arxiv.org/abs/2509.21519")}>
            读田渊栋的Grokking论文（英文） ↗
          </a>
          <a
            {...ext(
              "https://www.superlinear.academy/c/recording/2025-10-24-ai"
            )}
          >
            读超线性学院的访谈总结 ↗
          </a>
        </div>
      );
    default:
      return null;
  }
}

function FurtherReading({ slug }: { slug: string }) {
  switch (slug) {
    case "tian-yuandong":
      return (
        <a href="/guests/marco-casalaina#note-pricing">
          评分过关，事情却做错了？看Marco的公寓定价案例 →
        </a>
      );
    case "marco-casalaina":
      return (
        <a href="/guests/reynold-xin#note-governance">
          团队能用，为什么全公司还用不了？听辛湜谈数据治理 →
        </a>
      );
    case "reynold-xin":
      return (
        <a href="/guests/ethan-evans#note-ambassador">
          对方说要问问工程师，接下来谁去谈？听Ethan的回答 →
        </a>
      );
    case "ethan-evans":
      return (
        <a href="/guests/liu-ruoxi#guest-feature">
          再试一道真题，面试官和刘若曦在哪儿听岔了？ →
        </a>
      );
    default:
      return null;
  }
}

export function InterviewNotes({
  guest,
  notes,
}: {
  guest: GuestProfile;
  notes: Story;
}) {
  return (
    <section
      id="guest-feature"
      className="lz-guest-feature lz-interview"
      aria-label="访谈伴读"
    >
      <div className="wrap">
        <aside>
          <h2>对谈里的追问</h2>
          <nav aria-label="跳到一段对谈">
            {notes.passages.map((p, i) => (
              <a key={p.id} href={"#note-" + p.id}>
                <span>0{i + 1}</span>
                {p.title}
              </a>
            ))}
          </nav>
          <div id="guest-profile" className="lz-note-profile" tabIndex={-1}>
            <p>{notes.note}</p>
            <a {...ext(notes.profile[1])}>{notes.profile[0]} ↗</a>
            {guest.slug === "reynold-xin" && (
              <a
                {...ext(
                  "https://azure.microsoft.com/en-us/blog/a-technical-overview-of-azure-databricks/"
                )}
              >
                2017年微软的发布文章 ↗
              </a>
            )}
          </div>
        </aside>
        <div className="lz-note-body">
          <div className="lz-note-mobile">
            <a href="#guest-profile">人物经历 ↓</a>
            <a href={"#video-" + guest.primary_episode.videoId}>看精选节目 ↓</a>
          </div>
          {notes.passages.map((p, i) => {
            const source = passageSource(guest, p);
            if (!source) return null;
            const { chapter, episode } = source;
            const href = chapterUrl(episode.url, chapter.seconds);
            const id = "note-" + p.id;
            const copied = [
              guest.guest_name +
                "与课代表立正 · " +
                episode.publishedAt?.slice(0, 10),
              "《" + episode.title + "》",
              chapter.time + "　" + chapter.title,
              guest.share_url + "#" + id,
              href,
            ].join("\n");
            return (
              <article key={id} id={id} className="lz-note-part" tabIndex={-1}>
                <small>
                  <span>0{i + 1}</span>
                  <span>
                    {episode.publishedAt?.slice(0, 10).replaceAll("-", ".")}发布
                  </span>
                  <span>
                    {guest.slug === "marco-casalaina" ||
                    guest.slug === "ethan-evans"
                      ? "英文访谈整理"
                      : "访谈整理"}
                  </span>
                </small>
                <h3>{p.title}</h3>
                {p.paragraphs.map((text, k) => (
                  <p key={k}>{text}</p>
                ))}
                {p.quote && <blockquote lang="en">“{p.quote}”</blockquote>}
                <div className="lz-source-line">
                  <a {...ext(href)}>
                    {chapter.time}　{p.listen} ↗
                  </a>
                  <a href={"#" + chapterId(episode, chapter)}>本期章节 ↓</a>
                  <CopySource lang="zh" text={copied} />
                </div>
                <Illustration id={p.id} />
              </article>
            );
          })}
          <footer data-evidence="parallel">
            <FurtherReading slug={guest.slug} />
          </footer>
        </div>
      </div>
    </section>
  );
}
