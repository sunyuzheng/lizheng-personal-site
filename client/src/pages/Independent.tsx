import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { SoloFooter, SoloHeader } from "@/components/site/SoloShell";
import { CONTACT_EMAIL } from "@/components/site/site-content";
import { ext } from "@/lib/outbound";
import { applyPageSeo } from "@/lib/seo";
import { INDEPENDENT_PAGE_META as meta } from "@shared/page-meta";
import { buildPersonWebPageStructuredData } from "@shared/structured-data";
import { track } from "@vercel/analytics";

const exitHref =
  "mailto:" +
  CONTACT_EMAIL +
  "?subject=" +
  encodeURIComponent("取消自媒体挑战报名通知");
const fromPage = () => {
  const source = new URLSearchParams(location.search).get("from");
  return source === "video" || source === "home" || source === "deck"
    ? source
    : "direct";
};

function useWaitlist() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [state, setState] = useState<"ready" | "saving" | "saved">("ready");
  const locked = useRef(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked.current) return;
    const form = event.currentTarget;
    const address = email.trim();
    const website = new FormData(form).get("website");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) || !form.checkValidity()) {
      setError("请检查邮箱地址，再试一次。");
      form.querySelector("input")?.focus();
      return;
    }
    locked.current = true;
    setState("saving");
    setError("");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const source = fromPage();
    try {
      const response = await fetch("/api/independent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: address, source, website }),
        signal: controller.signal,
      });
      if (response.ok && (await response.json()).ok === true) {
        setState("saved");
        setEmail("");
        // A blocked analytics script must not turn a recorded signup into a failed one.
        try {
          track("Independent signup", { source });
        } catch {
          /* optional */
        }
        return;
      }
      setError(
        response.status === 400
          ? "请检查邮箱地址，再试一次。"
          : response.status === 429
            ? "提交次数较多，请稍后再试。"
            : "登记暂时不可用，请稍后重试。"
      );
    } catch {
      setError("还没确认登记成功，请检查网络后重试。重复提交只登记一次。");
    } finally {
      clearTimeout(timer);
      locked.current = false;
      setState(current => (current === "saving" ? "ready" : current));
    }
  }
  return { email, setEmail, error, setError, state, submit };
}

function Register({
  list,
  id,
}: {
  list: ReturnType<typeof useWaitlist>;
  id: string;
}) {
  const { email, setEmail, error, setError, state, submit } = list;
  return (
    <div className="id-register" id={id}>
      {state === "saved" ? (
        <div className="id-success" role="status">
          <strong>
            <Check size={22} /> 已登记，开放报名时会发邮件给你。
          </strong>
          <p>
            今晚如果发一条视频，明早你最希望谁来问你一句什么话？先把那句话写下来，再决定拍什么。
          </p>
        </div>
      ) : (
        <form
          onSubmit={submit}
          noValidate
          method="post"
          action="/api/independent"
        >
          <input
            aria-label="邮箱地址"
            required
            type="email"
            name="email"
            autoComplete="email"
            placeholder="你的邮箱地址"
            inputMode="email"
            maxLength={254}
            value={email}
            readOnly={state === "saving"}
            aria-invalid={!!error}
            aria-describedby={id + "-message"}
            onChange={e => {
              setEmail(e.target.value);
              setError("");
            }}
          />
          <input
            type="text"
            className="id-honey"
            tabIndex={-1}
            aria-hidden="true"
            name="website"
            autoComplete="off"
          />
          <button type="submit" disabled={state === "saving"}>
            {state === "saving" ? "正在登记…" : "开放报名时通知我"}{" "}
            <ArrowRight size={18} />
          </button>
        </form>
      )}
      <div id={id + "-message"} className="id-msg" role="status">
        {error}
      </div>
      <p className="id-fine">
        仅接收本次挑战的报名通知，可随时<a href={exitHref}>联系取消</a>。
      </p>
    </div>
  );
}

// An employee badge and the first quote. These are illustrative, never an actual client's order.
function StillLife() {
  return (
    <div className="id-art" aria-hidden="true">
      <div className="id-badge">
        <div className="id-strap" />
        <div className="id-clasp" />
        <div className="id-idcard">
          <div className="id-slot" />
          <span>员工证</span>
          <b>软件工程师</b>
          <small>ENGINEERING</small>
          <svg className="id-buildings" viewBox="0 0 240 145" fill="none">
            <defs>
              <pattern
                id="id-windows"
                width="11"
                height="9"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M1 0v9m2-9v9M0 8h11"
                  stroke="currentColor"
                  strokeWidth=".75"
                />
              </pattern>
            </defs>
            {[
              [0, 80, 47],
              [47, 38, 47],
              [94, 61, 35],
              [129, 12, 64],
              [193, 51, 47],
            ].map(([x, y, w]) => (
              <g key={x} stroke="currentColor" strokeWidth="1">
                <path
                  d={`M${x} 145V${y}l${w * 0.7} -12 ${w * 0.3} 8V145Z`}
                  fill="url(#id-windows)"
                />
                <path
                  d={`M${x + w * 0.7} 145V${y - 12}l${w * 0.3} 8V145Z`}
                  fill="currentColor"
                  opacity=".42"
                />
              </g>
            ))}
          </svg>
          <div className="id-code">
            <i />
            NO. 002718
          </div>
        </div>
      </div>
      <div className="id-quote">
        <div className="id-quotehead">
          <b>报价单</b>
          <span>№ 001</span>
        </div>
        <div className="id-quoteitem">
          <small>客户</small>社区餐馆
        </div>
        <div className="id-quoteitem">
          <small>项目</small>团餐订餐系统
        </div>
        <div className="id-quoteitem">
          <small>交付</small>自动分单、退菜同步
        </div>
        <div className="id-price">
          报价 <i>¥</i>
          <span />
        </div>
        <div className="id-stamp">待报价</div>
      </div>
    </div>
  );
}

