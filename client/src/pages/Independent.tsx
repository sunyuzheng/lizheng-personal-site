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
            <Check size={22} /> 已登记，开放报名时发邮件给你，价格按$499。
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

// Each week's principle is his own line: the deck (weeks 1, 2), the video of 2026-12-18 (3), and youtu.be/yOX8R6YJ7qs (4).
const weeks = [
  {
    videos: "第1到5条",
    title: "稿子我给，你来讲。",
    text: "你把自己的事填进去，对着镜头讲。这一周不用想讲什么，先把开口这一关过了。",
    why: "一个logo要看一百次才记得住，一张人脸看一次就记住了。",
  },
  {
    videos: "第6到10条",
    title: "题目我给，稿子自己写。",
    text: "重点练第一句话。陌生人停不停下来，就看它。",
    why: "同一句话，换个语气，三秒留存就不一样。",
  },
  {
    videos: "第11到15条",
    title: "题目也自己定。",
    text: "前两周哪条有人看、有人问，就接着往下讲。后台哪个数低，下一条就改哪里。",
    why: "一个90分的内容，影响力比80分的大一千倍。",
  },
  {
    videos: "第16到20条",
    title: "讲你标了价的那件事。",
    text: "主页写清楚你帮谁解决什么，把价格放上去，想找你买的人才买得到。第20条，用你自己的话，把第1条那件事再讲一遍。",
    why: "要敢take risk。成了能收获很多，败了没什么可赔的，这种事值得试。",
  },
];

