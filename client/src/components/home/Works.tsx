import type { Lang } from "@/contexts/LanguageContext";
import { withLanguage } from "@/lib/language-url";
import { Link } from "wouter";
import { HOME_COPY, LINKS, SECTION } from "./content";
import { Arrow, Phrases } from "./parts";
import { ext } from "@/lib/outbound";

/**
 * The books chapter (its id stays "works" for older links). The show has its
 * own chapter (the conversations) and Superlinear Academy is the city, so this
 * chapter holds only the books, standing on one shelf. The newest, Feels Like
 * Progress, comes first and a size larger; it links to the book on Amazon (the
 * books page also offers its free prologue).
 */
export default function Works({ lang }: { lang: Lang }) {
  const t = HOME_COPY[lang].works;

  const flp = (
    <a
      key="flp"
      className="book feature"
      {...ext(LINKS.flpAmazon)}
    >
      <span className="stand">
        <img
          className="cover"
          src="/home/books/feels-like-progress.webp"
          alt={t.flp.alt}
          width={460}
          height={736}
          loading="lazy"
          decoding="async"
        />
      </span>
      <div className="about">
        <div className="meta">{t.flp.meta}</div>
        <h3 lang="en">{t.flp.title}</h3>
        <p>{t.flp.body}</p>
        <span className="go lz-link">
          {t.flp.go} <Arrow />
        </span>
      </div>
    </a>
  );

  const zbs = (
    <Link key="zbs" className="book" href={withLanguage("/zbs", lang)}>
      <span className="stand">
        <img
          className="cover"
          src="/home/books/zhenbenshi.webp"
          alt={t.zbs.alt}
          width={460}
          height={652}
          loading="lazy"
          decoding="async"
        />
      </span>
      <div className="about">
        <div className="meta">{t.zbs.meta}</div>
        {lang === "en" ? (
          <h3>
            {t.zbs.title}{" "}
            <span lang="zh-CN" className="zh-name">
              真本事
            </span>
          </h3>
        ) : (
          <h3>
            <Phrases text={t.zbs.title} />
          </h3>
        )}
        <p>{t.zbs.body}</p>
        <span className="go lz-link">
          {t.zbs.go} <Arrow />
        </span>
      </div>
    </Link>
  );

  const growth = (
    <a
      key="growth"
      className="book"
      // Chinese readers get the free Chinese edition on this site; English readers the book on Amazon.
      {...ext(lang === "zh" ? LINKS.growthBookZh : LINKS.growthBook)}
    >
      <span className="stand">
        <img
          className="cover"
          src="/home/books/gdap.webp"
          alt={t.growth.alt}
          width={460}
          height={711}
          loading="lazy"
          decoding="async"
        />
      </span>
      <div className="about">
        <div className="meta">{t.growth.meta}</div>
        {/* An English title in both languages: tagged so it is set in the same Latin face as the
            other English title on the shelf, not in the Chinese face's Latin letters. */}
        <h3 lang="en">{t.growth.title}</h3>
        <p>{t.growth.body}</p>
        <span className="go lz-link">
          {t.growth.go} <Arrow />
        </span>
      </div>
    </a>
  );

  // The newest book first. Then Chinese readers meet 真本事, English readers the English book.
  const books = lang === "zh" ? [flp, zbs, growth] : [flp, growth, zbs];

  return (
    <section className="sec works" id={SECTION.works}>
      <span id={SECTION.books} className="anchor" aria-hidden="true" />
      <div className="wrap">
        <div className="head">
          <div>
            <div className="eyebrow">{t.eyebrow}</div>
            <h2>{t.title.join(lang === "en" ? " " : "")}</h2>
          </div>
          <p>
            <Phrases text={t.intro} />{" "}
            <Link className="lz-link" href={withLanguage("/books", lang)}>
              {lang === "zh" ? "试读与电子书" : "Samples & ebooks"} <Arrow />
            </Link>
          </p>
        </div>
        {/* One shelf: the three covers stand on one line, the newest a size larger, each with its
            words under it. */}
        <div className="shelf">{books}</div>
        {lang==="zh" && <p className="read-across" data-evidence="home">一款 App 有 99 次首次下载、3 笔自然购买。能直接相除算转化率吗？读<a href="/book/growth-data-analytics-playbook/7">《Growth Data Analytics Playbook》第 7 章</a>，再看<a href="/wall/p/relay-voice-3">作者的记录 →</a></p>}
      </div>
    </section>
  );
}