const replies = [
  {
    who: "做网站的人",
    message: "我也在给餐馆做网站。你能教教我，这三张单子是怎么生成的吗？",
    title: "他想学，你可以教。",
    answer:
      "下一条视频就录屏，演示怎么把一张订单表拆成三张。把它发到做网站的人常去的地方。如果好几个人都想按各家餐馆的规矩改一遍，你可以试着开一堂收费的实操课。",
  },
  {
    who: "开餐馆的人",
    message:
      "我们店最怕客人临时退菜。退一份红烧肉，三个地方都得改。你能帮我们解决吗？",
    title: "他想省事，你可以替他做。",
    answer:
      "下一条视频就当着他的面退一份红烧肉，给他看三张单子怎么一起变。他真有需要，你们就可以谈，周五之前装好系统，带前台跑一遍，收多少钱？",
  },
];

function Exercise() {
  const [selected, choose] = useState<number | null>(null);
  return (
    <section className="id-exercise id-section" id="example">
      <div className="id-wrap">
        <div className="id-kicker">拿我的一条老视频试试看</div>
        <h2>
          工具都免费了，
          <wbr />
          还有什么能卖？
        </h2>
        <p className="id-lead">
          2020年，我帮西雅图的一家餐馆做了个订餐网站。早上九点半一截单，同一批订单，三拨人要看三张不同的单子。
        </p>
        <div className="id-slips">
          {["后厨", "前台", "司机"].map((name, i) => (
            <div key={name} className="id-slip">
              <div>
                <small>0{i + 1}</small>
                <strong>{name}</strong>
              </div>
              <p>
                {
                  [
                    "红烧肉一共做几份？",
                    "哪几盒装进同一个袋子？",
                    "先送哪一家？",
                  ][i]
                }
              </p>
            </div>
          ))}
        </div>
        <p className="id-lead">
          我们做了几个小工具，自动把单子分好。我还在
          <a {...ext("https://www.youtube.com/watch?v=8JZMd8KOhaw&t=148s")}>
            当年的视频
          </a>
          里说，会把工具免费放到网上。
        </p>
        <h3>换你来拍，第二天早上，你更想收到谁的消息？</h3>
        <div className="id-replies">
          {replies.map((reply, index) => (
            <button
              key={reply.who}
              type="button"
              aria-pressed={selected === index}
              aria-controls="id-outcome"
              onClick={() => {
                choose(index);
                track("Independent exercise", {
                  buyer: index === 0 ? "peer" : "owner",
                });
              }}
            >
              <b>
                <span className="id-radio" />
                {reply.who}
              </b>
              <span>“{reply.message}”</span>
            </button>
          ))}
        </div>
        <div className="id-answer" id="id-outcome" aria-live="polite">
          {selected === null ? (
            <span>选一条假设的回复，看看下一条视频会怎么拍。</span>
          ) : (
            <>
              <strong>{replies[selected].title}</strong>{" "}
              {replies[selected].answer}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function Story() {
  return (
    <section className="id-story id-section" id="practice">
      <div className="id-wrap">
        <div className="id-kicker">这次一起练什么</div>
        <h2>
          公司替你做的三件事，
          <wbr />
          自己试一遍。
        </h2>
        <p className="id-lead">
          <a
            {...ext(
              "https://www.superlinear.academy/c/recording/hanhan-lizheng-work-to-business"
            )}
          >
            我跟涵涵聊过
          </a>
          ，赚钱要出题、做题、分发、变现。很多人上班时练得最多的是做题。不用等到辞职，也不用先攒够粉丝。我们从一条视频开始，把另外三件事也练起来。
        </p>
        <dl>
          <div>
            <dt>
              <small>01</small>出题
            </dt>
            <dd>
              <b>先弄清楚，谁在为什么事发愁。</b>
              <p>
                现在有了AI，你花一个周末就能搭出个订餐网站。到了周一，你准备发给谁？如果周五就把三张单子拍给餐馆老板看，他跟你说起退菜的事，周末你做的东西可能就变了。
              </p>
            </dd>
          </div>
          <div>
            <dt>
              <small>02</small>分发
            </dt>
            <dd>
              <b>让下一个需要你的人，找得到你。</b>
              <p>
                今天这家店用不着换系统。两个月以后，他朋友开第二家店，来问他怎么管两家店的订单。如果他能想起你，把视频转过去，你跟第二位老板还没见过面，他就已经看过你怎么干活了。
              </p>
            </dd>
          </div>
          <div>
            <dt>
              <small>03</small>变现
            </dt>
            <dd>
              <b>给你愿意做的事报个价。</b>
              <p>
                假设这单收3000元，工具花了300元，沟通、安装和售后一共9个小时。每小时还剩300元。把拍视频、找客户的6个小时也算进去呢？就剩180元了。下一单，你还愿意接吗？
              </p>
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

export default function Independent() {
  const list = useWaitlist();
  useEffect(
    () =>
      applyPageSeo({
        ...meta,
        locale: "zh_CN",
        imageAlt: meta.title,
        jsonLd: buildPersonWebPageStructuredData({
          ...meta,
          name: meta.title,
          lang: "zh",
        }),
      }),
    []
  );
  return (
    <div className="independent" lang="zh-CN">
      <SoloHeader brandHref="/" brandLabel="课代表立正首页" small="孙煜征">
        <a className="plain" href="#example">
          试一道题
        </a>
        <a className="plain" href="#practice">
          怎么练
        </a>
        <a className="id-nav" href="#join">
          登记意向
          <ArrowDown size={14} />
        </a>
      </SoloHeader>
      <main>
        <section className="id-hero">
          <div className="id-wrap">
            <div className="id-intro">
              <div className="id-kicker">立正的自媒体挑战</div>
              <h1>
                从会工作，
                <br />
                <em>到能独立赚钱。</em>
              </h1>
              <p>
                同事常找你帮忙的那件事，
                <span className="id-phrase">出了公司，谁愿意付钱？</span>
              </p>
              <p>
                我们一起拍几条视频，把你的办法讲给有同样麻烦的人听，试着谈一笔自己的生意。
              </p>
              <div className="id-date">预计2027年2月或3月开始</div>
              <Register list={list} id="register" />
            </div>
            <StillLife />
          </div>
        </section>
        <Exercise />
        <Story />
        <section className="id-author id-section">
          <div className="id-wrap">
            <div className="id-portrait">
              <img
                src="/home/portrait-thinking.webp"
                loading="lazy"
                width="1254"
                height="1254"
                alt="课代表立正，孙煜征"
              />
              <a href="/about">
                课代表立正
                <ArrowUpRight size={16} />
              </a>
            </div>
            <div>
              <h2>我自己也得练。</h2>
              <p>
                <a
                  {...ext("https://www.youtube.com/watch?v=FvzScxx2baE&t=89s")}
                >
                  2024年我算过一笔账
                </a>
                。做自媒体，收入的大头来自课程，还有很重要的一块来自会员。商单是零。
              </p>
              <p>那我应该很会介绍自己的课吧？</p>
              <p>
                <a
                  {...ext(
                    "https://www.superlinear.academy/c/recording/daniel-priestley-kpi"
                  )}
                >
                  有一次蔡蔡让我现场试了一遍
                </a>
                。我讲自己带过什么团队，哪些公司的学员给了好评。讲着讲着，我自己先出汗了。
              </p>
              <p>
                第二遍才讲到，
                <strong>人在正常工作中，很难系统地学好AI。</strong>{" "}
                同事坐在一起，讨论的是手头的活怎么干完。外面的做法变了，你可能连自己不知道什么都不知道。
              </p>
              <p>
                你也带一件做过的事来。我们一起找找，你讲到哪一句，听的人开始想起自己的麻烦。
              </p>
            </div>
          </div>
        </section>
        <section className="id-end id-section" id="join">
          <div className="id-wrap">
            <div className="id-kicker">立正的自媒体挑战</div>
            <h2>
              上次同事找你，
              <wbr />
              想请你帮什么忙？
            </h2>
            <p>
              把你当时怎么帮他的，讲给下一个有同样麻烦的人听。你愿意公开发视频，愿意去找潜在客户聊，就可以来。
            </p>
            <p>
              预计2027年2月或3月开始。日期、费用和具体安排确定后，我会发邮件给你。到时再决定参不参加。
            </p>
            <Register list={list} id="register-end" />
          </div>
        </section>
      </main>
      <SoloFooter name="课代表立正" label="相关链接">
        <li>
          <a href="/">回到首页</a>
        </li>
        <li>
          <a href="/decks/zimeiti">自媒体讲义</a>
        </li>
        <li>
          <a href={"mailto:" + CONTACT_EMAIL}>联系立正</a>
        </li>
      </SoloFooter>
    </div>
  );
}
