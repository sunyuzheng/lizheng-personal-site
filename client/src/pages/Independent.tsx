import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  Heart,
  MessageCircle,
} from "lucide-react";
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
            开始之前可以先想一件事：你的第一条视频，给谁看，想让他看完做什么？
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

// The same skill at work and online. Illustrative: no real person's badge or post.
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
      <div className="id-post">
        <div className="id-frame">
          <svg viewBox="0 0 160 90" fill="none">
            <circle cx="80" cy="34" r="13" fill="currentColor" />
            <path d="M52 90c0-23 11-36 28-36s28 13 28 36Z" fill="currentColor" />
          </svg>
          <i />
          <span>08:26</span>
        </div>
        <b>做了十年系统设计，我把最有用的经验都讲出来了</b>
        <div className="id-counts">
          <span>
            <Heart size="1em" />3
          </span>
          <span>
            <MessageCircle size="1em" />0
          </span>
        </div>
      </div>
    </div>
  );
}

// Both figures are from the public deck /decks/zimeiti (YouTube Studio, 2026-11-22).
const takes = [
  {
    when: "2025年7月",
    href: "https://www.youtube.com/watch?v=IqDxN0irfIk",
    first: "Hey Hello，你现在在TikTok是吗",
    stats: [
      ["点击率", "3.2%"],
      ["平均看了", "25%"],
      ["播放", "4,200"],
    ],
  },
  {
    when: "2026年9月",
    href: "https://www.youtube.com/watch?v=_h0ZHgeujpM",
    first: "选址这件事，决定了你成败的80%",
    stats: [
      ["点击率", "5.4%"],
      ["平均看了", "34%"],
      ["播放", "52,100"],
    ],
  },
];

