import type { Lang } from "@/contexts/LanguageContext";
import { withLanguage } from "@/lib/language-url";
import { Link } from "wouter";
import { HOME_COPY } from "./content";
import { Arrow, EXTERNAL, Phrases } from "./parts";
import Peers from "./Peers";
import Scenes from "./Scenes";

/**
 * Under the career band, the rest of one story told in three sentences: the band says where he
 * has worked; here, who now asks him in, and what peers say. Each sentence is followed by the
 * names that bear it out, set large (the places, then the people), with everything else quiet:
 * the rooms as pictures of the first, each one's words beside the second. The reader is given the
 * story and meets the names; what to make of them is left to the reader (Yuzheng, 2026-12-01:
 * labels by kind made a reader work out what each piece was for, and question headings answered
 * a function without setting a narrative).
 * Each part ends in a way to look for oneself: the slides, the event's site, the conversation
 * pages. The figures (followers, conversations, members, learners) are not repeated here: each
 * stands where its question comes up (2026-10-29).
 */
export default function Proof({ lang }: { lang: Lang }) {
  const t = HOME_COPY[lang].proof;
  return (
    <section className="proof" aria-label={t.label}>
      <div className="wrap">
        <div className="beat invited">
          <h2 className="beat-line">
            <Phrases text={t.invited} />
          </h2>
          <div className="roster">
            {t.orgRows.map((row, index) => (
              <p key={row[0][0]}>
                {row.map(([name, script], at) => {
                  const mark = (
                    <span key={name} className={script === "zh" ? "o zh" : "o"}>
                      {name}
                    </span>
                  );
                  // 等 keeps to the last name: it never starts a line of its own.
                  return index === t.orgRows.length - 1 &&
                    at === row.length - 1 ? (
                    <span key={name} className="last">
                      {mark}
                      <span className="etc">{t.orgsMore}</span>
                    </span>
                  ) : (
                    mark
                  );
                })}
              </p>
            ))}
          </div>
          {/* The way to look for oneself: at the end of the sentence's line on a laptop, under
              the names on a phone. */}
          <Link className="lz-link beat-more" href={withLanguage("/decks", lang)}>
            {t.orgsLink} <Arrow />
          </Link>
          <Scenes lang={lang} />
          {/* The other direction: a conference he co-organizes. One line, with the way to
              the event's site at its end. */}
          <div className="cohost">
            <span className="role">{t.cohost.label}</span>
            <p>
              <span className="o">{t.cohost.name}</span>
              <span className="note">
                {t.cohost.note.map(part => (
                  <span key={part}>{part}</span>
                ))}
              </span>
            </p>
            <a className="lz-link" href={t.cohost.href} {...EXTERNAL}>
              {t.cohost.link} <Arrow />
            </a>
          </div>
        </div>
        <div className="beat peers">
          <h2 className="beat-line">
            <Phrases text={t.peers} />
          </h2>
          <Peers lang={lang} />
        </div>
      </div>
    </section>
  );
}