function Plan() {
  return (
    <section className="id-story id-section" id="plan">
      <div className="id-wrap">
        <div className="id-kicker">一起做什么</div>
        <h2>四周，露脸发20条。</h2>
        <p className="id-lead">
          我见到的做不起来的人，都是发了二十条以内就不做了。一个人做，今天不想发，就明天再说。这次大家一起开始，工作日一天一条，先把这20条发完。
        </p>
        <p className="id-lead">
          一上来就对着镜头讲，难度一周加一级。每周还会讲一个道理，听完当天就用在你那条视频里，知行合一。
        </p>
        <dl>
          {weeks.map((week, i) => (
            <div key={week.title}>
              <dt>
                第{"一二三四"[i]}周<small>{week.videos}</small>
              </dt>
              <dd>
                <b>{week.title}</b>
                <p>{week.text}</p>
                <p className="id-why">
                  <small>这周的道理</small>
                  {week.why}
                </p>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

// Sample fills for the first script. The jobs and the colleague are made up, and the page says so.
const scripts = [
  {
    who: "做数据的",
    fill: [
      "老板说数据掉了",
      "写分析",
      "拉了三天的数，越看越乱",
      "统计口径改没改",
      "数字掉了，可能是生意变差了，也可能只是算的方法换了",
      "对一遍口径",
      "往下查",
    ],
  },
  {
    who: "做设计的",
    fill: [
      "客户说页面不够高级",
      "换配色",
      "改了五版，客户还是不满意",
      "一屏里有几样东西在抢眼睛",
      "东西一多，配什么颜色都显得乱",
      "数一数有几样",
      "重画",
    ],
  },
  {
    who: "带团队的",
    fill: [
      "项目又延期了",
      "催进度",
      "每天开两次会，还是没赶上",
      "有几件事在等同一个人点头",
      "大家都在等他，开再多会也快不了",
      "把那个人找出来",
      "加班",
    ],
  },
];

function FirstScript() {
  const [chosen, choose] = useState(0);
  const f = scripts[chosen].fill;
  return (
    <section className="id-script id-section" id="first">
      <div className="id-wrap">
        <div className="id-kicker">第1条长这样</div>
        <h2>第一周，稿子我给你。</h2>
        <p className="id-lead">
          画线的地方，换成你自己的事，对着镜头讲，半分钟就够。下面是假设的例子，挑一个跟你近的看看。
        </p>
        <div className="id-sheet">
          <div>
            <div className="id-jobs" role="group" aria-label="换一个例子">
              {scripts.map((script, i) => (
                <button
                  key={script.who}
                  type="button"
                  aria-pressed={chosen === i}
                  onClick={() => choose(i)}
                >
                  {script.who}
                </button>
              ))}
            </div>
            <div className="id-lines" aria-live="polite">
              <p>
                <u>{f[0]}</u>，先别急着<u>{f[1]}</u>。
              </p>
              <p>
                上个月同事来问我，他已经<u>{f[2]}</u>。
              </p>
              <p>
                我让他先看一个地方，<u>{f[3]}</u>。
              </p>
              <p>
                因为<u>{f[4]}</u>。
              </p>
              <p>
                下次你碰到，先<u>{f[5]}</u>，再决定要不要<u>{f[6]}</u>。
              </p>
            </div>
          </div>
          <div className="id-day">
            <h3>每个工作日</h3>
            <ol>
              <li>拿到当天的任务。第一周是稿子，第二周是题目。</li>
              <li>对着镜头讲，一两分钟以内，当天发出去。</li>
              <li>第二天看后台，下一条只改一处。</li>
            </ol>
            <h3>每周</h3>
            <p>讲一个道理，说清楚为什么要这么练。</p>
            <p>AI从大家发的视频里选出几条，一起看好在哪。</p>
          </div>
        </div>
      </div>
    </section>
  );
}

const results = [
  {
    title: "20条自己的作品",
    text: "第1条和第20条讲的是同一件事，放在一起看，差别你自己看得见。一条没人看，你也知道是卡在哪一步。",
  },
  {
    title: "一条能收钱的路",
    text: "陌生人刷到你，知道你是谁，联系得上你，想买的能付钱。",
  },
  {
    title: "一种能接着做的方式",
    text: "怎么拍，你练过20遍。为什么这么拍，道理你也懂了。后面没人给任务，你也能自己做下去。",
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

// Things he has said in public. Each links to the second of the video where he says it.
const principles = [
  {
    group: "做生意",
    items: [
      {
        say: "价值看别人需不需要",
        text: "跟做起来难不难没关系。做得再好，没人要，那是感动自己。",
        video: "-zIP-0VbJKI",
        at: 573,
      },
      {
        say: "生意的核心是信任",
        text: "割一次韭菜，销量会涨一截，下金蛋的鹅也剖掉了。",
        video: "-zIP-0VbJKI",
        at: 981,
      },
      {
        say: "生产的钱越来越难赚",
        text: "赚钱，要么赚生产的钱，要么赚分发的钱。",
        video: "_h0ZHgeujpM",
        at: 566,
      },
      {
        say: "打工的风险，比大家想象的高",
        text: "工作哪天没了，你控制不了。自己做，今天客户少了，你大概知道为什么。",
        video: "9nyJhlu_tGA",
        at: 0,
      },
    ],
  },
  {
    group: "动手",
    items: [
      {
        say: "已知不等于安全，未知不等于危险",
        text: "很多时候，你熟悉的是一艘正在下沉的船。",
        video: "3RgQdcQWOJc",
        at: 389,
      },
      {
        say: "只能先做起来",
        text: "坐在家里天天想，有用的信息不会到你面前。",
        video: "AHkzE4j-DjY",
        at: 536,
      },
      {
        say: "前三版都可以扔掉",
        text: "没有人一开始就能想清楚。重写到第三版、第四版，才知道什么是好。",
        video: "tpcT9UEj1tg",
        at: 0,
      },
      {
        say: "先写一篇自己觉得值100美元的文章",
        text: "写出来了，再想增长和自动化。自己都不看的东西，没法让别人看。",
        video: "5sSiWhpB1So",
        at: 0,
      },
    ],
  },
];

function Source({ say, video, at }: { say: string; video: string; at: number }) {
  return (
    <a
      {...ext(
        `https://www.youtube.com/watch?v=${video}${at ? `&t=${at}s` : ""}`
      )}
      aria-label={`${say}，看原视频`}
    >
      原视频
    </a>
  );
}

function Principles() {
  return (
    <section className="id-section id-principles" id="principles">
      <div className="id-wrap">
        <div className="id-kicker">道理</div>
        <h2>
          <span>这几条道理，</span>
          <span>我自己也在用。</span>
        </h2>
        <p className="id-lead">
          挑战里每周讲一个。这些是我以前讲过、跟这件事有关的，每条都能点回原视频。
        </p>
        <div className="id-groups">
          {principles.map(({ group, items }) => (
            <div key={group}>
              <h3>{group}</h3>
              <ul>
                {items.map(item => (
                  <li key={item.say}>
                    <b>{item.say}</b>
                    <p>
                      {item.text}
                      <Source {...item} />
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="id-proof">
          <b>做出来之前，先看有没有人要</b>
          <p>
            先讲给别人听，看他愿不愿意花5分钟试一下。不愿意，做出来也卖不出去。
            <Source
              say="做出来之前，先看有没有人要"
              video="nfMZEn_ZV5w"
              at={490}
            />
          </p>
          <p>
            你正在看的这个页面就是这么来的。挑战还没做，先看有没有超过100个人登记。
          </p>
        </div>
      </div>
    </section>
  );
}

const worries = [
  {
    ask: "多少钱",
    answer:
      "定价$599，开放报名前登记的人$499，都送一年Stay Superlinear会员。现在登记不用付钱，开放报名时再决定参不参加。",
  },
  {
    ask: "我已经是Stay会员了",
    answer:
      "送的一年接在你现在的到期日后面。比如会员还剩90天，参加以后就是90天再加12个月。",
  },
  {
    ask: "没对着镜头讲过",
    answer:
      "第一周稿子是现成的，填上自己的事，照着讲。第1条讲得磕巴很正常，第20条还会把同一件事再讲一遍。",
  },
  {
    ask: "公司的事不方便讲",
    answer:
      "讲你会的手艺，不讲公司的事。公司名、人名和内部数字都不用出现，换成哪家公司都会碰到的麻烦。",
  },
  {
    ask: "发过几条，没人看",
    answer:
      "没人点，改标题和封面。三秒就划走，改第一句话。看到一半走了，改后面的展开。一次只改一处，才知道是哪里起了作用。",
  },
  {
    ask: "还没有东西可以卖",
    answer:
      "第四周才用得上。从你帮别人做成过的一件事开始，写清楚做什么、收多少钱，小一点没关系。",
  },
  {
    ask: "你会给我点评吗",
    answer:
      "不会逐条点评。每周AI选出几条大家一起看，你自己那条好不好，后台的数会告诉你。",
  },
];

function Worries() {
  return (
    <section className="id-section id-worries" id="questions">
      <div className="id-wrap">
        <div className="id-kicker">来之前</div>
        <h2>你可能在担心这几件事。</h2>
        <dl>
          {worries.map(item => (
            <div key={item.ask}>
              <dt>{item.ask}</dt>
              <dd>{item.answer}</dd>
            </div>
          ))}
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
              <p>
                大家一起开始，四周露脸发20条视频。第一周稿子我给，第二周开始自己写。
              </p>
              <div className="id-date">
                <strong>
                  现在登记，$499。定价$599，都送一年Stay Superlinear会员。
                </strong>
                超过100个人登记，我就把它做出来。
              </div>
              <Register list={list} id="register" />
            </div>
            <StillLife />
          </div>
        </section>
        <Difference />
        <Plan />
        <FirstScript />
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
        <Principles />
        <Worries />
        <section className="id-end id-section" id="join">
          <div className="id-wrap">
            <div className="id-kicker">立正的自媒体挑战</div>
            <h2>
              <span>超过100个人登记，</span>
              <span>我就把它做出来。</span>
            </h2>
            <p>你愿意露脸，愿意把20条发完，就可以来。</p>
            <dl className="id-prices">
              <div>
                <dt>现在登记</dt>
                <dd>$499</dd>
              </div>
              <div>
                <dt>定价</dt>
                <dd>$599</dd>
              </div>
            </dl>
            <p>
              都送一年
              <a {...ext("https://staysuperlinear.com")}>
                Stay Superlinear会员
              </a>
              ，每天有AI热点解读，每月有直播答疑和闭门大师课。
            </p>
            <p>
              登记不用付钱。预计2027年2月或3月开始，日期、平台和名额定下来，我发邮件给你，到时再决定参不参加。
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