function Difference() {
  return (
    <section className="id-difference id-section" id="difference">
      <div className="id-wrap">
        <div className="id-kicker">差的是怎么卖</div>
        <h2>
          <span>同一个人讲同一件事，</span>
          <span>播放差了12倍。</span>
        </h2>
        <p className="id-lead">
          打工人该不该做自媒体，这件事我在YouTube上讲过两次。
        </p>
        <div className="id-takes">
          {takes.map(take => (
            <article key={take.when} className="id-take">
              <a {...ext(take.href)}>
                {take.when}那期
                <ArrowUpRight size={15} />
              </a>
              <p>
                <small>第一句话</small>“{take.first}”
              </p>
              <dl>
                {take.stats.map(([name, value]) => (
                  <div key={name}>
                    <dt>{name}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}
        </div>
        <p className="id-lead">
          开餐馆，地段好，店破一点也有人进。网上没有地段，别人停不停下来，全看你这一条有多吸引人。
        </p>
        <p className="id-lead">
          两期隔了一年多，变的东西不止一样，我不说是哪一条造成的。但是标题和封面决定别人点不点，前三秒决定划不划走，后面的展开决定看不看完，每一处后台都有一个数。看得见哪里低，就能一条一条练。
        </p>
        <p className="id-source">
          数据来自我的YouTube后台，截至2026年11月22日。更多在讲义
          <a href="/decks/zimeiti">《自媒体不是玄学，是手艺》</a>。
        </p>
      </div>
    </section>
  );
}

function Plan() {
  return (
    <section className="id-story id-section" id="plan">
      <div className="id-wrap">
        <div className="id-kicker">一起做什么</div>
        <h2>四周，露脸发20条。</h2>
        <p className="id-lead">
          我见到的做不起来的人，都是发了二十条以内就不做了。一个人做，今天不想发，就明天再说。这次大家一起开始，先把这20条发完。
        </p>
        <dl>
          <div>
            <dt>
              <small>01</small>发之前
            </dt>
            <dd>
              <b>说清楚给谁看，想让他做什么。</b>
              <p>
                上学有人出题，上班有人派活。做自媒体，讲什么、讲给谁，得自己定。每条只要一两分钟，但是动手拍之前，这两个问题要有答案。
              </p>
            </dd>
          </div>
          <div>
            <dt>
              <small>02</small>发之后
            </dt>
            <dd>
              <b>哪里低，下一条就改哪里。</b>
              <p>
                没人点，改标题和封面。三秒就划走，改第一句话。看到一半走了，改后面的展开。一次只改一处，发下一条之前，你得说得出它比上一条好在哪。
              </p>
            </dd>
          </div>
          <div>
            <dt>
              <small>03</small>同时
            </dt>
            <dd>
              <b>摆出一个明码标价的东西。</b>
              <p>
                有人看完想找你买，他得知道你卖什么、多少钱、怎么付。主页写清楚你帮谁解决什么，留一个能找到你的联系方式，再放上一个标了价的东西，小一点没关系。
              </p>
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

const results = [
  {
    title: "20条自己的作品",
    text: "还有看懂后台的能力。一条视频没人看，你知道是卡在封面、第一句话，还是后面的展开。",
  },
  {
    title: "一条能收钱的路",
    text: "陌生人刷到你，知道你是谁，联系得上你，想买的能付钱。",
  },
  {
    title: "一种能接着做的方式",
    text: "拍什么、怎么拍、一条花多久，你试过20遍了，知道哪一种自己愿意一直做下去。",
  },
];

function Results() {
  return (
    <section className="id-section" id="results">
      <div className="id-wrap">
        <div className="id-kicker">得到什么</div>
        <h2>
          <span>四周以后，</span>
          <span>你手里有这三样。</span>
        </h2>
        <ol className="id-results">
          {results.map(item => (
            <li key={item.title}>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

// One square per video in the order published: 20, then up to the 73rd, the first to bring 1,000 subscribers.
function FirstVideos() {
  return (
    <figure className="id-videos">
      <div aria-hidden="true">
        {Array.from({ length: 73 }, (_, i) => (
          <i key={i} className={i === 72 ? "hit" : i < 20 ? "early" : ""} />
        ))}
      </div>
      <figcaption>
        <span className="early">发到第20个，订阅还不到1,000</span>
        <span className="hit">第73个，一条带来2,327个订阅</span>
        <small>只算3分钟以上的公开视频，数据截至2026年11月22日。</small>
      </figcaption>
    </figure>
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
        <a className="plain" href="#plan">
          做什么
        </a>
        <a className="plain" href="#results">
          得到什么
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
                <span>年薪几十万的本事，</span>
                <em>发到网上只有三个赞。</em>
              </h1>
              <p>
                差的不是专业能力，是怎么卖。怎么让不认识你的人一眼就被你吸引，一了解就想跟你买，这个能力可以练。
              </p>
              <p>四周，露脸发20条视频。大家一起开始，一起从头做到尾。</p>
              <div className="id-date">超过100个人登记，我就把它做出来。</div>
              <Register list={list} id="register" />
            </div>
            <StillLife />
          </div>
        </section>
        <Difference />
        <Plan />
        <Results />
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
              <h2>
                <span>我发到第73个视频，</span>
                <span>才有一条涨粉过千。</span>
              </h2>
              <p>
                我的YouTube现在有12万订阅。下面是我最早发的73个视频，一个小方块是一个，按发布的先后排。
              </p>
              <FirstVideos />
              <p>
                所以四周只是开头。我不保证你涨粉，也不保证有人下单。20条发完，多半还看不到什么结果，但是第21条该改哪里，你心里有数。
              </p>
            </div>
          </div>
        </section>
        <section className="id-end id-section" id="join">
          <div className="id-wrap">
            <div className="id-kicker">立正的自媒体挑战</div>
            <h2>
              <span>超过100个人登记，</span>
              <span>我就把它做出来。</span>
            </h2>
            <p>你愿意露脸，愿意把20条发完，就可以来。</p>
            <p>
              预计2027年2月或3月开始。日期、平台、费用和名额定下来，我发邮件给你，到时再决定参不参加。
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
