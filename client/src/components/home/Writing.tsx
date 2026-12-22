import type { Lang } from "@/contexts/LanguageContext";
import { HOME_COPY, SECTION, type Essay } from "./content";
import { Lines, Phrases } from "./parts";
import { ext } from "@/lib/outbound";

const INITIAL_ESSAYS = 3;

function EssayList({ items }: { items: Essay[] }) {
  return (
    <ul className="essays">
      {items.map(essay => (
        <li key={essay.href}>
          <a className="essay" {...ext(essay.href)}>
            <div className="meta">
              {essay.date}
              {essay.note && <small>{essay.note}</small>}
            </div>
            <h3>
              <Phrases text={essay.title} />
            </h3>
            <p>
              <Phrases text={essay.line} />
            </p>
            <span className="go" aria-hidden="true">
              →
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export default function Writing({ lang }: { lang: Lang }) {
  const t = HOME_COPY[lang].writing;
  return (
    <section className="sec writing" id={SECTION.writing}>
      {/* Links to the chapter that joined this one (/#judgment) still land here. */}
      <span className="anchor-alias" id={SECTION.calls} aria-hidden="true" />
      <div className="wrap">
        <div className="head">
          <div>
            <div className="eyebrow">{t.eyebrow}</div>
            <h2>
              <Lines lines={t.title} />
            </h2>
          </div>
          <p>
            <Phrases text={t.intro} />
          </p>
        </div>
        <EssayList items={t.essays.slice(0, INITIAL_ESSAYS)} />
        {t.essays.length > INITIAL_ESSAYS && (
          <details className="writing-more">
            <summary>
              <span>
                {lang === "zh"
                  ? `看全部${t.essays.length}篇`
                  : `Show all ${t.essays.length} essays`}
              </span>
              <span>{HOME_COPY[lang].proof.less}</span>
            </summary>
            <EssayList items={t.essays.slice(INITIAL_ESSAYS)} />
          </details>
        )}
        {lang === "zh" && (
          <a className="independent-invite" href="/independent?from=home">
            <span>立正的自媒体挑战</span>
            <strong>
              <span>年薪几十万的本事，</span>
              <span>发到网上只有三个赞</span>
            </strong>
            {/* What the four weeks hold, from the page itself (docs/independent.md). */}
            <span className="what">
              <span>四周，露脸发20条视频，</span>
              <span>大家一起从头做到尾。</span>
            </span>
            <span>
              了解挑战<span aria-hidden="true"> →</span>
            </span>
          </a>
        )}
      </div>
    </section>
  );
}
