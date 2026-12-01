import type { Lang } from "@/contexts/LanguageContext";
import { withLanguage } from "@/lib/language-url";
import { Link } from "wouter";
import { HOME_COPY } from "./content";
import { Arrow, EXTERNAL } from "./parts";
import Peers from "./Peers";
import Scenes from "./Scenes";

/**
 * Under the career band: can he be trusted to teach this? Two questions a reader already has,
 * set as the two headings down the left edge, each answered beside it: who has had him in to
 * speak (the names, then the rooms themselves as their evidence, then the conference he
 * co-organizes), and what peers say (their words in full). A reader is told what each piece of
 * evidence is there to answer before reading it, and only has to check it (Yuzheng, 2026-12-01;
 * until then the rows were labelled by kind, and the pictures stood apart below the quotations).
 * Each answer ends in a way to look for oneself: the slides, the event's site, the conversation
 * pages. The figures (followers, conversations, members, learners) are not repeated here: each
 * stands where its question comes up (2026-10-29).
 */
export default function Proof({ lang }: { lang: Lang }) {
  const t = HOME_COPY[lang].proof;
  return (
    <section className="proof" aria-label={t.label}>
      <div className="wrap">
        <div className="proof-row invited">
          <div className="lab">
            <h2>{t.orgsLabel}</h2>
            <Link className="lz-link" href={withLanguage("/decks", lang)}>
              {t.orgsLink} <Arrow />
            </Link>
          </div>
          <div className="proof-body">
            <p className="orgs">
              {t.orgs.map(([name, script]) => (
                <span key={name} className={script === "zh" ? "o zh" : "o"}>
                  {name}
                </span>
              ))}
              <span className="etc">{t.orgsMore}</span>
            </p>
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
        </div>
        <Peers lang={lang} label={t.peersLabel} />
      </div>
    </section>
  );
}
