import {
  FLP_AMAZON_URL,
  FLP_BOOK_URL,
  FLP_READ_URL,
  GROWTH_BOOK_AMAZON_URL,
  GROWTH_BOOK_ZH_PATH,
  WHITE_LYU_AMAZON_URL,
} from "@shared/book-links";
import { GROWTH_BOOK_AUTHORS } from "@shared/book-authors";
import { BOOKS_PAGE_META, languageAlternates } from "@shared/page-meta";
import { buildBooksStructuredData } from "@shared/structured-data";
import {
  ArrowUpRight,
  ArrowRight,
  BookOpen,
  Camera,
  ChevronUp,
} from "lucide-react";
import {
  lazy,
  Suspense,
  useEffect,
  useState,
  type MouseEventHandler,
  type ReactNode,
} from "react";
import { Link } from "wouter";
import { applyPageSeo } from "@/lib/seo";
import { ext } from "@/lib/outbound";
import { useLanguage } from "@/contexts/LanguageContext";
import { withLanguage } from "@/lib/language-url";
import SiteFooter from "@/components/site/SiteFooter";
import LizhengMark from "@/components/site/LizhengMark";
import MemberEditions from "@/components/books/MemberEditions";
import type { Plate } from "@/components/books/ReadingRoom";

const ReadingRoom = lazy(() => import("@/components/books/ReadingRoom"));
const library = "/home/books/";
const weRead =
  "https://weread.qq.com/book-detail?type=1&senderVid=4500358&v=33c32d30813abb4d6g0122ff";
const conversation =
  "https://www.superlinear.academy/c/recording/lvbai-one-sword-marketing-compounding";

function Outside({
  href,
  children,
  primary,
}: {
  href: string;
  children: ReactNode;
  primary?: boolean;
}) {
  return (
    <a {...ext(href)} className={primary ? "folio-main" : undefined}>
      {children}
      <ArrowUpRight size={16} aria-hidden />
    </a>
  );
}

function Jacket({
  title,
  src,
  href,
  onRead,
  onPhoto,
  caption,
  label,
  featured,
}: {
  title: string;
  src: string;
  href?: string;
  onRead?: MouseEventHandler<HTMLAnchorElement>;
  onPhoto: () => void;
  caption: string;
  label: string;
  featured?: boolean;
}) {
  const cover = (
    <span className="folio-binding">
      <img src={src} alt={title} loading={featured ? "eager" : "lazy"} />
    </span>
  );
  return (
    <div className="folio-stage">
      {onRead ? (
        <a
          {...ext(FLP_READ_URL)}
          className="folio-volume"
          onClick={onRead}
          aria-label={label}
          aria-haspopup="dialog"
        >
          {cover}
        </a>
      ) : (
        <a className="folio-volume" href={href} aria-label={label}>
          {cover}
        </a>
      )}
      <button
        className="folio-plate"
        type="button"
        onClick={onPhoto}
        aria-haspopup="dialog"
      >
        <Camera size={16} strokeWidth={1.6} aria-hidden />
        {caption}
      </button>
    </div>
  );
}

