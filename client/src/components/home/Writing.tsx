import type { Lang } from "@/contexts/LanguageContext";
import { HOME_COPY, SECTION } from "./content";
import { Lines, Phrases } from "./parts";
import { ext } from "@/lib/outbound";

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
        <ul className="essays">
          {t.essays.map(essay => (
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
                <span className="go" aria-hidden="true">→</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