export default function Books() {
  const { lang } = useLanguage();
  const zh = lang === "zh";
  const [modal, setModal] = useState<Plate | "read" | null>(null);
  const [inside, setInside] = useState(false);
  // The printed HTML still links to the free sample before hydration or without JS.
  const openSample: MouseEventHandler<HTMLAnchorElement> = event => {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    )
      return;
    event.preventDefault();
    setModal("read");
  };

  useEffect(() => {
    const meta = BOOKS_PAGE_META[lang];
    return applyPageSeo({
      ...meta,
      locale: zh ? "zh_CN" : "en_US",
      alternates: languageAlternates(
        BOOKS_PAGE_META.en.canonical,
        BOOKS_PAGE_META.zh.canonical
      ),
      jsonLd: buildBooksStructuredData(lang, meta.canonical),
    });
  }, [lang, zh]);

  return (
    <div
      className={zh ? "lz-site lz-home folio" : "lz-site lz-home folio l-en"}
      lang={zh ? "zh-CN" : "en"}
      id="books"
    >
      <header className="folio-mast folio-wrap">
        <a
          href={withLanguage("/", lang)}
          className="folio-owner"
          aria-label={zh ? "孙煜征的主页" : "Yuzheng Sun’s homepage"}
        >
          <LizhengMark width={48} />
          <span>{zh ? "孙煜征" : "Yuzheng Sun"}</span>
        </a>
        <nav aria-label={zh ? "书与出版" : "Books & publishing"}>
          <a href="#flp">{zh ? "新书" : "Latest"}</a>
          <a href="#more-books">{zh ? "其他作品" : "More books"}</a>
          <a href="#ebooks">{zh ? "电子书" : "Ebooks"}</a>
          <a href="#superlinear-press">{zh ? "出版" : "Press"}</a>
          <a
            className="folio-lang"
            href={zh ? "/en/books" : "/books"}
            hrefLang={zh ? "en" : "zh-CN"}
          >
            {zh ? "EN" : "中文"}
          </a>
        </nav>
      </header>
      <main>
        <div className="folio-wrap" id="details">
          <article id="flp" className="folio-lead">
            <Jacket
              title="Feels Like Progress"
              src={library + "gallery/cover.webp"}
              featured
              label={
                zh
                  ? "翻开《Feels Like Progress》英文序言"
                  : "Read the prologue to Feels Like Progress"
              }
              onRead={openSample}
              caption={zh ? "西雅图，2020" : "Seattle, 2020"}
              onPhoto={() =>
                setModal({
                  src: library + "gallery/seattle-office.webp",
                  alt: zh
                    ? "我在Facebook办公室指着墙上的海报"
                    : "Yuzheng pointing to a poster in the Facebook office",
                  caption: zh
                    ? "2020年3月4日，西雅图。办公室左上角那张海报上写着“Don’t mistake motion for progress.”"
                    : "Seattle, March 4, 2020. The poster at the top left reads “Don’t mistake motion for progress.”",
                })
              }
            />
            <div className="folio-copy">
              <p className="folio-kicker">
                {zh ? "英文新书" : "Latest book"}
                <span />
                Superlinear Press · 2026
              </p>
              <h1 lang="en">
                Feels Like <em>Progress</em>
              </h1>
              <div className="folio-intro">
                {zh ? (
                  <>
                    <p>
                      靠自己挣钱，得会四件事。选对问题，解决问题，找到客户，收到钱。
                    </p>
                    <p>
                      在大厂干十年，你可能只练了第二件。
                      <strong>偏偏AI正在给第二件事降价。</strong>
                    </p>
                    <p>
                      我在腾讯带着三十来个人。后来我降薪去了Statsig，一个人也不带，干的活儿跟销售差不多。我想练另外三件事。
                    </p>
                  </>
                ) : (
                  <>
                    <p>
                      To make a living on your own, you have to pick a problem,
                      solve it, find a customer, and get paid.
                    </p>
                    <p>
                      At a big company, you can spend a decade practicing only
                      the second.{" "}
                      <strong>That’s the one AI is making cheaper.</strong>
                    </p>
                    <p>
                      At Tencent I led a team of about thirty. I took a pay cut
                      to join Statsig, where I managed no one and did what
                      amounted to sales. I wanted to practice the other three.
                    </p>
                  </>
                )}
              </div>
              <div className="folio-actions">
                <a
                  {...ext(FLP_READ_URL)}
                  className="folio-main"
                  onClick={openSample}
                  aria-haspopup="dialog"
                >
                  <BookOpen size={18} strokeWidth={1.6} />
                  {zh ? "免费试读" : "Read a sample"}
                </a>
                <Outside href={FLP_AMAZON_URL}>
                  {zh ? "在Amazon购买" : "Buy on Amazon"}
                </Outside>
              </div>
              <div className="folio-info">
                <Outside href={FLP_BOOK_URL + "#inside"}>
                  {zh ? "查看全书目录" : "Table of contents"}
                </Outside>
                <span>{zh ? "平装本与Kindle版" : "Paperback & Kindle"}</span>
              </div>
            </div>
          </article>
          <section id="more-books" aria-labelledby="more-heading">
            <div className="folio-section">
              <h2 id="more-heading">{zh ? "其他作品" : "More books"}</h2>
              <span aria-hidden="true" />
            </div>
            <div className="folio-pair">
              <article
                id="growth-data-analytics-playbook"
                className="folio-growth"
              >
                <Jacket
                  title="Growth Data Analytics Playbook"
                  src="/book/growth-data-analytics-playbook.jpg"
                  label={
                    zh
                      ? "免费读增长手册中文版"
                      : "Read the free Chinese edition of Growth Data Analytics Playbook"
                  }
                  href={GROWTH_BOOK_ZH_PATH}
                  caption={zh ? "第一章插图" : "Chapter one"}
                  onPhoto={() =>
                    setModal({
                      src: "/book/growth-data-analytics-playbook/images/ch01-sommelier.webp",
                      alt: zh
                        ? "手持酒杯的侍酒师"
                        : "An illustration of a sommelier holding a glass of wine",
                      caption: zh
                        ? "《Growth Data Analytics Playbook》中文版第一章，侍酒师的故事。"
                        : "The sommelier’s story, from the first chapter of the Chinese edition.",
                    })
                  }
                />
                <div className="folio-credit">
                  {GROWTH_BOOK_AUTHORS.map((a, i) => (
                    <span key={a.id}>
                      {i > 0 && " · "}
                      <a {...ext(a.linkedin)}>
                        {zh && a.name === "Yuzheng Sun" ? "孙煜征" : a.name}
                      </a>
                    </span>
                  ))}
                  {zh && " 合著"}
                </div>
                <h3 lang="en">Growth Data Analytics Playbook</h3>
                <p>
                  {zh
                    ? "一位侍酒大师在餐厅里跟客人聊上几句，就知道该推荐哪瓶酒。他开了网店，最拿手的那几句闲聊却没了。做产品也一样。用户一多，你就很难再挨个儿跟他们聊天。我们写这本书，讲怎么从留存、增长和实验里找回对用户的感觉。"
                    : "Over dinner, a master sommelier can find the right wine for a stranger. Then he opens an online shop and loses the conversation that made him good at it. How do you keep getting to know your customers as your product grows? We start there, then turn to retention, growth accounting, and experiments."}
                </p>
                <div className="folio-actions">
                  <a href={GROWTH_BOOK_ZH_PATH} className="folio-main">
                    {zh ? "免费读中文版" : "Free Chinese edition"}
                    <ArrowRight size={16} />
                  </a>
                  <Outside href={GROWTH_BOOK_AMAZON_URL}>
                    {zh ? "购买英文版" : "Buy on Amazon"}
                  </Outside>
                </div>
                <p className="folio-imprint">
                  {zh
                    ? "入选《华尔街日报》CIO Journal 2025年书单"
                    : "Featured in the 2025 WSJ CIO Journal reading list"}
                  <br />
                  Statsig · 2025 · ISBN 9781544549828
                </p>
              </article>
              <article id="zbs" className="folio-real">
                <Jacket
                  title="真本事"
                  src={library + "zhenbenshi.webp"}
                  href="/zbs"
                  label={zh ? "了解《真本事》" : "Explore Real Stuff"}
                  caption={zh ? "柯克兰，2022" : "Kirkland, 2022"}
                  onPhoto={() =>
                    setModal({
                      src: library + "mcdonalds-sign-2022-10-26.webp",
                      alt: zh
                        ? "麦当劳门口的招聘牌"
                        : "The hiring sign outside McDonald’s",
                      caption: zh
                        ? "2022年10月26日，华盛顿州柯克兰。麦当劳在招人，时薪17.75美元。"
                        : "Kirkland, Washington, October 26, 2022. McDonald’s was hiring at $17.75 an hour.",
                    })
                  }
                />
                <div className="folio-credit">
                  {zh ? "孙煜征 著" : "Yuzheng Sun · In Chinese"}
                </div>
                <h3>
                  {zh ? (
                    <>
                      真本事<small>从会工作到会赚钱</small>
                    </>
                  ) : (
                    <>
                      Real Stuff<small lang="zh-CN">真本事</small>
                    </>
                  )}
                </h3>
                <p>
                  {zh
                    ? "在美国出差时，我站在麦当劳的招聘牌前，竟然认真比较起了那份工作和我自己的工作。时薪写在牌子上。下了班能放下手机，不用再盯着企业微信，这又值多少钱？我从这里写起，讲一个人怎么练出本事，靠它挣钱，也给自己多一种选择。"
                    : "On a work trip in the US, I stopped at a McDonald’s hiring sign and found myself weighing that job against my own. The hourly wage was right there on the sign. What was it worth to go home after a shift and leave work behind? That question opens my Chinese book about work, freedom, and earning a living."}
                </p>
                <div className="folio-actions">
                  <Link href="/zbs" className="folio-main">
                    {zh ? "了解《真本事》" : "Explore the book"}
                    <ArrowRight size={16} />
                  </Link>
                  <Outside href={weRead}>{zh ? "微信读书" : "WeRead"}</Outside>
                </div>
                <p className="folio-imprint">
                  {zh ? "人民邮电出版社" : "Posts & Telecom Press"} · 2026 ·
                  ISBN 9787115690500
                </p>
              </article>
            </div>
          </section>
          <MemberEditions lang={lang} />
        </div>
        <section
          id="superlinear-press"
          className="folio-press"
          aria-labelledby="press-title"
        >
          <div className="folio-wrap">
            <div className="folio-section">
              <h2 id="press-title" lang="en">
                Superlinear Press
              </h2>
              <span aria-hidden="true" />
            </div>
            <div className="folio-print">
              <figure>
                <img
                  src={
                    library +
                    (inside ? "white-lyu-open.webp" : "white-lyu-books.webp")
                  }
                  loading="lazy"
                  alt={
                    inside
                      ? zh
                        ? "英文版第九章的内页"
                        : "Inside chapter nine"
                      : zh
                        ? "木桌上的三册英文版实物书"
                        : "Three copies of White Lyu’s book on a wooden table"
                  }
                />
                <figcaption>
                  <button
                    aria-pressed={!inside}
                    onClick={() => setInside(false)}
                  >
                    {zh ? "实物封面" : "The cover"}
                  </button>
                  <button aria-pressed={inside} onClick={() => setInside(true)}>
                    {zh ? "翻到第九章" : "Chapter nine"}
                  </button>
                  <span aria-live="polite">
                    {inside
                      ? "Write a Line That Stays"
                      : zh
                        ? "2026年英文版"
                        : "English edition · 2026"}
                  </span>
                </figcaption>
              </figure>
              <div>
                <p className="folio-kicker">
                  {zh ? "吕白 著" : "White Lyu"}
                  <span />
                  {zh
                    ? "我们为另一位作者出的第一本书"
                    : "Our first book for another author"}
                </p>
                <h3 lang="en">Content Creation from Zero to One</h3>
                <p>
                  {zh
                    ? "合写增长手册时，我跟着Scribe Media走了一遍改稿、做封面、申请书号的流程。自己出版《Feels Like Progress》后，我们留下了一份《出书经验》。轮到吕白的《从零开始做内容》，Codex照着这份笔记做排版、填英文版的上架资料。"
                    : "Working with Scribe Media on the growth handbook, I saw a book through editing, cover design, and ISBN registration. After publishing Feels Like Progress ourselves, we kept notes on the whole process. Codex used them to lay out White Lyu’s English edition and prepare its listing."}
                </p>
                <p>
                  {zh
                    ? "吕白带着一群新人做小红书，让他们找出500篇爆款，分组拆选题、标题和开头。英文稿有一版删减过头，把这些细节也删了。我们把它们补回来，又把整本英文稿译回中文，方便吕白核对自己的意思。"
                    : "One English draft cut outdated platform rules and trimmed the stories along with them. We put back the details of how Lyu’s new team studied 500 popular RedNote posts, then translated the English manuscript back into Chinese so he could check the meaning."}
                </p>
                <div className="folio-actions">
                  <Outside href={WHITE_LYU_AMAZON_URL} primary>
                    {zh ? "购买英文版" : "Buy on Amazon"}
                  </Outside>
                  <Outside href={conversation}>
                    {zh ? "看我和吕白的对谈" : "Our conversation (中文)"}
                  </Outside>
                </div>
              </div>
            </div>
            <a className="folio-top" href="#books">
              {zh ? "回到页首" : "Back to top"}
              <ChevronUp size={16} />
            </a>
          </div>
        </section>
      </main>
      <SiteFooter />
      {modal && (
        <Suspense fallback={null}>
          <ReadingRoom
            zh={zh}
            plate={modal === "read" ? null : modal}
            onClose={() => setModal(null)}
          />
        </Suspense>
      )}
    </div>
  );
}
